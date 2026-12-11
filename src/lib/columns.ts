import type { EnrichDomain } from "./domain-extractors.ts";

export type Cell = string | number | null;

export type ColumnKind = "text" | "number" | "url" | "image";

export type Column = {
  key: string;
  label: string;
  kind: ColumnKind;
};

export type HarvestRow = {
  id: string;
  cells: Record<string, Cell>;
};

export const CHOTOT_COLUMNS: Column[] = [
  { key: "image", label: "Ảnh", kind: "image" },
  { key: "title", label: "Tiêu đề", kind: "text" },
  { key: "price", label: "Giá (đ)", kind: "number" },
  // Compute
  { key: "cpu", label: "CPU", kind: "text" },
  { key: "ram", label: "RAM", kind: "text" },
  { key: "vga", label: "VGA", kind: "text" },
  { key: "storage", label: "Ổ cứng", kind: "text" },
  { key: "psu", label: "Nguồn", kind: "text" },
  { key: "screen", label: "Màn hình", kind: "text" },
  // Mobile
  { key: "mobileCapacity", label: "Bộ nhớ", kind: "text" },
  { key: "battery", label: "Pin", kind: "text" },
  { key: "variant", label: "Phiên bản", kind: "text" },
  { key: "warranty", label: "Bảo hành", kind: "text" },
  // Vehicle
  { key: "year", label: "Đời / Năm", kind: "text" },
  { key: "odoKm", label: "Số km", kind: "number" },
  { key: "engineGear", label: "Động cơ / Hộp số", kind: "text" },
  // Property
  { key: "areaM2", label: "Diện tích (m²)", kind: "number" },
  { key: "pricePerM2Trieu", label: "Đơn giá (tr/m²)", kind: "number" },
  { key: "rooms", label: "Kết cấu", kind: "text" },
  { key: "legal", label: "Pháp lý", kind: "text" },
  // General
  { key: "condition", label: "Tình trạng", kind: "text" },
  { key: "district", label: "Khu vực", kind: "text" },
  { key: "city", label: "Tỉnh/thành", kind: "text" },
  { key: "ward", label: "Phường/xã", kind: "text" },
  { key: "seller", label: "Người bán", kind: "text" },
  { key: "sellerType", label: "Loại bán", kind: "text" },
  { key: "rating", label: "Điểm", kind: "text" },
  { key: "posted", label: "Đăng lúc", kind: "text" },
  { key: "category", label: "Danh mục", kind: "text" },
  { key: "url", label: "Link", kind: "url" },
  { key: "body", label: "Mô tả", kind: "text" },
  { key: "id", label: "Mã tin", kind: "text" },
];

const ALWAYS_VISIBLE = new Set(["image", "title", "price", "district", "seller", "posted", "url"]);

const DOMAIN_VISIBLE_KEYS: Record<Exclude<EnrichDomain, "auto">, string[]> = {
  compute: ["cpu", "ram", "vga", "storage", "psu"],
  mobile: ["mobileCapacity", "battery", "variant", "warranty"],
  vehicle: ["year", "odoKm", "engineGear"],
  property: ["areaM2", "pricePerM2Trieu", "rooms", "legal"],
};

export function defaultHiddenKeysForDomain(domain: Exclude<EnrichDomain, "auto"> | null): string[] {
  const keep = new Set<string>(ALWAYS_VISIBLE);
  if (domain) {
    for (const k of DOMAIN_VISIBLE_KEYS[domain]) keep.add(k);
  }
  return CHOTOT_COLUMNS.filter((c) => !keep.has(c.key)).map((c) => c.key);
}

export function defaultHiddenKeys(showSpecs: boolean): string[] {
  return defaultHiddenKeysForDomain(showSpecs ? "compute" : null);
}

export type ChototPage = {
  total: number | null;
  rawCount: number;
  rows: HarvestRow[];
};

export type PageHarvest = {
  title: string;
  finalUrl: string;
  note: string | null;
  columns: Column[];
  rows: HarvestRow[];
  nextPageUrl?: string | null;
};
