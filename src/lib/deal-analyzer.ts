import type { HarvestRow } from "./columns.ts";

export type DealKind = "great" | "fair" | "high" | "bait" | "unpriced";

export type RowIntelligence = {
  dealKind: DealKind;
  dealLabel: string;
  deltaPct: number | null;
  isDuplicate: boolean;
};

export type MarketDealSummary = {
  cleanMedian: number | null;
  p25: number | null;
  p75: number | null;
  greatCount: number;
  baitCount: number;
  duplicateCount: number;
  byRowId: Map<string, RowIntelligence>;
};

export function quantile(sortedValues: number[], q: number): number | null {
  if (sortedValues.length === 0) return null;
  if (sortedValues.length === 1) return sortedValues[0];
  const pos = (sortedValues.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sortedValues[base + 1];
  return next !== undefined ? sortedValues[base] + rest * (next - sortedValues[base]) : sortedValues[base];
}

export function normalizeTitleFingerprint(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\b(can ban|thanh ly|gia re|chinh chu|gap|moi 99|zin|fullbox)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 10)
    .join(" ");
}

export function analyzeDealsAndDuplicates(rows: HarvestRow[]): MarketDealSummary {
  const rawPrices = rows
    .map((r) => (typeof r.cells.price === "number" && r.cells.price > 0 ? r.cells.price : null))
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);

  const rawMedian = quantile(rawPrices, 0.5);
  // Exclude obvious bait prices (< 25% of raw median) when computing clean market median
  const cleanPrices =
    rawMedian && rawPrices.length >= 4 ? rawPrices.filter((p) => p >= rawMedian * 0.25) : rawPrices;
  const cleanMedian = quantile(cleanPrices.length > 0 ? cleanPrices : rawPrices, 0.5);
  const p25 = quantile(cleanPrices, 0.25);
  const p75 = quantile(cleanPrices, 0.75);

  const seenFingerprints = new Set<string>();
  const byRowId = new Map<string, RowIntelligence>();
  let greatCount = 0;
  let baitCount = 0;
  let duplicateCount = 0;

  for (const row of rows) {
    const titleRaw = String(row.cells.title ?? row.cells.name ?? "");
    const price = typeof row.cells.price === "number" && row.cells.price > 0 ? row.cells.price : null;
    const fpBase = normalizeTitleFingerprint(titleRaw);
    const priceBucket = price != null ? String(Math.round(price / 100_000)) : "noprice";
    const seller = String(row.cells.seller ?? "").trim().toLowerCase();
    const fp = fpBase.length >= 6 ? `${fpBase}|${priceBucket}|${seller}` : "";

    let isDuplicate = false;
    if (fp) {
      if (seenFingerprints.has(fp)) {
        isDuplicate = true;
        duplicateCount += 1;
      } else {
        seenFingerprints.add(fp);
      }
    }

    if (price == null || cleanMedian == null || cleanPrices.length < 3) {
      byRowId.set(row.id, {
        dealKind: "unpriced",
        dealLabel: "—",
        deltaPct: null,
        isDuplicate,
      });
      continue;
    }

    const deltaPct = Math.round(((price - cleanMedian) / cleanMedian) * 100);
    let dealKind: DealKind = "fair";
    let dealLabel = "Sát giá";

    if (price < cleanMedian * 0.25) {
      dealKind = "bait";
      dealLabel = "Nghi giá ảo";
      baitCount += 1;
    } else if (deltaPct <= -12) {
      dealKind = "great";
      dealLabel = `Giá hời (${deltaPct}%)`;
      greatCount += 1;
    } else if (deltaPct >= 18) {
      dealKind = "high";
      dealLabel = `Cao (+${deltaPct}%)`;
    } else {
      dealKind = "fair";
      dealLabel = deltaPct === 0 ? "Đúng trung vị" : `Sát giá (${deltaPct > 0 ? `+${deltaPct}` : deltaPct}%)`;
    }

    byRowId.set(row.id, {
      dealKind,
      dealLabel,
      deltaPct,
      isDuplicate,
    });
  }

  return {
    cleanMedian,
    p25,
    p75,
    greatCount,
    baitCount,
    duplicateCount,
    byRowId,
  };
}
