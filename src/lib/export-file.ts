import type { Column, HarvestRow } from "@/lib/columns";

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
  const mid = median(prices);
  const average = prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null;
  return [
    ["Nguồn", title],
    ["Số dòng", rows.length],
    ["Số tin có giá", prices.length],
    ["Giá thấp nhất", prices.length ? Math.min(...prices) : ""],
    ["Trung vị", mid ?? ""],
    ["Trung bình", average != null ? Math.round(average) : ""],
    ["Giá cao nhất", prices.length ? Math.max(...prices) : ""],
    ["Cột xuất", columns.map((column) => column.label).join(", ")],
  ];
}

export async function downloadXlsx(filename: string, title: string, columns: Column[], rows: HarvestRow[]) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet(matrix(columns, rows));
  sheet["!cols"] = columns.map((column) => ({
    wch: column.key === "title" || column.key === "text" ? 42 : column.key === "body" ? 64 : column.kind === "url" ? 36 : 18,
  }));
  XLSX.utils.book_append_sheet(book, sheet, "Tin rao");
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(summaryRows(columns, rows, title)), "Tom tat");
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

export async function copyTable(columns: Column[], rows: HarvestRow[]) {
  const text = matrix(columns, rows)
    .map((line) => line.map((value) => String(value).replace(/\t/g, " ")).join("\t"))
    .join("\n");
  await navigator.clipboard.writeText(text);
}
