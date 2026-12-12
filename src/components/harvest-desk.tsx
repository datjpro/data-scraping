import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  BarChart3,
  Bookmark,
  Camera,
  ChevronDown,
  ChevronUp,
  Columns3,
  Copy,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  GitCompareArrows,
  Globe,
  History,
  Link2,
  Search,
  Sparkles,
  Square,
  Store,
} from "lucide-react";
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
import { CrawlScopeFields, CustomScraperBuilder } from "@/components/custom-scraper-builder";
import { SiteInspectorPanel } from "@/components/site-inspector-panel";
import { PcPriceReferencePanel } from "@/components/pc-price-reference-panel";
import {
  DiffBanner,
  SnapshotsDrawer,
  WatchlistDrawer,
  type DiffFilterMode,
} from "@/components/watchlist-and-snapshots-bar";
import { buildPaginatedUrls, mergeHarvestBatches, parseBatchUrls } from "@/lib/custom-scraper";
import { analyzeDealsAndDuplicates, type RowIntelligence } from "@/lib/deal-analyzer";
import {
  DEFAULT_PC_PRICE_CATALOG,
  PC_REFERENCE_SHEET_COLUMNS,
  catalogToHarvestRows,
  estimateRowPcReference,
  flattenPcPriceCatalog,
  formatPriceRange,
  prettifyCatalogNote,
  type PcPriceCatalog,
  type PcReferenceItem,
  type PriceRange,
  type RowPcReferenceEstimate,
} from "@/lib/pc-price-reference";
import {
  detectDomainFromCategoryOrText,
  enrichRowsWithDomainSpecs,
  type EnrichDomain,
} from "@/lib/domain-extractors";
import type { ScraperTemplate } from "@/lib/scraper-templates";
import {
  createSnapshotRecord,
  diffHarvestSnapshots,
  toggleWatchlistRow,
  type RowDiffInfo,
  type SavedSnapshot,
  type WatchlistItem,
} from "@/lib/snapshots-and-diff";
import type { DiscoveredSource, PageInspection } from "@/lib/web-inspector";
import {
  copyMarkdown,
  copyTable,
  downloadCsv,
  downloadJson,
  downloadXlsx,
  median,
  pricedValues,
} from "@/lib/export-file";
import { errorText, fileStamp, formatTrieu, formatVnd, parseTrieu } from "@/lib/format";

const MarketAnalyticsPanel = lazy(() =>
  import("@/components/market-analytics-panel").then((mod) => ({
    default: mod.MarketAnalyticsPanel,
  })),
);

const STORE = "gat.session.v1";
const TEMPLATES_STORE = "gat.templates.v1";
const SNAPSHOTS_STORE = "gat.snapshots.v1";
const WATCHLIST_STORE = "gat.watchlist.v1";
const PC_CATALOG_STORE = "gat.pc_catalog.v1";

const control =
  "min-h-10 w-full rounded-md border border-line bg-sheet px-3 text-sm text-ink outline-none transition-colors focus-visible:border-stamp";

type TopDrawer = "pc-ref" | "pc-builder" | "snapshots" | "watchlist" | null;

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
      return urls.length > 0
        ? `Lô ${urls.length} URL (${new URL(urls[0]).hostname})`
        : "Lô nhiều URL";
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
      <span className="mb-1.5 block text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </span>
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

  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [customPcCatalog, setCustomPcCatalog] = useState<PcPriceCatalog | null>(null);
  const [compareSnapshotId, setCompareSnapshotId] = useState("");
  const [diffFilter, setDiffFilter] = useState<DiffFilterMode>("all");
  const [picked, setPicked] = useState<string[]>([]);

  // Clean UI toggles so panels don't pile up above the table
  const [activeDrawer, setActiveDrawer] = useState<TopDrawer>(null);
  const [showChart, setShowChart] = useState(false);
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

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
      const rawSnaps = localStorage.getItem(SNAPSHOTS_STORE);
      if (rawSnaps) {
        const parsedSnaps = JSON.parse(rawSnaps) as SavedSnapshot[];
        if (Array.isArray(parsedSnaps)) setSnapshots(parsedSnaps);
      }
      const rawWatch = localStorage.getItem(WATCHLIST_STORE);
      if (rawWatch) {
        const parsedWatch = JSON.parse(rawWatch) as WatchlistItem[];
        if (Array.isArray(parsedWatch)) setWatchlist(parsedWatch);
      }
      const rawPcCat = localStorage.getItem(PC_CATALOG_STORE);
      if (rawPcCat) {
        const parsedCat = JSON.parse(rawPcCat) as PcPriceCatalog;
        if (parsedCat && typeof parsedCat === "object" && parsedCat.components) {
          setCustomPcCatalog(parsedCat);
        }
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
      localStorage.setItem(SNAPSHOTS_STORE, JSON.stringify(snapshots));
      localStorage.setItem(WATCHLIST_STORE, JSON.stringify(watchlist));
      if (customPcCatalog) {
        localStorage.setItem(PC_CATALOG_STORE, JSON.stringify(customPcCatalog));
      } else {
        localStorage.removeItem(PC_CATALOG_STORE);
      }
    } catch {
      /* localStorage quota exceeded — table continues working */
    }
  }, [ready, form, hidden, sheet, history, userTemplates, snapshots, watchlist, customPcCatalog]);

  function toggleDrawer(next: Exclude<TopDrawer, null>) {
    setActiveDrawer((cur) => (cur === next ? null : next));
  }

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

  const visible = useMemo(
    () => (sheet ? sheet.columns.filter((column) => !hidden.includes(column.key)) : []),
    [sheet, hidden],
  );

  const activePcCatalog = customPcCatalog ?? DEFAULT_PC_PRICE_CATALOG;
  const pcCatalogCount = useMemo(
    () => flattenPcPriceCatalog(activePcCatalog).length,
    [activePcCatalog],
  );

  const dealSummary = useMemo(() => analyzeDealsAndDuplicates(sheet?.rows ?? []), [sheet]);

  const pcEstimatesByRowId = useMemo(() => {
    const map = new Map<string, RowPcReferenceEstimate>();
    for (const row of sheet?.rows ?? []) {
      const est = estimateRowPcReference(row, activePcCatalog);
      if (est) map.set(row.id, est);
    }
    return map;
  }, [sheet, activePcCatalog]);

  const activeDiff = useMemo(() => {
    if (!sheet || !compareSnapshotId) return null;
    const base = snapshots.find((s) => s.id === compareSnapshotId);
    if (!base) return null;
    return diffHarvestSnapshots(sheet.rows, base.rows);
  }, [sheet, compareSnapshotId, snapshots]);

  const watchlistIds = useMemo(() => new Set(watchlist.map((w) => w.id)), [watchlist]);

  const view = useMemo(() => {
    const rows = sheet?.rows ?? [];
    const needle = filter.trim().toLowerCase();
    const matched = rows.filter((row) => {
      const info = dealSummary.byRowId.get(row.id);
      if (hideDupAndBait && (info?.isDuplicate || info?.dealKind === "bait")) return false;
      if (onlyGreatDeals && info?.dealKind !== "great") return false;
      if (onlyPersonalSeller && row.cells.sellerType && row.cells.sellerType !== "Cá nhân")
        return false;
      if (activeDiff && diffFilter !== "all") {
        const d = activeDiff.byRowId.get(row.id);
        if (diffFilter === "new" && d?.status !== "new") return false;
        if (diffFilter === "price-down" && d?.status !== "price-down") return false;
      }
      if (!needle) return true;
      return Object.values(row.cells).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(needle),
      );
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
  }, [
    sheet,
    filter,
    sort,
    dealSummary,
    hideDupAndBait,
    onlyGreatDeals,
    onlyPersonalSeller,
    activeDiff,
    diffFilter,
  ]);

  const prices = useMemo(() => pricedValues(view), [view]);
  const mid = median(prices);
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
    setNotice(`Đã chọn nguồn: ${source.label}. Bấm Gặt tin để trích xuất ngay.`);
  }

  async function harvest(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setFilter("");
    setPicked([]);
    setSort("new");
    setShowColumnPicker(false);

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
            [
              {
                id: crypto.randomUUID(),
                at: new Date().toISOString(),
                label,
                form,
                count: finalMerged.rows.length,
              },
              ...current,
            ].slice(0, 8),
          );
          return;
        }

        if (form.crawlMode === "pagination") {
          const rawPattern = form.pageUrl.trim();
          const hasPattern = rawPattern.includes("{page}");
          const plannedUrls = hasPattern
            ? buildPaginatedUrls(rawPattern, form.startPage, form.maxPages)
            : [rawPattern];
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
            [
              {
                id: crypto.randomUUID(),
                at: new Date().toISOString(),
                label: title,
                form,
                count: finalMerged.rows.length,
              },
              ...current,
            ].slice(0, 8),
          );
          return;
        }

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
          [
            {
              id: crypto.randomUUID(),
              at: new Date().toISOString(),
              label: title,
              form,
              count: result.rows.length,
            },
            ...current,
          ].slice(0, 8),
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
        setProgress(`Đang đọc trang ${page + 1}/${pages}…`);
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
            ? "Chợ Tốt chỉ báo tối đa 10.000 tin. Siết thêm từ khóa hoặc khoảng giá để mẻ gọn hơn."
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
        setError("Không có tin nào khớp khoảng này. Hãy nới khung giá, đổi tỉnh hoặc bớt từ khóa.");
      } else {
        setHistory((current) =>
          [
            {
              id: crypto.randomUUID(),
              at: new Date().toISOString(),
              label: title,
              form,
              count: gathered.length,
            },
            ...current,
          ].slice(0, 8),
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

  async function exportAs(kind: "xlsx" | "csv" | "json" | "copy" | "markdown") {
    if (!sheet || exportRows.length === 0 || visible.length === 0) return;
    const filename = fileStamp(sheet.title);
    try {
      if (kind === "xlsx")
        await downloadXlsx(filename, sheet.title, visible, exportRows, watchlist);
      if (kind === "csv") downloadCsv(filename, visible, exportRows);
      if (kind === "json") downloadJson(filename, visible, exportRows);
      if (kind === "markdown") {
        await copyMarkdown(visible, exportRows);
        setNotice("Đã chép bảng Markdown. Dán ngay vào Notion, GitHub hoặc tài liệu.");
        return;
      }
      if (kind === "copy") {
        await copyTable(visible, exportRows);
        setNotice("Đã chép bảng. Dán ngay vào Excel hoặc Google Sheet.");
        return;
      }
      setNotice(`Đã xuất file gồm ${exportRows.length} dòng, ${visible.length} cột.`);
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  function handleSaveSnapshot() {
    if (!sheet || sheet.rows.length === 0) return;
    const snap = createSnapshotRecord(sheet.title, sheet.source, sheet.columns, sheet.rows);
    setSnapshots((prev) => [snap, ...prev].slice(0, 10));
    setNotice(`Đã lưu bản chụp "${sheet.title}" (${snap.rows.length} dòng).`);
  }

  function handleRestoreSnapshot(snap: SavedSnapshot) {
    setSheet({
      source: snap.source,
      title: snap.title,
      note: `Đang mở lại bản chụp lưu lúc ${new Date(snap.createdAt).toLocaleString("vi-VN")}.`,
      total: null,
      columns: snap.columns,
      rows: snap.rows,
    });
    setHidden([]);
    setCompareSnapshotId("");
    setDiffFilter("all");
  }

  function handleToggleWatch(row: HarvestRow) {
    const res = toggleWatchlistRow(watchlist, row, sheet?.title ?? "Mẻ gặt");
    setWatchlist(res.next);
    setNotice(res.added ? "Đã thêm vào Sổ ghim." : "Đã gỡ khỏi Sổ ghim.");
  }

  function handleOpenPcCatalogAsSheet() {
    setSheet({
      source: "page",
      title: `Bảng giá linh kiện PC tham khảo (${activePcCatalog.metadata.updated_date})`,
      note: prettifyCatalogNote(activePcCatalog.metadata.note),
      total: null,
      columns: PC_REFERENCE_SHEET_COLUMNS,
      rows: catalogToHarvestRows(activePcCatalog),
    });
    setHidden([]);
    setFilter("");
    setPicked([]);
    setCompareSnapshotId("");
    setDiffFilter("all");
    setActiveDrawer(null);
    setNotice(
      "Đã mở bảng 44 mã linh kiện PC tham khảo. Bạn có thể lọc, bật biểu đồ hoặc xuất Excel / CSV / Markdown.",
    );
  }

  function handleApplyChototPartSearch(item: PcReferenceItem) {
    const lowTr = Math.max(0.1, Math.round((item.usedRange[0] * 0.7) / 100_000) / 10);
    const highTr = Math.round((item.usedRange[1] * 1.35) / 100_000) / 10;
    patch({
      source: "chotot",
      category: "5060",
      q: item.searchKeyword,
      priceFrom: String(lowTr),
      priceTo: String(highTr),
    });
    setActiveDrawer(null);
    setNotice(
      `Đã điền bộ lọc Chợ Tốt cho "${item.shortName}" (giá cũ TK ${formatPriceRange(item.usedRange)}). Bấm Gặt tin bên trái để kéo tin rao.`,
    );
  }

  function handleApplyChototBuildSearch(usedRange: PriceRange, keywordHint: string) {
    const lowTr = Math.max(1, Math.floor((usedRange[0] * 0.8) / 500_000) * 0.5);
    const highTr = Math.ceil((usedRange[1] * 1.25) / 500_000) * 0.5;
    patch({
      source: "chotot",
      category: "5070",
      q: keywordHint,
      priceFrom: String(lowTr),
      priceTo: String(highTr),
    });
    setActiveDrawer(null);
    setNotice(
      `Đã điền khung giá săn PC để bàn (${lowTr}–${highTr} triệu) theo dàn tham chiếu (${formatPriceRange(usedRange)}). Bấm Gặt tin bên trái để dò.`,
    );
  }

  const popular = POPULAR_REGION_IDS.map((id) => REGIONS.find((region) => region.id === id)).filter(
    (region): region is { id: string; name: string } => Boolean(region),
  );
  const rest = REGIONS.filter((region) => !POPULAR_REGION_IDS.includes(region.id));

  const hasSheetRows = Boolean(sheet && (sheet.rows.length > 0 || pending));

  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-sheet/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-stamp font-display text-2xl text-sheet shadow-xs">
              G
            </span>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="font-display text-2xl leading-none text-ink sm:text-3xl">Gặt</h1>
                <span className="hidden text-xs font-medium tracking-wide text-muted uppercase sm:inline">
                  Sổ thu thập &amp; định giá tin rao
                </span>
              </div>
              <p className="text-xs text-muted">
                Quét tin công khai · Bóc tách cấu hình · Đối chiếu giá thị trường
              </p>
            </div>
          </div>

          <nav
            aria-label="Công cụ tra cứu và sổ lưu"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            <HeaderToolButton
              active={activeDrawer === "pc-ref" || activeDrawer === "pc-builder"}
              onClick={() =>
                setActiveDrawer((cur) =>
                  cur === "pc-ref" || cur === "pc-builder" ? null : "pc-ref",
                )
              }
            >
              <Cpu className="size-3.5 text-stamp" aria-hidden="true" />
              <span>Giá LK PC</span>
              <span className="rounded bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-brass tabular-nums">
                {pcCatalogCount}
              </span>
            </HeaderToolButton>

            <HeaderToolButton
              active={activeDrawer === "snapshots"}
              onClick={() => toggleDrawer("snapshots")}
            >
              <History className="size-3.5" aria-hidden="true" />
              <span>Bản chụp</span>
              {snapshots.length > 0 && (
                <span className="rounded bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-ink tabular-nums">
                  {snapshots.length}
                </span>
              )}
            </HeaderToolButton>

            <HeaderToolButton
              active={activeDrawer === "watchlist"}
              onClick={() => toggleDrawer("watchlist")}
            >
              <Bookmark className="size-3.5" aria-hidden="true" />
              <span>Sổ ghim</span>
              {watchlist.length > 0 && (
                <span className="rounded bg-stamp/15 px-1.5 py-0.5 text-[11px] font-semibold text-stamp tabular-nums">
                  {watchlist.length}
                </span>
              )}
            </HeaderToolButton>
          </nav>
        </div>
      </header>

      {/* Main 2-column Workspace */}
      <main className="mx-auto grid max-w-[1440px] items-start gap-6 px-4 py-5 lg:grid-cols-[350px_minmax(0,1fr)] lg:px-6 xl:grid-cols-[370px_minmax(0,1fr)]">
        {/* Left Sidebar: Structured Step-by-Step Scraper Form */}
        <aside className="rounded-lg border border-line bg-sheet shadow-(--shadow-card) lg:sticky lg:top-[76px]">
          <form onSubmit={harvest} className="flex flex-col divide-y divide-line">
            {/* Step 1: Source Switcher */}
            <div className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                  1. Nguồn thu thập
                </span>
                <span className="text-[11px] text-muted">
                  {form.source === "chotot" ? "API rao vặt VN" : "HTML · JSON · RSS"}
                </span>
              </div>
              <div className="grid grid-cols-2 rounded-md border border-line bg-paper p-1">
                <SourceButton
                  active={form.source === "chotot"}
                  onClick={() => patch({ source: "chotot" })}
                >
                  <Store className="size-3.5" aria-hidden="true" />
                  Chợ Tốt
                </SourceButton>
                <SourceButton
                  active={form.source === "page"}
                  onClick={() => patch({ source: "page" })}
                >
                  <Globe className="size-3.5" aria-hidden="true" />
                  Trang web khác
                </SourceButton>
              </div>
            </div>

            {/* Step 2: Filter / Extraction Parameters */}
            <div className="flex flex-col gap-3.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                  {form.source === "chotot" ? "2. Bộ lọc tìm tin" : "2. Cấu hình trang quét"}
                </span>
              </div>

              {form.source === "chotot" ? (
                <>
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-muted">
                      Mẫu lọc nhanh
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PRESETS.map((preset) => {
                        const isMatch =
                          form.category === preset.form.category &&
                          form.priceFrom === preset.form.priceFrom &&
                          form.priceTo === preset.form.priceTo &&
                          !form.q;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => patch(preset.form)}
                            className={
                              isMatch
                                ? "min-h-9 rounded-md border border-stamp bg-stamp/10 px-2.5 text-left text-xs font-semibold text-stamp"
                                : "min-h-9 rounded-md border border-line bg-paper/65 px-2.5 text-left text-xs text-ink hover:border-ink"
                            }
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Field label="Từ khóa">
                    <input
                      className={control}
                      value={form.q}
                      placeholder="VD: i5 12400f, rtx 3060, b760m…"
                      maxLength={80}
                      onChange={(event) => patch({ q: event.target.value })}
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <Field label="Danh mục">
                      <select
                        className={control}
                        value={form.category}
                        onChange={(event) => patch({ category: event.target.value })}
                      >
                        {CATEGORIES.map((category) => (
                          <option key={category.id || "all"} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Khu vực">
                      <select
                        className={control}
                        value={form.region}
                        onChange={(event) => patch({ region: event.target.value })}
                      >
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
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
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

                  <Field label="Số lượng tin quét">
                    <select
                      className={control}
                      value={String(form.pages)}
                      onChange={(event) => patch({ pages: Number(event.target.value) })}
                    >
                      <option value="1">1 trang (~50 tin)</option>
                      <option value="2">2 trang (~100 tin)</option>
                      <option value="4">4 trang (~200 tin)</option>
                      <option value="6">6 trang (~300 tin)</option>
                    </select>
                  </Field>
                </>
              ) : (
                <>
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-muted">
                      Nguồn mẫu thử nhanh
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {WEB_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className="min-h-8 rounded-md border border-line bg-paper/65 px-2.5 text-xs text-ink hover:border-ink"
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
                  </div>

                  <CrawlScopeFields
                    form={form}
                    onPatch={(partial) => {
                      if (partial.pageUrl !== undefined) setInspection(null);
                      patch(partial);
                    }}
                  />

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

                  <div className="grid grid-cols-2 gap-2.5">
                    <Field label="Kiểu trích xuất">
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
                        <option value="auto">Tự nhận diện</option>
                        <option value="json-ld">Schema JSON-LD</option>
                        <option value="rss">RSS / Sitemap</option>
                        <option value="table:0">Bảng HTML #1</option>
                        <option value="links">Mọi liên kết</option>
                        <option value="meta">Thẻ Meta / OG</option>
                        {form.targetId.startsWith("next-data:") && (
                          <option value={form.targetId}>
                            Next.js ({form.targetId.replace("next-data:", "")})
                          </option>
                        )}
                        {form.targetId.startsWith("json:") && (
                          <option value={form.targetId}>
                            JSON ({form.targetId.replace("json:", "")})
                          </option>
                        )}
                        {form.targetId.startsWith("table:") && form.targetId !== "table:0" && (
                          <option value={form.targetId}>
                            Bảng HTML #{Number(form.targetId.slice(6)) + 1}
                          </option>
                        )}
                        <option value="selector">Bộ chọn CSS</option>
                      </select>
                    </Field>

                    <Field label="Trình duyệt">
                      <select
                        className={control}
                        value={form.userAgent}
                        onChange={(event) =>
                          patch({ userAgent: event.target.value as "desktop" | "mobile" })
                        }
                      >
                        <option value="desktop">Desktop</option>
                        <option value="mobile">Mobile</option>
                      </select>
                    </Field>
                  </div>

                  <Field label="CSS dòng lặp (tùy chọn)">
                    <input
                      className={control}
                      placeholder="VD: article.card, .product-item, table tr…"
                      value={form.rowSelector}
                      maxLength={160}
                      onChange={(event) => patch({ rowSelector: event.target.value })}
                    />
                  </Field>

                  <CustomScraperBuilder
                    form={form}
                    userTemplates={userTemplates}
                    onPatch={patch}
                    onSaveTemplate={saveUserTemplate}
                    onDeleteTemplate={deleteUserTemplate}
                    onImportTemplate={importUserTemplate}
                    onNotice={setNotice}
                  />
                </>
              )}
            </div>

            {/* Step 3: Submit Action */}
            <div className="bg-paper/45 p-4">
              {pending ? (
                <button
                  type="button"
                  onClick={stop}
                  className="min-h-11 w-full rounded-md border border-ink bg-ink px-4 text-sm font-semibold text-sheet"
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    <Square className="size-4" aria-hidden="true" />
                    Dừng quét
                  </span>
                </button>
              ) : (
                <button
                  type="submit"
                  className="min-h-11 w-full rounded-md bg-stamp px-4 text-sm font-semibold text-sheet shadow-xs transition-colors hover:bg-stamp/90"
                >
                  Gặt tin ngay
                </button>
              )}
              <p className="mt-2 text-center text-xs text-muted" aria-live="polite">
                {progress || "Chỉ đọc dữ liệu hiển thị công khai · Không thu thập SĐT"}
              </p>
            </div>

            {/* Collapsible Recent Runs */}
            {history.length > 0 && (
              <div>
                <button
                  type="button"
                  aria-expanded={showHistory}
                  onClick={() => setShowHistory((v) => !v)}
                  className="flex min-h-10 w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold tracking-wide text-muted uppercase hover:text-ink"
                >
                  <span>Lịch sử mẻ gần đây ({history.length})</span>
                  {showHistory ? (
                    <ChevronUp className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="size-3.5" aria-hidden="true" />
                  )}
                </button>
                {showHistory && (
                  <ul className="flex flex-col divide-y divide-line border-t border-line px-2 py-1">
                    {history.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="flex min-h-10 w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left hover:bg-paper/70"
                          onClick={() => patch(item.form)}
                        >
                          <span className="truncate text-xs font-medium text-ink">
                            {item.label}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted tabular-nums">
                            {item.count} dòng
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>
        </aside>

        {/* Right Main Content Workspace */}
        <section className="flex min-w-0 flex-col gap-4">
          {/* Active Top Drawer (renders ONLY when opened, zero clutter when closed) */}
          {(activeDrawer === "pc-ref" || activeDrawer === "pc-builder") && (
            <PcPriceReferencePanel
              key={activeDrawer}
              catalog={activePcCatalog}
              isCustomCatalog={Boolean(customPcCatalog)}
              initialTab={activeDrawer === "pc-builder" ? "builder" : "lookup"}
              onClose={() => setActiveDrawer(null)}
              onUploadCatalog={(next) => {
                setCustomPcCatalog(next);
                setNotice(`Đã nạp bảng giá linh kiện PC mới (${next.metadata.updated_date}).`);
              }}
              onResetCatalog={() => {
                setCustomPcCatalog(null);
                setNotice("Đã khôi phục bảng giá linh kiện PC mặc định (2026-12-12).");
              }}
              onOpenAsSheet={handleOpenPcCatalogAsSheet}
              onApplyChototPartSearch={handleApplyChototPartSearch}
              onApplyChototBuildSearch={handleApplyChototBuildSearch}
            />
          )}

          {activeDrawer === "snapshots" && (
            <SnapshotsDrawer
              hasActiveSheet={Boolean(sheet && sheet.rows.length > 0)}
              snapshots={snapshots}
              onClose={() => setActiveDrawer(null)}
              onRestoreSnapshot={handleRestoreSnapshot}
              onDeleteSnapshot={(id) => {
                setSnapshots((prev) => prev.filter((s) => s.id !== id));
                if (compareSnapshotId === id) setCompareSnapshotId("");
              }}
              onCompareSnapshot={(id) => {
                setCompareSnapshotId(id);
                setDiffFilter("all");
              }}
            />
          )}

          {activeDrawer === "watchlist" && (
            <WatchlistDrawer
              watchlist={watchlist}
              onClose={() => setActiveDrawer(null)}
              onUpdateWatchNote={(id, note) =>
                setWatchlist((prev) => prev.map((w) => (w.id === id ? { ...w, note } : w)))
              }
              onRemoveWatchItem={(id) => setWatchlist((prev) => prev.filter((w) => w.id !== id))}
            />
          )}

          {/* Feedback Alerts */}
          {error && (
            <div
              className="rounded-lg border border-stamp bg-sheet px-4 py-3 text-sm text-stamp shadow-xs"
              role="alert"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              className="flex items-center justify-between gap-3 rounded-lg border border-line bg-sheet px-4 py-2.5 text-xs text-ink shadow-xs"
              aria-live="polite"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="shrink-0 font-medium text-muted hover:text-ink"
              >
                Ẩn
              </button>
            </div>
          )}

          {/* Empty State Hub vs Active Data Workspace */}
          {!hasSheetRows ? (
            <div className="rounded-lg border border-line bg-sheet p-6 shadow-(--shadow-card) sm:p-8">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-wide text-stamp uppercase">
                  Bắt đầu nhanh
                </p>
                <h2 className="mt-1 font-display text-3xl text-ink">
                  Chọn nguồn dữ liệu hoặc mở sổ giá tham khảo
                </h2>
                <p className="mt-2 text-sm text-pretty text-muted">
                  Phiếu bên trái đang đặt sẵn{" "}
                  <strong>Máy tính để bàn · TP.HCM · 10–18 triệu</strong>. Bấm{" "}
                  <strong>Gặt tin ngay</strong> để kéo dữ liệu thật và tự động đối chiếu cấu hình
                  CPU, RAM, VGA với bảng giá linh kiện thị trường.
                </p>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                <div className="flex flex-col justify-between rounded-md border border-line bg-paper/45 p-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Store className="size-4 text-stamp" aria-hidden="true" />
                      1. Săn tin rao Chợ Tốt
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      Tự tách thông số phần cứng, lọc tin đăng trùng, cảnh báo giá ảo và xếp hạng
                      món giá hời.
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {PRESETS.slice(0, 3).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => patch({ source: "chotot", ...preset.form })}
                        className="min-h-8 rounded border border-line bg-sheet px-2.5 text-xs font-medium text-ink hover:border-stamp hover:text-stamp"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-md border border-line bg-paper/45 p-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Cpu className="size-4 text-stamp" aria-hidden="true" />
                      2. Bảng giá linh kiện PC (12/2026)
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      Tra cứu 44 mã CPU, VGA, Main, RAM, SSD cũ/mới tại TP.HCM hoặc ghép thử cấu
                      hình để định giá dàn máy.
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveDrawer("pc-ref")}
                      className="min-h-8 rounded bg-ink px-2.5 text-xs font-medium text-sheet hover:bg-ink/90"
                    >
                      Tra cứu giá lẻ
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveDrawer("pc-builder")}
                      className="min-h-8 rounded border border-line bg-sheet px-2.5 text-xs font-medium text-ink hover:border-ink"
                    >
                      Ghép dàn PC
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenPcCatalogAsSheet}
                      className="min-h-8 rounded border border-line bg-sheet px-2.5 text-xs font-medium text-ink hover:border-ink"
                    >
                      Mở thành bảng
                    </button>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-md border border-line bg-paper/45 p-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Globe className="size-4 text-stamp" aria-hidden="true" />
                      3. Quét Web / RSS / JSON bất kỳ
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      Tự khám phá bảng HTML, thẻ sản phẩm lặp lại, Schema.org JSON-LD, Next.js state
                      hoặc RSS feed.
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {WEB_PRESETS.slice(0, 2).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setInspection(null);
                          patch({
                            source: "page",
                            pageUrl: preset.url,
                            targetId: preset.targetId,
                            rowSelector: preset.rowSelector,
                            crawlMode: "single",
                            useCustomSchema: false,
                          });
                        }}
                        className="min-h-8 rounded border border-line bg-sheet px-2.5 text-xs font-medium text-ink hover:border-stamp hover:text-stamp"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            sheet && (
              <div className="flex flex-col gap-3.5">
                {/* 1. Unified Summary, KPI & Export Header Card */}
                <div className="overflow-hidden rounded-lg border border-line bg-sheet shadow-(--shadow-card)">
                  <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-2xl leading-tight text-ink sm:text-3xl">
                        {sheet.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted">
                        {sheet.total != null
                          ? `Khoảng ${sheet.total.toLocaleString("vi-VN")} tin khớp trên sàn · Đang giữ ${sheet.rows.length} dòng`
                          : `Đang có ${sheet.rows.length} dòng dữ liệu`}
                        {view.length !== sheet.rows.length ? ` · Lọc còn ${view.length} dòng` : ""}
                        {picked.length > 0 ? ` · Đã đánh dấu ${picked.length} dòng để xuất` : ""}
                      </p>
                      {sheet.note && (
                        <p className="mt-1 text-xs text-pretty text-brass">{sheet.note}</p>
                      )}
                    </div>

                    {/* Export & Snapshot Action Cluster */}
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={exportRows.length === 0 || visible.length === 0}
                        onClick={() => exportAs("xlsx")}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-stamp px-3 text-xs font-semibold text-sheet shadow-xs hover:bg-stamp/90 disabled:opacity-50"
                      >
                        <FileSpreadsheet className="size-3.5" aria-hidden="true" />
                        Xuất Excel
                      </button>
                      <ExportButton
                        onClick={() => exportAs("csv")}
                        disabled={exportRows.length === 0 || visible.length === 0}
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        CSV
                      </ExportButton>
                      <ExportButton
                        onClick={() => exportAs("json")}
                        disabled={exportRows.length === 0 || visible.length === 0}
                      >
                        JSON
                      </ExportButton>
                      <ExportButton
                        onClick={() => exportAs("markdown")}
                        disabled={exportRows.length === 0 || visible.length === 0}
                      >
                        <FileText className="size-3.5" aria-hidden="true" />
                        MD
                      </ExportButton>
                      <ExportButton
                        onClick={() => exportAs("copy")}
                        disabled={exportRows.length === 0 || visible.length === 0}
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        Chép
                      </ExportButton>
                      <button
                        type="button"
                        disabled={sheet.rows.length === 0}
                        onClick={handleSaveSnapshot}
                        title="Lưu bản chụp mẻ này để đối chiếu biến động giá về sau"
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-ink bg-paper px-2.5 text-xs font-medium text-ink hover:bg-ink hover:text-sheet disabled:opacity-50"
                      >
                        <Camera className="size-3.5" aria-hidden="true" />
                        Chụp mẻ
                      </button>
                    </div>
                  </div>

                  {/* KPI Strip + Analytics Toggle */}
                  {prices.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-paper/45 px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-5 sm:gap-8">
                        <Stat label="Có giá" value={`${prices.length} mục`} />
                        <Stat label="Thấp nhất" value={formatTrieu(Math.min(...prices))} />
                        <Stat
                          label="Trung vị"
                          value={mid != null ? formatTrieu(mid) : "—"}
                          highlight
                        />
                        <Stat label="Cao nhất" value={formatTrieu(Math.max(...prices))} />
                        {pcEstimatesByRowId.size > 0 && (
                          <Stat label="Khớp giá LK PC" value={`${pcEstimatesByRowId.size} dòng`} />
                        )}
                      </div>

                      <button
                        type="button"
                        aria-expanded={showChart}
                        onClick={() => setShowChart((v) => !v)}
                        className={
                          showChart
                            ? "inline-flex min-h-8 items-center gap-1.5 rounded-md bg-ink px-2.5 text-xs font-medium text-sheet"
                            : "inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line bg-sheet px-2.5 text-xs font-medium text-ink hover:border-ink"
                        }
                      >
                        <BarChart3 className="size-3.5 text-stamp" aria-hidden="true" />
                        {showChart ? "Ẩn biểu đồ" : "Biểu đồ phổ giá"}
                      </button>
                    </div>
                  )}

                  {showChart && (
                    <Suspense fallback={null}>
                      <MarketAnalyticsPanel
                        rows={view}
                        cleanMedian={dealSummary.cleanMedian}
                        p25={dealSummary.p25}
                        p75={dealSummary.p75}
                      />
                    </Suspense>
                  )}
                </div>

                {/* Snapshot Diff Banner when comparing */}
                {activeDiff && (
                  <DiffBanner
                    diffResult={activeDiff}
                    diffFilter={diffFilter}
                    onChangeDiffFilter={setDiffFilter}
                    onClearCompare={() => {
                      setCompareSnapshotId("");
                      setDiffFilter("all");
                    }}
                  />
                )}

                {/* 2. Unified Table Command Bar (Search + Sort + Smart Filters + Column Chooser) */}
                <div className="rounded-lg border border-line bg-sheet p-3 shadow-(--shadow-card)">
                  <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Search + Sort */}
                    <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                      <label className="relative min-w-0 flex-1">
                        <span className="sr-only">Lọc nhanh trong bảng</span>
                        <Search
                          className="pointer-events-none absolute top-3 left-3 size-4 text-muted"
                          aria-hidden="true"
                        />
                        <input
                          className={`${control} pl-9`}
                          value={filter}
                          placeholder="Tìm nhanh trong bảng: RTX 3060, Thủ Đức, i5…"
                          onChange={(event) => setFilter(event.target.value)}
                        />
                      </label>

                      <label className="sm:w-44">
                        <span className="sr-only">Thứ tự sắp xếp</span>
                        <select
                          className={control}
                          value={sort}
                          onChange={(event) => setSort(event.target.value as typeof sort)}
                        >
                          <option value="new">Thứ tự mới gặt</option>
                          <option value="deal-best">Độ hời (Giá tốt)</option>
                          <option value="price-asc">Giá thấp → cao</option>
                          <option value="price-desc">Giá cao → thấp</option>
                        </select>
                      </label>
                    </div>

                    {/* Snapshot compare + Column visibility button */}
                    <div className="flex flex-wrap items-center gap-2">
                      {snapshots.length > 0 && (
                        <label className="inline-flex items-center gap-1.5 text-xs text-muted">
                          <GitCompareArrows
                            className="size-3.5 shrink-0 text-stamp"
                            aria-hidden="true"
                          />
                          <select
                            aria-label="Đối chiếu với bản chụp cũ"
                            value={compareSnapshotId}
                            onChange={(e) => {
                              setCompareSnapshotId(e.target.value);
                              setDiffFilter("all");
                            }}
                            className="min-h-10 max-w-44 rounded-md border border-line bg-paper px-2.5 text-xs text-ink"
                          >
                            <option value="">So với bản chụp…</option>
                            {snapshots.map((snap) => (
                              <option key={snap.id} value={snap.id}>
                                {snap.title} ({snap.rows.length})
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <button
                        type="button"
                        aria-expanded={showColumnPicker}
                        onClick={() => setShowColumnPicker((v) => !v)}
                        className={
                          showColumnPicker
                            ? "inline-flex min-h-10 items-center gap-1.5 rounded-md border border-ink bg-ink px-3 text-xs font-semibold text-sheet"
                            : "inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line bg-paper px-3 text-xs font-semibold text-ink hover:border-ink"
                        }
                      >
                        <Columns3 className="size-3.5" aria-hidden="true" />
                        Cột ({visible.length}/{sheet.columns.length})
                      </button>
                    </div>
                  </div>

                  {/* Smart Filter Row */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-muted">
                        <Filter className="size-3.5" aria-hidden="true" />
                        Lọc nhanh:
                      </span>
                      <FilterChip
                        active={hideDupAndBait}
                        onClick={() => setHideDupAndBait((v) => !v)}
                      >
                        Ẩn tin trùng &amp; giá ảo (
                        {dealSummary.duplicateCount + dealSummary.baitCount})
                      </FilterChip>

                      {dealSummary.greatCount > 0 && (
                        <FilterChip
                          active={onlyGreatDeals}
                          onClick={() => setOnlyGreatDeals((v) => !v)}
                        >
                          Chỉ món giá hời ({dealSummary.greatCount})
                        </FilterChip>
                      )}

                      {sheet.source === "chotot" && (
                        <FilterChip
                          active={onlyPersonalSeller}
                          onClick={() => setOnlyPersonalSeller((v) => !v)}
                        >
                          Người bán cá nhân
                        </FilterChip>
                      )}
                    </div>

                    {sheet.source === "page" && (
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Chọn ngành để tách thông số"
                          value={enrichDomain}
                          onChange={(e) => setEnrichDomain(e.target.value as EnrichDomain)}
                          className="min-h-8 rounded-md border border-line bg-paper px-2 text-xs text-ink"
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
                          className="inline-flex min-h-8 items-center gap-1 rounded-md border border-ink bg-sheet px-2.5 text-xs font-semibold text-ink hover:bg-ink hover:text-sheet"
                        >
                          <Sparkles className="size-3.5 text-stamp" aria-hidden="true" />
                          Tách thông số
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Structured Column Chooser Grid (replaces the 32-pill horizontal scroll bar!) */}
                  {showColumnPicker && (
                    <div className="mt-3 rounded-md border border-line bg-paper/65 p-3">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          Chọn cột hiển thị trên bảng &amp; đưa vào file xuất
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {sheet.source === "chotot" && (
                            <button
                              type="button"
                              onClick={() =>
                                setHidden(
                                  defaultHiddenKeysForDomain(
                                    detectDomainFromCategoryOrText(form.category, form.q),
                                  ),
                                )
                              }
                              className="min-h-7 rounded border border-line bg-sheet px-2 font-medium text-ink hover:border-ink"
                            >
                              Mặc định theo ngành
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setHidden([])}
                            className="min-h-7 rounded border border-line bg-sheet px-2 font-medium text-ink hover:border-ink"
                          >
                            Bật tất cả
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const essential = new Set([
                                "title",
                                "name",
                                "price",
                                "usedRangeText",
                                "url",
                              ]);
                              const keepAny = sheet.columns.some((c) => essential.has(c.key));
                              setHidden(
                                keepAny
                                  ? sheet.columns
                                      .filter((c) => !essential.has(c.key))
                                      .map((c) => c.key)
                                  : sheet.columns.slice(3).map((c) => c.key),
                              );
                            }}
                            className="min-h-7 rounded border border-line bg-sheet px-2 font-medium text-ink hover:border-ink"
                          >
                            Tối giản
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {sheet.columns.map((column) => {
                          const on = !hidden.includes(column.key);
                          return (
                            <label
                              key={column.key}
                              className={
                                on
                                  ? "flex min-h-8 cursor-pointer items-center gap-2 rounded border border-stamp/50 bg-sheet px-2.5 py-1 text-xs font-medium text-ink"
                                  : "flex min-h-8 cursor-pointer items-center gap-2 rounded border border-line bg-paper/50 px-2.5 py-1 text-xs text-muted hover:text-ink"
                              }
                            >
                              <input
                                type="checkbox"
                                className="size-3.5 shrink-0"
                                checked={on}
                                onChange={() =>
                                  setHidden((current) =>
                                    current.includes(column.key)
                                      ? current.filter((key) => key !== column.key)
                                      : [...current, column.key],
                                  )
                                }
                              />
                              <span className="truncate">{column.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Main Data Table */}
                <div className="overflow-hidden rounded-lg border border-line bg-sheet shadow-(--shadow-card)">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <caption className="sr-only">Bảng dữ liệu đã gặt</caption>
                      <thead className="border-b border-line bg-paper text-xs text-muted">
                        <tr>
                          <th className="w-16 px-3 py-2.5">
                            <input
                              type="checkbox"
                              className="size-4"
                              checked={allPicked}
                              aria-label="Chọn mọi dòng đang hiện"
                              onChange={() => setPicked(allPicked ? [] : view.map((row) => row.id))}
                            />
                          </th>
                          {visible.map((column) => (
                            <th
                              key={column.key}
                              className="px-3 py-2.5 font-semibold whitespace-nowrap"
                            >
                              {column.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {view.map((row) => {
                          const isRowPicked = picked.includes(row.id);
                          const isWatched = watchlistIds.has(row.id);
                          return (
                            <tr
                              key={row.id}
                              className={
                                isRowPicked
                                  ? "bg-stamp/[0.04] align-top transition-colors"
                                  : "align-top transition-colors hover:bg-paper/45"
                              }
                            >
                              <td className="px-3 py-3">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    className="size-4"
                                    checked={isRowPicked}
                                    aria-label="Chọn dòng"
                                    onChange={() =>
                                      setPicked((current) =>
                                        current.includes(row.id)
                                          ? current.filter((id) => id !== row.id)
                                          : [...current, row.id],
                                      )
                                    }
                                  />
                                  <button
                                    type="button"
                                    aria-label={isWatched ? "Bỏ ghim dòng" : "Ghim dòng vào sổ"}
                                    aria-pressed={isWatched}
                                    onClick={() => handleToggleWatch(row)}
                                    className={
                                      isWatched ? "text-stamp" : "text-muted hover:text-ink"
                                    }
                                  >
                                    <Bookmark
                                      className="size-4"
                                      fill={isWatched ? "currentColor" : "none"}
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              </td>
                              {visible.map((column) => (
                                <td
                                  key={column.key}
                                  className={
                                    column.key === "title" || column.key === "name"
                                      ? "min-w-56 max-w-md px-3 py-3 text-ink"
                                      : "max-w-xs px-3 py-3 text-ink"
                                  }
                                >
                                  <CellView
                                    column={column}
                                    row={row}
                                    intel={dealSummary.byRowId.get(row.id)}
                                    diff={activeDiff?.byRowId.get(row.id)}
                                    pcRef={pcEstimatesByRowId.get(row.id)}
                                  />
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                        {view.length === 0 && (
                          <tr>
                            <td
                              colSpan={Math.max(visible.length + 1, 1)}
                              className="px-4 py-12 text-center text-sm text-muted"
                            >
                              {pending
                                ? "Đang tải dữ liệu về bảng…"
                                : "Không có dòng nào khớp bộ lọc hiện tại."}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )
          )}
        </section>
      </main>
    </div>
  );
}

function HeaderToolButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-ink bg-ink px-2.5 text-xs font-semibold text-sheet sm:px-3"
          : "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-paper/65 px-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink sm:px-3"
      }
    >
      {children}
    </button>
  );
}

function SourceButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[5px] bg-sheet px-2 text-xs font-semibold text-ink shadow-xs"
          : "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[5px] px-2 text-xs font-medium text-muted hover:text-ink"
      }
    >
      {children}
    </button>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "min-h-8 rounded-md border border-stamp bg-stamp px-2.5 text-xs font-medium text-sheet"
          : "min-h-8 rounded-md border border-line bg-paper/75 px-2.5 text-xs text-ink hover:border-ink"
      }
    >
      {children}
    </button>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-medium text-muted uppercase">{label}</div>
      <div
        className={
          highlight
            ? "truncate font-display text-xl font-semibold text-stamp tabular-nums"
            : "truncate font-display text-xl text-brass tabular-nums"
        }
      >
        {value}
      </div>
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
      className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-paper/65 px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function CellView({
  column,
  row,
  intel,
  diff,
  pcRef,
}: {
  column: Column;
  row: HarvestRow;
  intel?: RowIntelligence;
  diff?: RowDiffInfo;
  pcRef?: RowPcReferenceEstimate;
}) {
  const value = row.cells[column.key];
  if (value == null || value === "") return <span className="text-muted/60">—</span>;

  if (column.kind === "image" && typeof value === "string") {
    return (
      <img
        src={value}
        alt=""
        className="size-12 rounded-md border border-line object-cover"
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    );
  }

  if (column.kind === "url" && typeof value === "string") {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-paper/50 px-2 text-xs font-medium text-stamp hover:border-stamp"
      >
        <Link2 className="size-3.5" aria-hidden="true" />
        Mở
      </a>
    );
  }

  if (column.kind === "number" && typeof value === "number") {
    if (column.key === "price") {
      return (
        <div className="flex flex-col items-start gap-1">
          <span className="whitespace-nowrap font-semibold text-ink tabular-nums">
            {formatVnd(value)}
          </span>

          {diff && diff.status === "price-down" && diff.priceDelta != null && (
            <span className="rounded bg-forest/12 px-1.5 py-0.5 text-[11px] font-semibold text-forest tabular-nums">
              Giảm {formatVnd(Math.abs(diff.priceDelta))}
            </span>
          )}
          {diff && diff.status === "price-up" && diff.priceDelta != null && (
            <span className="rounded border border-line bg-paper px-1.5 py-0.5 text-[11px] text-muted tabular-nums">
              Tăng {formatVnd(diff.priceDelta)}
            </span>
          )}

          {intel && intel.dealKind !== "unpriced" && intel.dealKind !== "fair" && (
            <span
              className={
                intel.dealKind === "great"
                  ? "rounded bg-forest/12 px-1.5 py-0.5 text-[11px] font-semibold text-forest"
                  : intel.dealKind === "bait"
                    ? "rounded border border-stamp/40 px-1.5 py-0.5 text-[11px] text-muted line-through"
                    : "rounded bg-paper px-1.5 py-0.5 text-[11px] text-brass"
              }
            >
              {intel.dealLabel}
            </span>
          )}

          {pcRef && (
            <span
              title={pcRef.tooltip}
              className={
                pcRef.priceStatus === "below-ref"
                  ? "cursor-help rounded border border-forest/35 bg-forest/10 px-1.5 py-0.5 text-[11px] font-semibold text-forest underline decoration-dotted underline-offset-2 tabular-nums"
                  : pcRef.priceStatus === "above-ref"
                    ? "cursor-help rounded border border-line bg-paper px-1.5 py-0.5 text-[11px] text-brass underline decoration-dotted underline-offset-2 tabular-nums"
                    : "cursor-help rounded border border-line bg-paper/75 px-1.5 py-0.5 text-[11px] text-muted underline decoration-dotted underline-offset-2 tabular-nums"
              }
            >
              {pcRef.badgeLabel}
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
            className="line-clamp-2 font-medium text-ink hover:text-stamp hover:underline"
          >
            {String(value)}
          </a>
        ) : (
          <span className="line-clamp-2 font-medium text-ink">{String(value)}</span>
        )}
        <div className="flex flex-wrap gap-1">
          {diff?.status === "new" && (
            <span className="rounded bg-ink px-1.5 py-0.5 text-[11px] font-medium text-sheet">
              Mới lên
            </span>
          )}
          {intel?.isDuplicate && (
            <span className="rounded border border-line bg-paper px-1.5 py-0.5 text-[11px] text-muted">
              Tin trùng
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <span
      className={
        column.key === "body" || column.key === "text"
          ? "line-clamp-3 text-xs text-muted"
          : "line-clamp-2 text-xs sm:text-sm"
      }
    >
      {String(value)}
    </span>
  );
}
