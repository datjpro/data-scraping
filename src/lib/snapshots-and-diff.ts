import type { Column, HarvestRow } from "./columns.ts";
import type { SourceId } from "./catalog.ts";

export type SavedSnapshot = {
  id: string;
  title: string;
  source: SourceId;
  createdAt: string;
  columns: Column[];
  rows: HarvestRow[];
};

export type WatchlistItem = {
  id: string;
  sourceTitle: string;
  savedAt: string;
  title: string;
  price: number | null;
  url: string | null;
  note: string;
  cells: HarvestRow["cells"];
};

export type DiffStatus = "new" | "price-down" | "price-up" | "unchanged";

export type RowDiffInfo = {
  status: DiffStatus;
  previousPrice: number | null;
  priceDelta: number | null;
};

export type SnapshotDiffResult = {
  byRowId: Map<string, RowDiffInfo>;
  newCount: number;
  priceDownCount: number;
  priceUpCount: number;
  unchangedCount: number;
  removedRows: HarvestRow[];
};

function canonicalRowKey(row: HarvestRow): string {
  if (typeof row.cells.url === "string" && row.cells.url.trim()) {
    return row.cells.url.trim().replace(/\/+$/, "").toLowerCase();
  }
  if (row.id && !row.id.startsWith("row-") && !row.id.startsWith("sel-")) {
    return row.id.trim().toLowerCase();
  }
  const title = String(row.cells.title ?? row.cells.name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  return title ? `title:${title}` : row.id;
}

export function diffHarvestSnapshots(currentRows: HarvestRow[], baselineRows: HarvestRow[]): SnapshotDiffResult {
  const baselineByKey = new Map<string, HarvestRow>();
  for (const baseRow of baselineRows) {
    const key = canonicalRowKey(baseRow);
    if (!baselineByKey.has(key)) baselineByKey.set(key, baseRow);
  }

  const matchedKeys = new Set<string>();
  const byRowId = new Map<string, RowDiffInfo>();
  let newCount = 0;
  let priceDownCount = 0;
  let priceUpCount = 0;
  let unchangedCount = 0;

  for (const row of currentRows) {
    const key = canonicalRowKey(row);
    const prev = baselineByKey.get(key);
    if (!prev) {
      newCount += 1;
      byRowId.set(row.id, { status: "new", previousPrice: null, priceDelta: null });
      continue;
    }

    matchedKeys.add(key);
    const curPrice = typeof row.cells.price === "number" && row.cells.price > 0 ? row.cells.price : null;
    const prevPrice = typeof prev.cells.price === "number" && prev.cells.price > 0 ? prev.cells.price : null;

    if (curPrice != null && prevPrice != null && curPrice !== prevPrice) {
      const delta = curPrice - prevPrice;
      if (delta < 0) {
        priceDownCount += 1;
        byRowId.set(row.id, { status: "price-down", previousPrice: prevPrice, priceDelta: delta });
      } else {
        priceUpCount += 1;
        byRowId.set(row.id, { status: "price-up", previousPrice: prevPrice, priceDelta: delta });
      }
    } else {
      unchangedCount += 1;
      byRowId.set(row.id, { status: "unchanged", previousPrice: prevPrice, priceDelta: 0 });
    }
  }

  const removedRows: HarvestRow[] = [];
  for (const [key, baseRow] of baselineByKey.entries()) {
    if (!matchedKeys.has(key)) {
      removedRows.push(baseRow);
    }
  }

  return {
    byRowId,
    newCount,
    priceDownCount,
    priceUpCount,
    unchangedCount,
    removedRows,
  };
}

export function createSnapshotRecord(
  title: string,
  source: SourceId,
  columns: Column[],
  rows: HarvestRow[],
  maxRowsPerSnapshot = 250,
): SavedSnapshot {
  return {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    source,
    createdAt: new Date().toISOString(),
    columns,
    rows: rows.slice(0, maxRowsPerSnapshot),
  };
}

export function toggleWatchlistRow(
  list: WatchlistItem[],
  row: HarvestRow,
  sourceTitle: string,
): { next: WatchlistItem[]; added: boolean } {
  const existing = list.some((item) => item.id === row.id);
  if (existing) {
    return { next: list.filter((item) => item.id !== row.id), added: false };
  }
  const title = String(row.cells.title ?? row.cells.name ?? row.cells.c0 ?? row.id).slice(0, 240);
  const price = typeof row.cells.price === "number" && row.cells.price > 0 ? row.cells.price : null;
  const url =
    typeof row.cells.url === "string"
      ? row.cells.url
      : typeof row.cells.link === "string"
        ? row.cells.link
        : null;

  const entry: WatchlistItem = {
    id: row.id,
    sourceTitle,
    savedAt: new Date().toISOString(),
    title,
    price,
    url,
    note: "",
    cells: row.cells,
  };
  return { next: [entry, ...list].slice(0, 100), added: true };
}
