import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileSpreadsheet, Filter, Link2, Search, Sparkles, Square } from "lucide-react";
import {
  CATEGORIES,
  DEFAULT_FORM,
  POPULAR_REGION_IDS,
  PRESETS,
  REGIONS,
  WEB_PRESETS,
  categoryName,
  regionName,
  type FormState,
  type SourceId,
} from "@/lib/catalog";
import {
  CHOTOT_COLUMNS,
  defaultHiddenKeys,
  defaultHiddenKeysForDomain,
  type Column,
  type HarvestRow,
  type PageHarvest,
} from "@/lib/columns";
import { fetchChototPage, inspectWebPage, scrapeWebPage } from "@/lib/harvest.functions";
import { CustomScraperBuilder } from "@/components/custom-scraper-builder";
import { SiteInspectorPanel } from "@/components/site-inspector-panel";
import { buildPaginatedUrls, mergeHarvestBatches, parseBatchUrls } from "@/lib/custom-scraper";
import { analyzeDealsAndDuplicates, type RowIntelligence } from "@/lib/deal-analyzer";
import {
  detectDomainFromCategoryOrText,
  enrichRowsWithDomainSpecs,
  type EnrichDomain,
} from "@/lib/domain-extractors";
import type { ScraperTemplate } from "@/lib/scraper-templates";
import type { DiscoveredSource, PageInspection } from "@/lib/web-inspector";

const TEMPLATES_STORE = "gat.templates.v1";
import { copyTable, downloadCsv, downloadJson, downloadXlsx, median, pricedValues } from "@/lib/export-file";
import { errorText, fileStamp, formatTrieu, formatVnd, parseTrieu } from "@/lib/format";

const STORE = "gat.session.v1";
const control =
  "min-h-11 w-full rounded-md border border-line bg-sheet px-3 text-base text-ink outline-none focus-visible:border-stamp";

type HistoryItem = {
  id: string;
  at: string;
  label: string;
  form: FormState;
  count: number;
};

type SheetState = {
  source: SourceId;
  title: string;
  note: string | null;
  total: number | null;
  columns: Column[];
  rows: HarvestRow[];
};

function describeForm(form: FormState): string {
  if (form.source === "page") {
    if (form.crawlMode === "batch") {
      const urls = parseBatchUrls(form.batchUrls);
      return urls.length > 0 ? `Lô ${urls.length} URL (${new URL(urls[0]).hostname})` : "Lô nhiều URL";
    }
    try {
      const cleanUrl = form.pageUrl.replaceAll("{page}", String(form.startPage || 1));
      const host = new URL(cleanUrl).hostname;
      return form.crawlMode === "pagination" ? `${host} (đa trang)` : host;
    } catch {
      return form.pageUrl.trim() || "Trang web";
    }
  }
  const bits: string[] = [];
  if (form.q.trim()) bits.push(`“${form.q.trim()}”`);
  bits.push(categoryName(form.category));
  bits.push(regionName(form.region));
  const from = form.priceFrom.trim();
  const to = form.priceTo.trim();
  if (from && to) bits.push(`${from}–${to} triệu`);
  else if (from) bits.push(`từ ${from} triệu`);
  else if (to) bits.push(`đến ${to} triệu`);
  return bits.join(" · ");
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted uppercase">{label}</span>
      {children}
    </label>
  );
}

export function HarvestDesk() {
  const readChotot = useServerFn(fetchChototPage);
  const readPage = useServerFn(scrapeWebPage);
  const inspectPage = useServerFn(inspectWebPage);
  const runRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [inspection, setInspection] = useState<PageInspection | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [hidden, setHidden] = useState<string[]>(() => defaultHiddenKeys(true));
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [userTemplates, setUserTemplates] = useState<ScraperTemplate[]>([]);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<"new" | "price-asc" | "price-desc" | "deal-best">("new");
  const [hideDupAndBait, setHideDupAndBait] = useState(false);
  const [onlyGreatDeals, setOnlyGreatDeals] = useState(false);
  const [onlyPersonalSeller, setOnlyPersonalSeller] = useState(false);
  const [enrichDomain, setEnrichDomain] = useState<EnrichDomain>("auto");
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const saved = JSON.parse(raw) as {
          form?: FormState;
          hidden?: string[];
          sheet?: SheetState | null;
          history?: HistoryItem[];
        };
        if (saved.form) setForm({ ...DEFAULT_FORM, ...saved.form });
        if (saved.hidden) setHidden(saved.hidden);
        if (saved.sheet) setSheet(saved.sheet);
        if (saved.history) setHistory(saved.history);
      }
      const rawTpls = localStorage.getItem(TEMPLATES_STORE);
      if (rawTpls) {
        const parsedTpls = JSON.parse(rawTpls) as ScraperTemplate[];
        if (Array.isArray(parsedTpls)) setUserTemplates(parsedTpls);
      }
    } catch {
      /* keep the PC preset */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ form, hidden, sheet, history }));
      localStorage.setItem(TEMPLATES_STORE, JSON.stringify(userTemplates));
    } catch {
      /* the browser refused the mẻ — the table still stands */
    }
  }, [ready, form, hidden, sheet, history, userTemplates]);

  function saveUserTemplate(name: string) {
    const tpl: ScraperTemplate = {
      id: `user-${Date.now()}`,
      name,
      crawlMode: form.crawlMode,
      pageUrl: form.pageUrl,
      batchUrls: form.batchUrls,
      startPage: form.startPage,
      maxPages: form.maxPages,
      nextSelector: form.nextSelector,
      targetId: form.targetId,
      rowSelector: form.rowSelector,
      useCustomSchema: form.useCustomSchema,
      customFields: form.customFields,
      userAgent: form.userAgent,
    };
    setUserTemplates((prev) => [tpl, ...prev].slice(0, 20));
    setNotice(`Đã lưu mẫu quét "${name}".`);
  }

  function deleteUserTemplate(id: string) {
    setUserTemplates((prev) => prev.filter((t) => t.id !== id));
  }

  function importUserTemplate(tpl: ScraperTemplate) {
    setUserTemplates((prev) => [tpl, ...prev].slice(0, 20));
    patch({
      crawlMode: tpl.crawlMode,
      pageUrl: tpl.pageUrl,
      batchUrls: tpl.batchUrls,
      startPage: tpl.startPage,
      maxPages: tpl.maxPages,
      nextSelector: tpl.nextSelector,
      targetId: tpl.targetId,
      rowSelector: tpl.rowSelector,
      useCustomSchema: tpl.useCustomSchema,
      customFields: tpl.customFields,
      userAgent: tpl.userAgent,
    });
    setNotice(`Đã nhập và áp dụng mẫu "${tpl.name}".`);
  }

  const visible = useMemo(() => (sheet ? sheet.columns.filter((column) => !hidden.includes(column.key)) : []), [sheet, hidden]);

  const dealSummary = useMemo(() => analyzeDealsAndDuplicates(sheet?.rows ?? []), [sheet]);

  const view = useMemo(() => {
    const rows = sheet?.rows ?? [];
    const needle = filter.trim().toLowerCase();
    const matched = rows.filter((row) => {
      const info = dealSummary.byRowId.get(row.id);
      if (hideDupAndBait && (info?.isDuplicate || info?.dealKind === "bait")) return false;
      if (onlyGreatDeals && info?.dealKind !== "great") return false;
      if (onlyPersonalSeller && row.cells.sellerType && row.cells.sellerType !== "Cá nhân") return false;
      if (!needle) return true;
      return Object.values(row.cells).some((value) => String(value ?? "").toLowerCase().includes(needle));
    });
    const sorted = [...matched];
    if (sort === "price-asc" || sort === "price-desc") {
      sorted.sort((a, b) => {
        const left = typeof a.cells.price === "number" ? a.cells.price : Number.POSITIVE_INFINITY;
        const right = typeof b.cells.price === "number" ? b.cells.price : Number.POSITIVE_INFINITY;
        return sort === "price-asc" ? left - right : right - left;
      });
    } else if (sort === "deal-best") {
      sorted.sort((a, b) => {
        const da = dealSummary.byRowId.get(a.id);
        const db = dealSummary.byRowId.get(b.id);
        const sa = da?.dealKind === "bait" || da?.deltaPct == null ? 9999 : da.deltaPct;
        const sb = db?.dealKind === "bait" || db?.deltaPct == null ? 9999 : db.deltaPct;
        return sa - sb;
      });
    }
    return sorted;
  }, [sheet, filter, sort, dealSummary, hideDupAndBait, onlyGreatDeals, onlyPersonalSeller]);

  const prices = useMemo(() => pricedValues(view), [view]);
  const mid = median(prices);
  const bars = useMemo(() => priceBars(prices), [prices]);
  const exportRows = picked.length ? view.filter((row) => picked.includes(row.id)) : view;
  const allPicked = view.length > 0 && view.every((row) => picked.includes(row.id));

  function patch(partial: Partial<FormState>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  function stop() {
    runRef.current += 1;
    setPending(false);
    setProgress("");
  }

  async function runInspect() {
    const rawUrl =
      form.crawlMode === "batch"
        ? (parseBatchUrls(form.batchUrls)[0] ?? "")
        : form.pageUrl.trim().replaceAll("{page}", String(form.startPage || 1));
    if (!rawUrl) {
      setError("Dán địa chỉ trang web trước khi bấm Khám phá.");
      return;
    }
    setError(null);
    setNotice(null);
    setInspecting(true);
    try {
      const found = await inspectPage({
        data: { url: rawUrl, userAgent: form.userAgent },
      });
      setInspection(found);
      if (found.sources.length > 0) {
        const first = found.sources[0];
        if (first.kind === "repeating-cards" && first.selector) {
          patch({
            targetId: "auto",
            rowSelector: first.selector,
            ...(first.suggestedFields && first.suggestedFields.length > 0
              ? {
                  customFields: first.suggestedFields.map((f, i) => ({
                    id: `auto-${i}`,
                    key: f.key,
                    label: f.label,
                    selector: f.selector,
                    attr: f.attr,
                    transform: f.transform,
                  })),
                }
              : {}),
          });
        } else {
          patch({ targetId: first.id, rowSelector: "" });
        }
      }
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setInspecting(false);
    }
  }

  function pickDiscoveredSource(source: DiscoveredSource) {
    if (source.kind === "repeating-cards" && source.selector) {
      patch({
        targetId: "auto",
        rowSelector: source.selector,
        ...(source.suggestedFields && source.suggestedFields.length > 0
          ? {
              customFields: source.suggestedFields.map((f, i) => ({
                id: `sug-${i}`,
                key: f.key,
                label: f.label,
                selector: f.selector,
                attr: f.attr,
                transform: f.transform,
              })),
            }
          : {}),
      });
    } else {
      patch({ targetId: source.id, rowSelector: "", useCustomSchema: false });
    }
    setNotice(`Đã chọn nguồn: ${source.label}. Bạn có thể bật "Tự thiết kế cột" để tinh chỉnh hoặc bấm Gặt tin ngay.`);
  }

  async function harvest(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setFilter("");
    setPicked([]);
    setSort("new");

    if (form.source === "page") {
      const run = ++runRef.current;
      setPending(true);
      setProgress("Đang chuẩn bị quét…");
      setSheet(null);
      setHidden([]);

      try {
        const commonPayload = {
          rowSelector: form.rowSelector.trim(),
          targetId: form.targetId || "auto",
          userAgent: form.userAgent,
          useCustomSchema: form.useCustomSchema,
          customFields: form.customFields,
          nextSelector: form.nextSelector.trim(),
        };

        if (form.crawlMode === "batch") {
          const urls = parseBatchUrls(form.batchUrls);
          if (urls.length === 0) {
            throw new Error("Hãy dán ít nhất 1 đường dẫn http/https hợp lệ vào ô Danh sách URL.");
          }
          const collected: { sourceUrl: string; harvest: PageHarvest }[] = [];
          const failures: string[] = [];

          for (let i = 0; i < urls.length; i += 1) {
            if (run !== runRef.current) return;
            setProgress(`Đang quét URL ${i + 1}/${urls.length}…`);
            try {
              const singleTarget =
                !form.useCustomSchema && !form.rowSelector.trim() && form.targetId === "auto"
                  ? "meta"
                  : commonPayload.targetId;
              const pageRes = await readPage({
                data: { ...commonPayload, targetId: singleTarget, url: urls[i] },
              });
              if (run !== runRef.current) return;
              collected.push({ sourceUrl: urls[i], harvest: pageRes });
              const merged = mergeHarvestBatches(collected, true);
              setSheet({
                source: "page",
                title: describeForm(form),
                note:
                  failures.length > 0
                    ? `Đã gộp ${collected.length}/${urls.length} URL (${failures.length} URL lỗi bị bỏ qua).`
                    : `Đã gộp ${collected.length}/${urls.length} URL.`,
                total: null,
                columns: merged.columns,
                rows: merged.rows,
              });
            } catch (err) {
              failures.push(`${urls[i]}: ${errorText(err)}`);
            }
          }

          if (run !== runRef.current) return;
          if (collected.length === 0) {
            throw new Error(failures[0] ?? "Không quét được dữ liệu từ danh sách URL.");
          }
          const finalMerged = mergeHarvestBatches(collected, true);
          const label = describeForm(form);
          setHistory((current) =>
            [{ id: crypto.randomUUID(), at: new Date().toISOString(), label, form, count: finalMerged.rows.length }, ...current].slice(
              0,
              8,
            ),
          );
          return;
        }

        if (form.crawlMode === "pagination") {
          const rawPattern = form.pageUrl.trim();
          const hasPattern = rawPattern.includes("{page}");
          const plannedUrls = hasPattern ? buildPaginatedUrls(rawPattern, form.startPage, form.maxPages) : [rawPattern];
          const maxSteps = Math.min(8, Math.max(1, form.maxPages));
          const collected: { sourceUrl: string; harvest: PageHarvest }[] = [];
          const visited = new Set<string>();
          let nextUrl: string | null = plannedUrls[0] ?? null;

          for (let step = 0; step < maxSteps && nextUrl; step += 1) {
            if (run !== runRef.current) return;
            if (visited.has(nextUrl)) break;
            visited.add(nextUrl);
            setProgress(`Đang quét trang ${step + 1}/${maxSteps}…`);

            const pageRes = await readPage({
              data: { ...commonPayload, url: nextUrl },
            });
            if (run !== runRef.current) return;
            collected.push({ sourceUrl: nextUrl, harvest: pageRes });
            const merged = mergeHarvestBatches(collected, false);
            const title = collected[0]?.harvest.title || describeForm(form);
            setSheet({
              source: "page",
              title,
              note: `Đã quét ${collected.length} trang liên tiếp · tổng ${merged.rows.length} dòng.`,
              total: null,
              columns: merged.columns,
              rows: merged.rows,
            });

            if (hasPattern) {
              nextUrl = plannedUrls[step + 1] ?? null;
            } else {
              nextUrl = pageRes.nextPageUrl ?? null;
            }
          }

          if (run !== runRef.current) return;
          const finalMerged = mergeHarvestBatches(collected, false);
          const title = collected[0]?.harvest.title || describeForm(form);
          setHistory((current) =>
            [{ id: crypto.randomUUID(), at: new Date().toISOString(), label: title, form, count: finalMerged.rows.length }, ...current].slice(
              0,
              8,
            ),
          );
          return;
        }

        // Single page mode
        setProgress("Đang quét dữ liệu trang…");
        const result = await readPage({
          data: {
            ...commonPayload,
            url: form.pageUrl.trim(),
          },
        });
        if (run !== runRef.current) return;
        const title = result.title || describeForm(form);
        setSheet({
          source: "page",
          title,
          note: result.note,
          total: null,
          columns: result.columns,
          rows: result.rows,
        });
        setHidden([]);
        setHistory((current) =>
          [{ id: crypto.randomUUID(), at: new Date().toISOString(), label: title, form, count: result.rows.length }, ...current].slice(0, 8),
        );
      } catch (caught) {
        if (run === runRef.current) setError(errorText(caught));
      } finally {
        if (run === runRef.current) {
          setPending(false);
          setProgress("");
        }
      }
      return;
    }

    let priceFromVnd: number | null;
    let priceToVnd: number | null;
    try {
      priceFromVnd = parseTrieu(form.priceFrom);
      priceToVnd = parseTrieu(form.priceTo);
    } catch (caught) {
      setError(errorText(caught));
      return;
    }
    if (priceFromVnd != null && priceToVnd != null && priceFromVnd > priceToVnd) {
      setError("Giá từ đang cao hơn giá đến.");
      return;
    }

    const run = ++runRef.current;
    const pages = form.pages;
    const title = describeForm(form);
    setPending(true);
    setSheet({
      source: "chotot",
      title,
      note: null,
      total: null,
      columns: CHOTOT_COLUMNS,
      rows: [],
    });
    const activeDomain = detectDomainFromCategoryOrText(form.category, form.q);
    setHidden(defaultHiddenKeysForDomain(activeDomain));

    const seen = new Set<string>();
    const gathered: HarvestRow[] = [];
    try {
      for (let page = 0; page < pages; page += 1) {
        if (run !== runRef.current) return;
        setProgress(`Đang đọc trang ${page + 1}/${pages}`);
        const result = await readChotot({
          data: {
            q: form.q.trim(),
            category: form.category,
            region: form.region,
            priceFromVnd,
            priceToVnd,
            offset: page * 50,
          },
        });
        if (run !== runRef.current) return;
        for (const row of result.rows) {
          if (seen.has(row.id)) continue;
          seen.add(row.id);
          gathered.push(row);
        }
        const note =
          result.total != null && result.total >= 10_000
            ? "Chợ Tốt chỉ báo tới 10.000 tin. Siết từ khóa hoặc danh mục nếu muốn mẻ sạch hơn."
            : null;
        setSheet({
          source: "chotot",
          title,
          note,
          total: result.total,
          columns: CHOTOT_COLUMNS,
          rows: [...gathered],
        });
        if (result.rawCount < 50) break;
        if (result.total != null && (page + 1) * 50 >= result.total) break;
      }
      if (run !== runRef.current) return;
      if (gathered.length === 0) {
        setError("Không có tin nào trong khoảng này. Nới giá, đổi tỉnh, hoặc bỏ từ khóa.");
      } else {
        setHistory((current) =>
          [{ id: crypto.randomUUID(), at: new Date().toISOString(), label: title, form, count: gathered.length }, ...current].slice(0, 8),
        );
      }
    } catch (caught) {
      if (run === runRef.current) setError(errorText(caught));
    } finally {
      if (run === runRef.current) {
        setPending(false);
        setProgress("");
      }
    }
  }

  function handleSmartEnrich() {
    if (!sheet || sheet.rows.length === 0) return;
    const result = enrichRowsWithDomainSpecs(sheet.columns, sheet.rows, enrichDomain);
    const domainLabels: Record<Exclude<EnrichDomain, "auto">, string> = {
      compute: "Máy tính / Laptop",
      mobile: "Điện thoại / Tablet",
      vehicle: "Xe máy / Ô tô",
      property: "Bất động sản",
    };
    setSheet({
      ...sheet,
      columns: result.columns,
      rows: result.rows,
    });
    setNotice(
      result.addedCount > 0
        ? `Đã bóc tách thông số ngành ${domainLabels[result.domain]} cho ${result.addedCount}/${sheet.rows.length} dòng.`
        : `Không phát hiện thêm thông số ngành ${domainLabels[result.domain]} trong văn bản hiện tại.`,
    );
  }

  async function exportAs(kind: "xlsx" | "csv" | "json" | "copy") {
    if (!sheet || exportRows.length === 0 || visible.length === 0) return;
    const filename = fileStamp(sheet.title);
    try {
      if (kind === "xlsx") await downloadXlsx(filename, sheet.title, visible, exportRows);
      if (kind === "csv") downloadCsv(filename, visible, exportRows);
      if (kind === "json") downloadJson(filename, visible, exportRows);
      if (kind === "copy") {
        await copyTable(visible, exportRows);
        setNotice("Đã chép bảng. Dán vào Excel hoặc Google Sheet.");
        return;
      }
      setNotice(`Đã xuất ${exportRows.length} dòng, ${visible.length} cột.`);
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  const popular = POPULAR_REGION_IDS.map((id) => REGIONS.find((region) => region.id === id)).filter(
    (region): region is { id: string; name: string } => Boolean(region),
  );
  const rest = REGIONS.filter((region) => !POPULAR_REGION_IDS.includes(region.id));

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 py-5 lg:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-md bg-stamp font-display text-2xl text-sheet">
              G
            </span>
            <div>
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Sổ tin rao</p>
              <h1 className="font-display text-4xl leading-none text-ink">Gặt</h1>
            </div>
          </div>
          <p className="hidden max-w-xs text-right text-sm text-pretty text-muted sm:block">
            Lọc tin theo giá, tách cấu hình, xuất đúng các cột đang bật.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-12 lg:px-6">
        <form onSubmit={harvest} className="flex flex-col gap-4 lg:col-span-4">
          <div className="flex rounded-md border border-line bg-sheet p-1">
            <SourceButton active={form.source === "chotot"} onClick={() => patch({ source: "chotot" })}>
              Chợ Tốt
            </SourceButton>
            <SourceButton active={form.source === "page"} onClick={() => patch({ source: "page" })}>
              Trang khác
            </SourceButton>
          </div>

          {form.source === "chotot" ? (
            <>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="min-h-11 rounded-full border border-line bg-sheet px-3 text-sm text-ink hover:border-ink"
                    onClick={() => patch(preset.form)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <Field label="Từ khóa">
                <input
                  className={control}
                  value={form.q}
                  placeholder="pc cũ, i5, rtx 3060…"
                  maxLength={80}
                  onChange={(event) => patch({ q: event.target.value })}
                />
              </Field>
              <Field label="Danh mục">
                <select className={control} value={form.category} onChange={(event) => patch({ category: event.target.value })}>
                  {CATEGORIES.map((category) => (
                    <option key={category.id || "all"} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tỉnh thành">
                <select className={control} value={form.region} onChange={(event) => patch({ region: event.target.value })}>
                  <option value="">Toàn quốc</option>
                  {popular.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.name}
                    </option>
                  ))}
                  <option disabled>────────</option>
                  {rest.map((region) => (
                    <option key={region.id} value={region.id}>
                      {region.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Giá từ (triệu)">
                  <input
                    className={control}
                    inputMode="decimal"
                    value={form.priceFrom}
                    placeholder="10"
                    onChange={(event) => patch({ priceFrom: event.target.value })}
                  />
                </Field>
                <Field label="Đến (triệu)">
                  <input
                    className={control}
                    inputMode="decimal"
                    value={form.priceTo}
                    placeholder="18"
                    onChange={(event) => patch({ priceTo: event.target.value })}
                  />
                </Field>
              </div>
              <Field label="Độ sâu">
                <select
                  className={control}
                  value={String(form.pages)}
                  onChange={(event) => patch({ pages: Number(event.target.value) })}
                >
                  <option value="1">1 trang · khoảng 50 tin</option>
                  <option value="2">2 trang · khoảng 100 tin</option>
                  <option value="4">4 trang · khoảng 200 tin</option>
                  <option value="6">6 trang · khoảng 300 tin</option>
                </select>
              </Field>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {WEB_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="min-h-11 rounded-full border border-line bg-sheet px-3 text-sm text-ink hover:border-ink"
                    onClick={() => {
                      setInspection(null);
                      patch({
                        pageUrl: preset.url,
                        targetId: preset.targetId,
                        rowSelector: preset.rowSelector,
                        crawlMode: "single",
                        useCustomSchema: false,
                      });
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <CustomScraperBuilder
                form={form}
                userTemplates={userTemplates}
                onPatch={patch}
                onSaveTemplate={saveUserTemplate}
                onDeleteTemplate={deleteUserTemplate}
                onImportTemplate={importUserTemplate}
                onNotice={setNotice}
              />

              {form.crawlMode !== "batch" && (
                <Field
                  label={
                    form.crawlMode === "pagination"
                      ? "Địa chỉ trang (hỗ trợ chèn {page})"
                      : "Địa chỉ trang (HTML / JSON / RSS / Sitemap)"
                  }
                >
                  <input
                    className={control}
                    type={form.crawlMode === "pagination" && form.pageUrl.includes("{page}") ? "text" : "url"}
                    required
                    placeholder="https://…"
                    value={form.pageUrl}
                    onChange={(event) => {
                      setInspection(null);
                      patch({ pageUrl: event.target.value, targetId: "auto" });
                    }}
                  />
                </Field>
              )}

              <SiteInspectorPanel
                inspection={inspection}
                inspecting={inspecting}
                selectedTargetId={form.targetId}
                selectedSelector={form.rowSelector}
                disabled={
                  pending ||
                  (form.crawlMode === "batch"
                    ? parseBatchUrls(form.batchUrls).length === 0
                    : !form.pageUrl.trim())
                }
                onInspect={runInspect}
                onPickSource={pickDiscoveredSource}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Chế độ trích xuất">
                  <select
                    className={control}
                    value={form.rowSelector.trim() ? "selector" : form.targetId}
                    onChange={(event) => {
                      const val = event.target.value;
                      if (val === "selector") {
                        patch({ targetId: "auto" });
                      } else {
                        patch({ targetId: val, rowSelector: "" });
                      }
                    }}
                  >
                    <option value="auto">Tự động nhận diện</option>
                    <option value="json-ld">Schema.org (JSON-LD)</option>
                    <option value="rss">RSS / Atom / Sitemap</option>
                    <option value="table:0">Bảng HTML đầu tiên</option>
                    <option value="links">Mọi liên kết & tài liệu</option>
                    <option value="meta">Thông tin Meta / OpenGraph</option>
                    {form.targetId.startsWith("next-data:") && (
                      <option value={form.targetId}>Next.js ({form.targetId.replace("next-data:", "")})</option>
                    )}
                    {form.targetId.startsWith("json:") && (
                      <option value={form.targetId}>JSON ({form.targetId.replace("json:", "")})</option>
                    )}
                    {form.targetId.startsWith("table:") && form.targetId !== "table:0" && (
                      <option value={form.targetId}>Bảng HTML #{Number(form.targetId.slice(6)) + 1}</option>
                    )}
                    <option value="selector">Theo bộ chọn CSS</option>
                  </select>
                </Field>
                <Field label="Giả lập trình duyệt">
                  <select
                    className={control}
                    value={form.userAgent}
                    onChange={(event) => patch({ userAgent: event.target.value as "desktop" | "mobile" })}
                  >
                    <option value="desktop">Máy tính (Desktop)</option>
                    <option value="mobile">Di động (Mobile)</option>
                  </select>
                </Field>
              </div>

              <Field label="Bộ chọn CSS dòng (tùy chọn)">
                <input
                  className={control}
                  placeholder="article.card, .product-item, table tr…"
                  value={form.rowSelector}
                  maxLength={160}
                  onChange={(event) => patch({ rowSelector: event.target.value })}
                />
              </Field>
              <p className="text-sm text-pretty text-muted">
                Bấm Khám phá để dò tự động các bảng HTML, thẻ sản phẩm lặp lại, JSON-LD, Next.js SSR hoặc RSS trên trang.
              </p>
            </>
          )}

          {pending ? (
            <button type="button" onClick={stop} className="min-h-11 rounded-md border border-ink bg-ink px-4 font-medium text-sheet">
              <span className="inline-flex items-center justify-center gap-2">
                <Square className="size-4" aria-hidden="true" />
                Dừng
              </span>
            </button>
          ) : (
            <button type="submit" className="min-h-11 rounded-md bg-stamp px-4 font-medium text-sheet hover:bg-stamp/90">
              Gặt tin
            </button>
          )}
          <p className="min-h-5 text-sm text-muted" aria-live="polite">
            {progress || "Chỉ đọc tin công khai. Không lấy số điện thoại."}
          </p>

          {history.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Mẻ gần đây</p>
              <ul className="flex flex-col gap-1">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="min-h-11 w-full rounded-md px-2 text-left hover:bg-ink/5"
                      onClick={() => patch(item.form)}
                    >
                      <span className="block truncate text-sm text-ink">{item.label}</span>
                      <span className="block text-xs text-muted tabular-nums">{item.count} dòng</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>

        <section className="min-w-0 lg:col-span-8">
          {error && (
            <p className="mb-4 rounded-md border border-stamp bg-sheet px-3 py-3 text-sm text-stamp" role="alert">
              {error}
            </p>
          )}

          {!sheet || (sheet.rows.length === 0 && !pending) ? (
            <div className="border border-dashed border-line bg-sheet px-6 py-16 text-center">
              <p className="font-display text-3xl text-ink">Chưa có mẻ nào</p>
              <p className="mx-auto mt-3 max-w-md text-pretty text-muted">
                Phiếu đang để máy tính để bàn, 10–18 triệu, TP.HCM. Bấm Gặt tin để kéo tin thật, rồi xuất Excel theo CPU, RAM, VGA.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-3xl text-ink">{sheet.title}</h2>
                  <p className="text-sm text-muted">
                    {sheet.total != null
                      ? `Khoảng ${sheet.total.toLocaleString("vi-VN")} tin khớp · đang giữ ${sheet.rows.length}`
                      : `${sheet.rows.length} dòng`}
                    {picked.length > 0 ? ` · đã chọn ${picked.length}` : ""}
                  </p>
                </div>
              </div>

              {prices.length > 0 && (
                <div className="grid grid-cols-2 gap-4 border border-line bg-sheet p-4 sm:grid-cols-4">
                  <Stat label="Có giá" value={String(prices.length)} />
                  <Stat label="Thấp nhất" value={formatTrieu(Math.min(...prices))} />
                  <Stat label="Trung vị" value={mid != null ? formatTrieu(mid) : "—"} />
                  <Stat label="Cao nhất" value={formatTrieu(Math.max(...prices))} />
                </div>
              )}

              {bars.length > 1 && (
                <ul className="flex flex-col gap-2">
                  {bars.map((bar) => (
                    <li key={bar.label} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-xs text-muted">
                      <span className="tabular-nums">{bar.label}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-line">
                        <span className="block h-full bg-stamp" style={{ width: `${bar.pct}%` }} />
                      </span>
                      <span className="text-right tabular-nums text-ink">{bar.count}</span>
                    </li>
                  ))}
                </ul>
              )}

              {sheet.note && <p className="text-sm text-pretty text-muted">{sheet.note}</p>}

              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">Lọc trong mẻ</span>
                  <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" aria-hidden="true" />
                  <input
                    className={`${control} pl-9`}
                    value={filter}
                    placeholder="Lọc trong mẻ: 3060, Thủ Đức, i5…"
                    onChange={(event) => setFilter(event.target.value)}
                  />
                </label>
                <label className="sm:w-44">
                  <span className="sr-only">Sắp xếp</span>
                  <select className={control} value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
                    <option value="new">Mới gặt</option>
                    <option value="deal-best">Độ hời (Giá tốt)</option>
                    <option value="price-asc">Giá tăng</option>
                    <option value="price-desc">Giá giảm</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-sheet p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                    <Filter className="size-3.5" aria-hidden="true" />
                    Lọc thông minh:
                  </span>
                  <button
                    type="button"
                    aria-pressed={hideDupAndBait}
                    onClick={() => setHideDupAndBait((v) => !v)}
                    className={
                      hideDupAndBait
                        ? "min-h-9 rounded-full border border-stamp bg-stamp px-3 text-xs font-medium text-sheet"
                        : "min-h-9 rounded-full border border-line bg-paper px-3 text-xs text-ink hover:border-ink"
                    }
                  >
                    Khử trùng & giá ảo ({dealSummary.duplicateCount + dealSummary.baitCount})
                  </button>
                  {dealSummary.greatCount > 0 && (
                    <button
                      type="button"
                      aria-pressed={onlyGreatDeals}
                      onClick={() => setOnlyGreatDeals((v) => !v)}
                      className={
                        onlyGreatDeals
                          ? "min-h-9 rounded-full border border-stamp bg-stamp px-3 text-xs font-medium text-sheet"
                          : "min-h-9 rounded-full border border-line bg-paper px-3 text-xs text-ink hover:border-ink"
                      }
                    >
                      Giá hời ({dealSummary.greatCount})
                    </button>
                  )}
                  {sheet.source === "chotot" && (
                    <button
                      type="button"
                      aria-pressed={onlyPersonalSeller}
                      onClick={() => setOnlyPersonalSeller((v) => !v)}
                      className={
                        onlyPersonalSeller
                          ? "min-h-9 rounded-full border border-stamp bg-stamp px-3 text-xs font-medium text-sheet"
                          : "min-h-9 rounded-full border border-line bg-paper px-3 text-xs text-ink hover:border-ink"
                      }
                    >
                      Chỉ cá nhân
                    </button>
                  )}
                </div>

                {sheet.source === "page" && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Chọn ngành để tách thông số"
                      value={enrichDomain}
                      onChange={(e) => setEnrichDomain(e.target.value as EnrichDomain)}
                      className="min-h-9 rounded border border-line bg-paper px-2 text-xs text-ink"
                    >
                      <option value="auto">Tự nhận ngành</option>
                      <option value="compute">PC / Laptop</option>
                      <option value="mobile">Điện thoại</option>
                      <option value="vehicle">Xe cộ</option>
                      <option value="property">Bất động sản</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleSmartEnrich}
                      className="inline-flex min-h-9 items-center gap-1 rounded border border-ink bg-sheet px-2.5 text-xs font-medium text-ink hover:bg-ink hover:text-sheet"
                    >
                      <Sparkles className="size-3.5 text-stamp" aria-hidden="true" />
                      Tách thông số
                    </button>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Cột đưa vào file</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {sheet.columns.map((column) => {
                    const on = !hidden.includes(column.key);
                    return (
                      <button
                        key={column.key}
                        type="button"
                        aria-pressed={on}
                        className={
                          on
                            ? "min-h-11 shrink-0 rounded-full border border-stamp bg-stamp px-3 text-sm text-sheet"
                            : "min-h-11 shrink-0 rounded-full border border-line bg-sheet px-3 text-sm text-ink"
                        }
                        onClick={() =>
                          setHidden((current) =>
                            current.includes(column.key) ? current.filter((key) => key !== column.key) : [...current, column.key],
                          )
                        }
                      >
                        {column.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <ExportButton onClick={() => exportAs("xlsx")} disabled={exportRows.length === 0 || visible.length === 0}>
                  <FileSpreadsheet className="size-4" aria-hidden="true" />
                  Excel
                </ExportButton>
                <ExportButton onClick={() => exportAs("csv")} disabled={exportRows.length === 0 || visible.length === 0}>
                  <Download className="size-4" aria-hidden="true" />
                  CSV
                </ExportButton>
                <ExportButton onClick={() => exportAs("json")} disabled={exportRows.length === 0 || visible.length === 0}>
                  JSON
                </ExportButton>
                <ExportButton onClick={() => exportAs("copy")} disabled={exportRows.length === 0 || visible.length === 0}>
                  Chép bảng
                </ExportButton>
              </div>
              <p className="text-sm text-muted" aria-live="polite">
                {notice ||
                  (visible.length === 0
                    ? "Bật ít nhất một cột trước khi xuất."
                    : picked.length
                      ? `File sẽ có ${exportRows.length} dòng đã chọn.`
                      : "Không chọn dòng thì file lấy mọi dòng đang hiện.")}
              </p>

              <div className="overflow-x-auto border border-line bg-sheet">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">Tin đã gặt</caption>
                  <thead className="bg-paper text-xs text-muted">
                    <tr>
                      <th className="w-12 px-3 py-3">
                        <input
                          type="checkbox"
                          className="size-4"
                          checked={allPicked}
                          aria-label="Chọn mọi dòng đang hiện"
                          onChange={() => setPicked(allPicked ? [] : view.map((row) => row.id))}
                        />
                      </th>
                      {visible.map((column) => (
                        <th key={column.key} className="px-3 py-3 font-medium whitespace-nowrap">
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {view.map((row) => (
                      <tr key={row.id} className="border-t border-line align-top">
                        <td className="px-3 py-3">
                          <input
                            type="checkbox"
                            className="size-4"
                            checked={picked.includes(row.id)}
                            aria-label="Chọn dòng"
                            onChange={() =>
                              setPicked((current) =>
                                current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id],
                              )
                            }
                          />
                        </td>
                        {visible.map((column) => (
                          <td key={column.key} className="max-w-xs px-3 py-3 text-ink">
                            <CellView column={column} row={row} intel={dealSummary.byRowId.get(row.id)} />
                          </td>
                        ))}
                      </tr>
                    ))}
                    {view.length === 0 && (
                      <tr>
                        <td colSpan={Math.max(visible.length + 1, 1)} className="px-3 py-8 text-center text-muted">
                          {pending ? "Đang kéo tin…" : "Không còn dòng nào khớp ô lọc."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function SourceButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "min-h-11 flex-1 rounded-sm bg-ink text-sm font-medium text-sheet"
          : "min-h-11 flex-1 rounded-sm text-sm text-muted"
      }
    >
      {children}
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-muted">{label}</div>
      <div className="truncate font-display text-2xl text-brass tabular-nums">{value}</div>
    </div>
  );
}

function ExportButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-sheet px-3 text-sm text-ink hover:border-ink disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function CellView({
  column,
  row,
  intel,
}: {
  column: Column;
  row: HarvestRow;
  intel?: RowIntelligence;
}) {
  const value = row.cells[column.key];
  if (value == null || value === "") return <span className="text-muted">—</span>;
  if (column.kind === "image" && typeof value === "string") {
    return (
      <img
        src={value}
        alt=""
        className="size-11 rounded-sm object-cover"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    );
  }
  if (column.kind === "url" && typeof value === "string") {
    return (
      <a href={value} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-stamp underline underline-offset-2">
        <Link2 className="size-4" aria-hidden="true" />
        Mở
      </a>
    );
  }
  if (column.kind === "number" && typeof value === "number") {
    if (column.key === "price") {
      return (
        <div className="flex flex-col items-start gap-1">
          <span className="whitespace-nowrap font-medium tabular-nums">{formatVnd(value)}</span>
          {intel && intel.dealKind !== "unpriced" && intel.dealKind !== "fair" && (
            <span
              className={
                intel.dealKind === "great"
                  ? "rounded bg-stamp/15 px-1.5 py-0.5 text-xs font-medium text-stamp"
                  : intel.dealKind === "bait"
                    ? "rounded border border-stamp/40 px-1.5 py-0.5 text-xs text-muted line-through"
                    : "rounded bg-paper px-1.5 py-0.5 text-xs text-brass"
              }
            >
              {intel.dealLabel}
            </span>
          )}
        </div>
      );
    }
    return <span className="whitespace-nowrap tabular-nums">{value.toLocaleString("vi-VN")}</span>;
  }
  if (column.key === "title") {
    return (
      <div className="flex flex-col items-start gap-1">
        {typeof row.cells.url === "string" ? (
          <a
            href={row.cells.url}
            target="_blank"
            rel="noreferrer"
            className="line-clamp-2 font-medium text-ink underline decoration-line underline-offset-2"
          >
            {String(value)}
          </a>
        ) : (
          <span className="line-clamp-2 font-medium text-ink">{String(value)}</span>
        )}
        {intel?.isDuplicate && (
          <span className="rounded border border-line bg-paper px-1.5 py-0.5 text-xs text-muted">Tin đăng trùng</span>
        )}
      </div>
    );
  }
  return <span className={column.key === "body" || column.key === "text" ? "line-clamp-3" : "line-clamp-2"}>{String(value)}</span>;
}

function trieuTick(value: number): string {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(value / 1_000_000);
}

function priceBars(prices: number[]): { label: string; count: number; pct: number }[] {
  if (prices.length < 4) return [];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return [{ label: formatTrieu(min), count: prices.length, pct: 100 }];
  const steps = 4;
  const span = (max - min) / steps;
  const buckets = Array.from({ length: steps }, (_, index) => ({
    from: min + span * index,
    to: index === steps - 1 ? max : min + span * (index + 1),
    count: 0,
  }));
  for (const price of prices) {
    let index = Math.floor((price - min) / span);
    if (index >= steps) index = steps - 1;
    buckets[index].count += 1;
  }
  const peak = Math.max(...buckets.map((bucket) => bucket.count));
  return buckets.map((bucket) => ({
    label: `${trieuTick(bucket.from)}–${trieuTick(bucket.to)} tr`,
    count: bucket.count,
    pct: peak ? Math.max(6, Math.round((bucket.count / peak) * 100)) : 0,
  }));
}
