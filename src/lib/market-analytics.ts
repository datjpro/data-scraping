import type { HarvestRow } from "./columns.ts";
import { quantile } from "./deal-analyzer.ts";

export type HistogramBin = {
  label: string;
  from: number;
  to: number;
  count: number;
};

export type GroupBreakdown = {
  groupKey: string;
  label: string;
  count: number;
  medianPrice: number | null;
};

export type MarketBreakdownSummary = {
  groupDimensionLabel: string;
  groups: GroupBreakdown[];
  histogram: HistogramBin[];
  personalCount: number;
  shopCount: number;
};

function compactNumber(val: number): string {
  if (val >= 1_000_000_000) {
    return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(val / 1_000_000_000)} tỷ`;
  }
  if (val >= 1_000_000) {
    return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(val / 1_000_000)} tr`;
  }
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(val);
}

export function buildPriceHistogram(rows: HarvestRow[], binCount = 6): HistogramBin[] {
  const prices = rows
    .map((r) => (typeof r.cells.price === "number" && r.cells.price > 0 ? r.cells.price : null))
    .filter((p): p is number => p !== null)
    .sort((a, b) => a - b);

  if (prices.length < 4) return [];
  const rawMedian = quantile(prices, 0.5) ?? prices[0];
  const clean = prices.filter((p) => p >= rawMedian * 0.2);
  const working = clean.length >= 4 ? clean : prices;

  const min = working[0];
  const max = working[working.length - 1];
  if (min === max) {
    return [{ label: compactNumber(min), from: min, to: max, count: working.length }];
  }

  const steps = Math.min(binCount, Math.max(3, Math.ceil(Math.sqrt(working.length))));
  const span = (max - min) / steps;
  const bins: HistogramBin[] = Array.from({ length: steps }, (_, idx) => {
    const from = min + span * idx;
    const to = idx === steps - 1 ? max : min + span * (idx + 1);
    return {
      label: `${compactNumber(from)}–${compactNumber(to)}`,
      from,
      to,
      count: 0,
    };
  });

  for (const p of working) {
    let idx = Math.floor((p - min) / span);
    if (idx >= steps) idx = steps - 1;
    if (idx < 0) idx = 0;
    bins[idx].count += 1;
  }
  return bins;
}

function pickGroupingField(rows: HarvestRow[]): { field: string; label: string } | null {
  const candidates: { field: string; label: string }[] = [
    { field: "district", label: "Khu vực" },
    { field: "city", label: "Tỉnh / Thành" },
    { field: "category", label: "Danh mục" },
    { field: "domain", label: "Tên miền" },
    { field: "author", label: "Tác giả / Nguồn" },
    { field: "scope", label: "Phạm vi" },
    { field: "vga", label: "VGA" },
    { field: "mobileCapacity", label: "Bộ nhớ" },
  ];

  for (const cand of candidates) {
    const distinct = new Set<string>();
    let filled = 0;
    for (const row of rows) {
      const val = row.cells[cand.field];
      if (typeof val === "string" && val.trim()) {
        filled += 1;
        distinct.add(val.trim());
      }
    }
    if (filled >= 2 && distinct.size >= 2) return cand;
  }
  return null;
}

export function buildMarketBreakdown(rows: HarvestRow[]): MarketBreakdownSummary {
  const histogram = buildPriceHistogram(rows);
  let personalCount = 0;
  let shopCount = 0;

  for (const row of rows) {
    if (row.cells.sellerType === "Cá nhân") personalCount += 1;
    else if (row.cells.sellerType === "Cửa hàng") shopCount += 1;
  }

  const chosen = pickGroupingField(rows);
  if (!chosen) {
    return {
      groupDimensionLabel: "Nhóm dữ liệu",
      groups: [],
      histogram,
      personalCount,
      shopCount,
    };
  }

  const bucketMap = new Map<string, { count: number; prices: number[] }>();
  for (const row of rows) {
    const raw = row.cells[chosen.field];
    const key = typeof raw === "string" && raw.trim() ? raw.trim() : "Khác";
    const entry = bucketMap.get(key) ?? { count: 0, prices: [] };
    entry.count += 1;
    if (typeof row.cells.price === "number" && row.cells.price > 0) {
      entry.prices.push(row.cells.price);
    }
    bucketMap.set(key, entry);
  }

  const groups: GroupBreakdown[] = [...bucketMap.entries()]
    .map(([label, data]) => {
      const sorted = [...data.prices].sort((a, b) => a - b);
      return {
        groupKey: label,
        label,
        count: data.count,
        medianPrice: quantile(sorted, 0.5),
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    groupDimensionLabel: chosen.label,
    groups,
    histogram,
    personalCount,
    shopCount,
  };
}
