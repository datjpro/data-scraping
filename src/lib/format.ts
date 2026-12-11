export function formatVnd(value: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(value))} đ`;
}

export function formatTrieu(value: number): string {
  const trieu = value / 1_000_000;
  const digits = trieu >= 100 ? 0 : 1;
  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(trieu)} tr`;
}

export function parseTrieu(raw: string): number | null {
  const text = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!text) return null;
  if (!/^\d+(\.\d+)?$/.test(text)) {
    throw new Error("Giá phải là số, tính bằng triệu. Ví dụ 10 hoặc 12,5.");
  }
  const amount = Number(text);
  if (amount > 100_000) {
    throw new Error("Giá tính bằng triệu. 18 nghĩa là 18 triệu, không phải 18 đồng.");
  }
  return Math.round(amount * 1_000_000);
}

export function fileStamp(label: string): string {
  const day = new Date();
  const y = day.getFullYear();
  const m = String(day.getMonth() + 1).padStart(2, "0");
  const d = String(day.getDate()).padStart(2, "0");
  const slug = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 42);
  return `gat-${slug || "tin"}-${y}-${m}-${d}`;
}

export function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return "Không gặt được. Thử lại.";
}
