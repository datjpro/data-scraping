import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Calculator,
  Check,
  Cpu,
  FileSpreadsheet,
  Flame,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Upload,
  X,
} from "lucide-react";
import {
  PC_GROUP_LABELS,
  PC_GROUP_ORDER,
  flattenPcPriceCatalog,
  formatPriceRange,
  parsePcPriceCatalog,
  prettifyCatalogNote,
  type PcComponentGroupKey,
  type PcHardwareTier,
  type PcPriceCatalog,
  type PcReferenceItem,
  type PriceRange,
} from "@/lib/pc-price-reference";

type PanelTab = "lookup" | "builder";
type QuickPresetKind = "i5-3060" | "r5-6600" | "7800x3d-4070s" | "9800x3d-5080";

export function PcPriceReferencePanel({
  catalog,
  isCustomCatalog,
  initialTab = "lookup",
  onClose,
  onUploadCatalog,
  onResetCatalog,
  onOpenAsSheet,
  onApplyChototPartSearch,
  onApplyChototBuildSearch,
}: {
  catalog: PcPriceCatalog;
  isCustomCatalog: boolean;
  initialTab?: PanelTab;
  onClose?: () => void;
  onUploadCatalog: (next: PcPriceCatalog) => void;
  onResetCatalog: () => void;
  onOpenAsSheet: () => void;
  onApplyChototPartSearch: (item: PcReferenceItem) => void;
  onApplyChototBuildSearch: (usedRange: PriceRange, keywordHint: string) => void;
}) {
  const [tab, setTab] = useState<PanelTab>(initialTab);
  const [groupFilter, setGroupFilter] = useState<PcComponentGroupKey | "all">("all");
  const [tierFilter, setTierFilter] = useState<PcHardwareTier | "all">("all");
  const [query, setQuery] = useState("");
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo(() => flattenPcPriceCatalog(catalog), [catalog]);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const gk of PC_GROUP_ORDER) counts[gk] = 0;
    for (const item of items) counts[item.group] = (counts[item.group] ?? 0) + 1;
    return counts;
  }, [items]);

  const highEndCount = useMemo(
    () => items.filter((item) => item.tier === "high-end").length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (groupFilter !== "all" && item.group !== groupFilter) return false;
      if (tierFilter !== "all" && item.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q)
      );
    });
  }, [items, groupFilter, tierFilter, query]);

  const pickedItems = useMemo(
    () => items.filter((item) => pickedIds.includes(item.id)),
    [items, pickedIds],
  );

  const buildTotals = useMemo(() => {
    let usedLow = 0;
    let usedHigh = 0;
    let newLow = 0;
    let newHigh = 0;
    let discontinuedNewCount = 0;

    for (const item of pickedItems) {
      usedLow += item.usedRange[0];
      usedHigh += item.usedRange[1];
      if (item.newRange) {
        newLow += item.newRange[0];
        newHigh += item.newRange[1];
      } else {
        discontinuedNewCount += 1;
      }
    }

    return {
      usedRange: pickedItems.length > 0 ? ([usedLow, usedHigh] as PriceRange) : null,
      newRange: pickedItems.length > 0 && newHigh > 0 ? ([newLow, newHigh] as PriceRange) : null,
      discontinuedNewCount,
    };
  }, [pickedItems]);

  function togglePickItem(item: PcReferenceItem) {
    setPickedIds((prev) => {
      if (prev.includes(item.id)) {
        return prev.filter((id) => id !== item.id);
      }
      if (item.group === "storage" || item.group === "cooling_and_case") {
        return [...prev, item.id];
      }
      const sameGroupIds = new Set(items.filter((i) => i.group === item.group).map((i) => i.id));
      return [...prev.filter((id) => !sameGroupIds.has(id)), item.id];
    });
  }

  function applyQuickBuildPreset(kind: QuickPresetKind) {
    const findId = (group: PcComponentGroupKey, pattern: RegExp) =>
      items.find((i) => i.group === group && pattern.test(i.name))?.id;

    let next: Array<string | undefined>;
    switch (kind) {
      case "i5-3060":
        next = [
          findId("cpu", /12400F/i),
          findId("mainboard", /B760M.*Ph/i),
          findId("ram_ddr4", /16GB.*1x16GB/i),
          findId("gpu", /RTX 3060 12GB/i),
          findId("storage", /500GB.*Gen 3/i),
          findId("psu", /600W/i),
          findId("cooling_and_case", /CR1000/i),
          findId("cooling_and_case", /case gaming/i),
        ];
        break;
      case "r5-6600":
        next = [
          findId("cpu", /5600X/i),
          findId("mainboard", /B550M/i),
          findId("ram_ddr4", /16GB.*1x16GB/i),
          findId("gpu", /RX 6600 8GB/i),
          findId("storage", /500GB.*Gen 3/i),
          findId("psu", /600W/i),
          findId("cooling_and_case", /CR1000/i),
          findId("cooling_and_case", /case gaming/i),
        ];
        break;
      case "7800x3d-4070s":
        next = [
          findId("cpu", /7800X3D/i),
          findId("mainboard", /B650M/i),
          findId("gpu", /RTX 4070 Super 12GB/i),
          findId("storage", /1TB Gen 4 Cao cấp DRAM/i),
          findId("psu", /850W/i),
          findId("cooling_and_case", /tháp đôi/i),
          findId("cooling_and_case", /case gaming/i),
        ];
        break;
      case "9800x3d-5080":
        next = [
          findId("cpu", /9800X3D/i),
          findId("mainboard", /X670E.*X870/i),
          findId("gpu", /RTX 5080 16GB/i),
          findId("storage", /2TB.*990 Pro/i),
          findId("psu", /1000W/i),
          findId("cooling_and_case", /AIO 360mm/i),
          findId("cooling_and_case", /case gaming/i),
        ];
        break;
    }

    setPickedIds(next.filter((id): id is string => Boolean(id)));
    setTab("builder");
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadErr(null);
    try {
      const text = await file.text();
      const parsed = parsePcPriceCatalog(text);
      onUploadCatalog(parsed);
      setPickedIds([]);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "Không đọc được file JSON.");
    }
  }

  const buildHintKeyword = useMemo(() => {
    const cpu = pickedItems.find((i) => i.group === "cpu");
    const gpu = pickedItems.find((i) => i.group === "gpu");
    return [cpu?.searchKeyword, gpu?.searchKeyword].filter(Boolean).join(" ");
  }, [pickedItems]);

  return (
    <div className="rounded-lg border border-line bg-sheet shadow-(--shadow-card)">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-stamp/12 text-stamp">
            <Cpu className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-xl leading-tight text-ink">
              Sổ giá linh kiện PC tham khảo ({items.length} mã)
            </h3>
            <p className="text-xs text-muted">
              {catalog.metadata.market} · Cập nhật {catalog.metadata.updated_date}
              {isCustomCatalog ? " · Bản JSON tùy chỉnh" : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={onOpenAsSheet}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line bg-paper px-2.5 text-xs font-medium text-ink hover:border-ink"
          >
            <Table2 className="size-3.5 text-stamp" aria-hidden="true" />
            Đưa ra bảng chính (Xuất Excel)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line bg-sheet px-2.5 text-xs font-medium text-ink hover:border-ink"
          >
            <Upload className="size-3.5" aria-hidden="true" />
            Nạp JSON
          </button>
          {isCustomCatalog && (
            <button
              type="button"
              onClick={onResetCatalog}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line bg-sheet px-2.5 text-xs text-muted hover:text-stamp"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Gốc
            </button>
          )}
          {onClose && (
            <button
              type="button"
              aria-label="Đóng sổ giá linh kiện"
              onClick={onClose}
              className="inline-flex size-8 items-center justify-center rounded-md border border-line text-muted hover:border-ink hover:text-ink"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4">
        {(catalog.metadata.note || (catalog.metadata.sources?.length ?? 0) > 0) && (
          <div className="mb-3 space-y-1.5 rounded-md border border-line bg-paper/60 px-3 py-2 text-xs text-muted">
            {catalog.metadata.note && (
              <p className="text-pretty">{prettifyCatalogNote(catalog.metadata.note)}</p>
            )}
            {catalog.metadata.sources && catalog.metadata.sources.length > 0 && (
              <div className="flex flex-wrap items-start gap-x-2 gap-y-1 border-t border-line/70 pt-1.5 text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <BookOpen className="size-3 text-stamp" aria-hidden="true" />
                  Nguồn đối chiếu giá:
                </span>
                <span>{catalog.metadata.sources.join(" · ")}</span>
              </div>
            )}
          </div>
        )}

        {uploadErr && (
          <p
            className="mb-3 rounded-md border border-stamp bg-paper px-3 py-2 text-xs text-stamp"
            role="alert"
          >
            {uploadErr}
          </p>
        )}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-line bg-paper p-0.5 text-xs">
            <button
              type="button"
              aria-pressed={tab === "lookup"}
              onClick={() => setTab("lookup")}
              className={
                tab === "lookup"
                  ? "min-h-8 rounded-[5px] bg-sheet px-3 font-semibold text-ink shadow-xs"
                  : "min-h-8 rounded-[5px] px-3 text-muted hover:text-ink"
              }
            >
              Tra cứu giá lẻ ({filteredItems.length}/{items.length})
            </button>
            <button
              type="button"
              aria-pressed={tab === "builder"}
              onClick={() => setTab("builder")}
              className={
                tab === "builder"
                  ? "inline-flex min-h-8 items-center gap-1.5 rounded-[5px] bg-sheet px-3 font-semibold text-ink shadow-xs"
                  : "inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 text-muted hover:text-ink"
              }
            >
              <Calculator className="size-3.5 text-stamp" aria-hidden="true" />
              Ghép dàn tính giá ({pickedItems.length})
              {buildTotals.usedRange && (
                <span className="text-brass tabular-nums">
                  · {formatPriceRange(buildTotals.usedRange)}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted">Cấu hình mẫu:</span>
            <button
              type="button"
              onClick={() => applyQuickBuildPreset("i5-3060")}
              className="min-h-8 rounded-md border border-line bg-paper px-2.5 font-medium text-ink hover:border-ink"
            >
              i5-12400F + RTX 3060
            </button>
            <button
              type="button"
              onClick={() => applyQuickBuildPreset("r5-6600")}
              className="min-h-8 rounded-md border border-line bg-paper px-2.5 font-medium text-ink hover:border-ink"
            >
              R5 5600X + RX 6600
            </button>
            <button
              type="button"
              onClick={() => applyQuickBuildPreset("7800x3d-4070s")}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-stamp/40 bg-stamp/8 px-2.5 font-medium text-ink hover:border-stamp"
            >
              <Flame className="size-3 text-stamp" aria-hidden="true" />
              7800X3D + 4070 Super
            </button>
            <button
              type="button"
              onClick={() => applyQuickBuildPreset("9800x3d-5080")}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-stamp/40 bg-stamp/8 px-2.5 font-medium text-ink hover:border-stamp"
            >
              <Flame className="size-3 text-stamp" aria-hidden="true" />
              9800X3D + RTX 5080
            </button>
          </div>
        </div>

        {tab === "lookup" ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-pressed={groupFilter === "all"}
                  onClick={() => setGroupFilter("all")}
                  className={
                    groupFilter === "all"
                      ? "min-h-8 rounded-md bg-ink px-2.5 text-xs font-medium text-sheet"
                      : "min-h-8 rounded-md border border-line bg-paper px-2.5 text-xs text-ink hover:border-ink"
                  }
                >
                  Tất cả ({groupCounts.all})
                </button>
                {PC_GROUP_ORDER.map((gk) => (
                  <button
                    key={gk}
                    type="button"
                    aria-pressed={groupFilter === gk}
                    onClick={() => setGroupFilter(gk)}
                    className={
                      groupFilter === gk
                        ? "min-h-8 rounded-md bg-ink px-2.5 text-xs font-medium text-sheet"
                        : "min-h-8 rounded-md border border-line bg-paper px-2.5 text-xs text-ink hover:border-ink"
                    }
                  >
                    {PC_GROUP_LABELS[gk]} ({groupCounts[gk] ?? 0})
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-md border border-line bg-paper p-0.5 text-xs">
                  <button
                    type="button"
                    aria-pressed={tierFilter === "all"}
                    onClick={() => setTierFilter("all")}
                    className={
                      tierFilter === "all"
                        ? "min-h-7 rounded-[5px] bg-sheet px-2.5 font-semibold text-ink shadow-xs"
                        : "min-h-7 rounded-[5px] px-2.5 text-muted hover:text-ink"
                    }
                  >
                    Mọi phân khúc
                  </button>
                  <button
                    type="button"
                    aria-pressed={tierFilter === "high-end"}
                    onClick={() => setTierFilter("high-end")}
                    className={
                      tierFilter === "high-end"
                        ? "inline-flex min-h-7 items-center gap-1 rounded-[5px] bg-stamp px-2.5 font-semibold text-sheet shadow-xs"
                        : "inline-flex min-h-7 items-center gap-1 rounded-[5px] px-2.5 text-muted hover:text-ink"
                    }
                  >
                    <Flame className="size-3" aria-hidden="true" />
                    Gaming Cao cấp ({highEndCount})
                  </button>
                  <button
                    type="button"
                    aria-pressed={tierFilter === "mainstream"}
                    onClick={() => setTierFilter("mainstream")}
                    className={
                      tierFilter === "mainstream"
                        ? "min-h-7 rounded-[5px] bg-sheet px-2.5 font-semibold text-ink shadow-xs"
                        : "min-h-7 rounded-[5px] px-2.5 text-muted hover:text-ink"
                    }
                  >
                    Phổ thông
                  </button>
                </div>

                <label className="relative min-w-56 flex-1 xl:w-64 xl:flex-none">
                  <span className="sr-only">Tìm mã linh kiện</span>
                  <Search
                    className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm: 9800X3D, 5080, 4070 Ti Super, 990 Pro…"
                    className="min-h-8 w-full rounded-md border border-line bg-paper pr-2.5 pl-8 text-xs text-ink outline-none focus-visible:border-stamp"
                  />
                </label>
              </div>
            </div>

            <div className="max-h-96 overflow-x-auto overflow-y-auto rounded-md border border-line">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-line bg-paper text-muted">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Nhóm</th>
                    <th className="px-3 py-2.5 font-semibold">Linh kiện &amp; thông số</th>
                    <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Giá cũ sang tay</th>
                    <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                      Giá mới tham khảo
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-sheet">
                  {filteredItems.map((item) => {
                    const isPicked = pickedIds.includes(item.id);
                    return (
                      <tr key={item.id} className="align-middle hover:bg-paper/45">
                        <td className="px-3 py-2.5 whitespace-nowrap text-muted">
                          {item.groupLabel}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                            <span>{item.name}</span>
                            {item.tier === "high-end" && (
                              <span className="inline-flex items-center gap-0.5 rounded border border-stamp/35 bg-stamp/10 px-1.5 py-0.5 text-[10px] font-medium text-stamp">
                                Cao cấp
                              </span>
                            )}
                          </div>
                          <div className="text-muted">{item.detail}</div>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-brass tabular-nums">
                          {formatPriceRange(item.usedRange)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-muted tabular-nums">
                          {item.newLabel ?? "Ngừng bán mới"}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => togglePickItem(item)}
                              className={
                                isPicked
                                  ? "inline-flex min-h-7 items-center gap-1 rounded bg-stamp px-2 font-medium text-sheet"
                                  : "inline-flex min-h-7 items-center gap-1 rounded border border-line bg-paper px-2 text-ink hover:border-ink"
                              }
                            >
                              {isPicked ? (
                                <>
                                  <Check className="size-3" aria-hidden="true" />
                                  Đã ghép
                                </>
                              ) : (
                                <>
                                  <Plus className="size-3" aria-hidden="true" />
                                  Ghép dàn
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyChototPartSearch(item)}
                              className="min-h-7 rounded border border-line bg-sheet px-2 font-medium text-ink hover:border-stamp hover:text-stamp"
                            >
                              Dò Chợ Tốt
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-muted">
                        Không có linh kiện nào khớp bộ lọc hiện tại
                        {query ? ` (“${query}”)` : ""}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {pickedItems.length === 0 ? (
              <div className="rounded-md border border-dashed border-line bg-paper/40 px-4 py-8 text-center text-xs text-muted">
                Chưa chọn linh kiện nào. Bấm <strong>+ Ghép dàn</strong> ở tab Tra cứu giá lẻ hoặc
                chọn một <strong>Cấu hình mẫu</strong> phía trên để ước tính tổng giá thùng máy.
              </div>
            ) : (
              <>
                <ul className="divide-y divide-line rounded-md border border-line bg-paper/30">
                  {pickedItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 rounded border border-line bg-sheet px-1.5 py-0.5 text-muted">
                          {item.groupLabel}
                        </span>
                        <span className="font-semibold text-ink">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-brass tabular-nums">
                          Cũ: {formatPriceRange(item.usedRange)}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePickItem(item)}
                          className="text-muted underline hover:text-stamp"
                        >
                          Bỏ
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                {buildTotals.usedRange && (
                  <div className="flex flex-col justify-between gap-3 rounded-md border border-stamp/40 bg-paper p-3.5 sm:flex-row sm:items-center">
                    <div className="space-y-0.5 text-xs">
                      <div className="text-muted">
                        Tổng ước tính cho {pickedItems.length} linh kiện đã chọn:
                      </div>
                      <div className="font-display text-2xl text-brass tabular-nums">
                        Giá cũ sang tay: {formatPriceRange(buildTotals.usedRange)}
                      </div>
                      {buildTotals.newRange && (
                        <div className="text-muted tabular-nums">
                          Tổng các món còn hàng mới: {formatPriceRange(buildTotals.newRange)}
                          {buildTotals.discontinuedNewCount > 0
                            ? ` (chưa tính ${buildTotals.discontinuedNewCount} mã đã ngừng bán mới)`
                            : ""}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPickedIds([])}
                        className="min-h-9 rounded-md border border-line bg-sheet px-3 text-xs text-muted hover:text-ink"
                      >
                        Xóa chọn
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onApplyChototBuildSearch(buildTotals.usedRange!, buildHintKeyword)
                        }
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-stamp px-3 text-xs font-semibold text-sheet hover:bg-stamp/90"
                      >
                        <FileSpreadsheet className="size-3.5" aria-hidden="true" />
                        Áp khung giá này sang Chợ Tốt
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
