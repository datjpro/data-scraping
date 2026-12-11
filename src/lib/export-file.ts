import type { Column, HarvestRow } from "./columns.ts";
import { analyzeDealsAndDuplicates } from "./deal-analyzer.ts";
import { buildMarketBreakdown } from "./market-analytics.ts";
import type { WatchlistItem } from "./snapshots-and-diff.ts";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function cellExport(column: Column, row: HarvestRow): string | number {
  const value = row.cells[column.key];
  if (value == null) return "";
  return value;
}

function matrix(columns: Column[], rows: HarvestRow[]): (string | number)[][] {
  return [columns.map((column) => column.label), ...rows.map((row) => columns.map((column) => cellExport(column, row)))];
}

export function pricedValues(rows: HarvestRow[]): number[] {
  const values: number[] = [];
  for (const row of rows) {
    const price = row.cells.price;
    if (typeof price === "number" && price > 0) values.push(price);
  }
  return values;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function summaryRows(columns: Column[], rows: HarvestRow[], title: string): (string | number)[][] {
  const prices = pricedValues(rows);
  const deals = analyzeDealsAndDuplicates(rows);
  const breakdown = buildMarketBreakdown(rows);
  const average = prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null;
  return [
    ["Báo cáo nguồn", title],
    ["Thời điểm xuất", new Date().toLocaleString("vi-VN")],
    ["Tổng số dòng", rows.length],
    ["Số dòng có giá", prices.length],
    ["Giá thấp nhất", prices.length ? Math.min(...prices) : ""],
    ["Phân vị 25% (P25)", deals.p25 != null ? Math.round(deals.p25) : ""],
    ["Trung vị thị trường (đã lọc giá ảo)", deals.cleanMedian != null ? Math.round(deals.cleanMedian) : ""],
    ["Giá trung bình", average != null ? Math.round(average) : ""],
    ["Phân vị 75% (P75)", deals.p75 != null ? Math.round(deals.p75) : ""],
    ["Giá cao nhất", prices.length ? Math.max(...prices) : ""],
    ["Số mục Giá hời (<= -12%)", deals.greatCount],
    ["Số mục nghi giá ảo", deals.baitCount],
    ["Số mục trùng lặp", deals.duplicateCount],
    ["Tin Cá nhân / Cửa hàng", `${breakdown.personalCount} / ${breakdown.shopCount}`],
    ["Các cột dữ liệu", columns.map((column) => column.label).join(", ")],
  ];
}

export async function downloadXlsx(
  filename: string,
  title: string,
  columns: Column[],
  rows: HarvestRow[],
  watchlist: WatchlistItem[] = [],
) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();

  const sheet = XLSX.utils.aoa_to_sheet(matrix(columns, rows));
  sheet["!cols"] = columns.map((column) => ({
    wch: column.key === "title" || column.key === "text" ? 44 : column.key === "body" ? 64 : column.kind === "url" ? 38 : 18,
  }));
  XLSX.utils.book_append_sheet(book, sheet, "Du lieu");

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows(columns, rows, title));
  summarySheet["!cols"] = [{ wch: 34 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(book, summarySheet, "Tong quan");

  const breakdown = buildMarketBreakdown(rows);
  if (breakdown.groups.length > 0) {
    const groupRows: (string | number)[][] = [
      [breakdown.groupDimensionLabel, "Số lượng", "Giá trung vị"],
      ...breakdown.groups.map((g) => [g.label, g.count, g.medianPrice != null ? Math.round(g.medianPrice) : ""]),
    ];
    const groupSheet = XLSX.utils.aoa_to_sheet(groupRows);
    groupSheet["!cols"] = [{ wch: 28 }, { wch: 14 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(book, groupSheet, "Phan nhom");
  }

  if (watchlist.length > 0) {
    const watchRows: (string | number)[][] = [
      ["Tiêu đề", "Giá", "Ghi chú cá nhân", "Nguồn mẻ", "Link", "Lưu lúc"],
      ...watchlist.map((item) => [
        item.title,
        item.price ?? "",
        item.note,
        item.sourceTitle,
        item.url ?? "",
        item.savedAt,
      ]),
    ];
    const watchSheet = XLSX.utils.aoa_to_sheet(watchRows);
    watchSheet["!cols"] = [{ wch: 42 }, { wch: 18 }, { wch: 32 }, { wch: 24 }, { wch: 38 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(book, watchSheet, "So ghim");
  }

  const output = XLSX.write(book, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  downloadBlob(
    new Blob([output], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    `${filename}.xlsx`,
  );
}

function csvEscape(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function downloadCsv(filename: string, columns: Column[], rows: HarvestRow[]) {
  const lines = matrix(columns, rows).map((line) => line.map(csvEscape).join(","));
  downloadBlob(new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
}

export function downloadJson(filename: string, columns: Column[], rows: HarvestRow[]) {
  const data = rows.map((row) => {
    const record: Record<string, string | number | null> = {};
    for (const column of columns) {
      const value = row.cells[column.key];
      record[column.label] = value ?? null;
    }
    return record;
  });
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `${filename}.json`);
}

export function formatMarkdownTable(columns: Column[], rows: HarvestRow[]): string {
  const escapeMd = (v: string | number) =>
    String(v)
      .replace(/\r?\n/g, " ")
      .replace(/\|/g, "\\|")
      .trim();
  const header = `| ${columns.map((c) => escapeMd(c.label)).join(" | ")} |`;
  const divider = `| ${columns.map((c) => (c.kind === "number" ? "---:" : "---")).join(" | ")} |`;
  const body = rows.map((row) => {
    const cells = columns.map((col) => escapeMd(cellExport(col, row)));
    return `| ${cells.join(" | ")} |`;
  });
  return [header, divider, ...body].join("\n");
}

export async function copyMarkdown(columns: Column[], rows: HarvestRow[]) {
  await navigator.clipboard.writeText(formatMarkdownTable(columns, rows));
}

export async function copyTable(columns: Column[], rows: HarvestRow[]) {
  const text = matrix(columns, rows)
    .map((line) => line.map((value) => String(value).replace(/\t/g, " ")).join("\t"))
    .join("\n");
  await navigator.clipboard.writeText(text);
}
