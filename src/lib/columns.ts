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
  { key: "cpu", label: "CPU", kind: "text" },
  { key: "ram", label: "RAM", kind: "text" },
  { key: "vga", label: "VGA", kind: "text" },
  { key: "storage", label: "Ổ cứng", kind: "text" },
  { key: "psu", label: "Nguồn", kind: "text" },
  { key: "screen", label: "Màn hình", kind: "text" },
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

const EXTRA_HIDDEN = ["screen", "condition", "city", "ward", "sellerType", "rating", "category", "body", "id"];
const SPEC_KEYS = ["cpu", "ram", "vga", "storage"];

export function defaultHiddenKeys(showSpecs: boolean): string[] {
  return showSpecs ? EXTRA_HIDDEN : [...EXTRA_HIDDEN, ...SPEC_KEYS];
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
