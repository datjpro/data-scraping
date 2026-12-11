import type { Column, HarvestRow } from "./columns.ts";
import { extractSpecs } from "./specs.ts";

export type EnrichDomain = "auto" | "compute" | "mobile" | "vehicle" | "property";

export type DomainFields = {
  // Compute
  cpu: string;
  ram: string;
  vga: string;
  storage: string;
  psu: string;
  screen: string;
  warranty: string;
  // Mobile
  mobileCapacity: string;
  battery: string;
  variant: string;
  // Vehicle
  year: string;
  odoKm: number | null;
  engineGear: string;
  // Property
  areaM2: number | null;
  pricePerM2Trieu: number | null;
  rooms: string;
  legal: string;
};

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function extractWarranty(text: string): string {
  const bhDate = text.match(/(?:còn\s*)?(?:bảo\s*hành|bh)\s*(?:hãng\s*)?(?:đến|tới)?\s*(?:tháng\s*)?(\d{1,2}[/-]\d{2,4}|\d{1,2}\s*tháng|\d\s*năm)/iu);
  if (bhDate) return `BH ${bhDate[1]}`;
  if (/\b(?:còn\s*bảo\s*hành|còn\s*bh\s*hãng|full\s*bh)\b/iu.test(text)) return "Còn BH";
  if (/\b(?:hết\s*bảo\s*hành|hết\s*bh|hbh)\b/iu.test(text)) return "Hết BH";
  return "";
}

export function extractMobileSpecs(text: string): Pick<DomainFields, "mobileCapacity" | "battery" | "variant"> {
  let mobileCapacity = "";
  const capMatch =
    text.match(/\b(64|128|256|512)\s*g(?:b)?(?![\p{L}\p{N}])/iu) ??
    text.match(/\b(1|2)\s*tb(?![\p{L}\p{N}])/iu);
  if (capMatch) {
    const unit = /tb/i.test(capMatch[0]) ? "TB" : "GB";
    mobileCapacity = `${capMatch[1]} ${unit}`;
  }

  let battery = "";
  const pinPct = text.match(/pin\s*(?:zin\s*|cao\s*)?[:-]?\s*(100|[789]\d)\s*%/iu);
  if (pinPct) {
    battery = `Pin ${pinPct[1]}%`;
  } else {
    const mah = text.match(/\b([3-9]\d{3}|1\d{4})\s*mah\b/iu);
    if (mah) battery = `${mah[1]} mAh`;
  }

  let variant = "";
  if (/\bvn\/a\b/iu.test(text)) variant = "VN/A";
  else if (/\bll\/a\b/iu.test(text)) variant = "LL/A";
  else if (/\b(?:bản\s*lock|máy\s*lock|ghép\s*sim)\b/iu.test(text)) variant = "Lock";
  else if (/\b(?:quốc\s*tế|2\s*sim\s*vật\s*lý|chính\s*hãng)\b/iu.test(text)) {
    variant = /chính\s*hãng/iu.test(text) ? "Chính hãng" : "Quốc tế";
  }

  return { mobileCapacity, battery, variant };
}

export function extractVehicleSpecs(text: string): Pick<DomainFields, "year" | "odoKm" | "engineGear"> {
  let year = "";
  const yearLabeled =
    text.match(/(?:đời|năm|sx|đăng\s*ký|đk|model)\s*[:-]?\s*(20(?:0\d|1\d|2[0-7]))(?![\p{N}])/iu) ??
    text.match(/\b(20(?:1[2-9]|2[0-7]))(?![\p{N}])/u);
  if (yearLabeled) {
    year = yearLabeled[1];
  }

  let odoKm: number | null = null;
  const vanMatch = text.match(/(?:odo|đi|chạy)?\s*(\d{1,2}(?:[.,]\d)?)\s*vạn(?:\s*km)?(?![\p{L}])/iu);
  if (vanMatch) {
    const n = Number(vanMatch[1].replace(",", "."));
    if (Number.isFinite(n) && n > 0 && n <= 50) odoKm = Math.round(n * 10_000);
  } else {
    const kmMatch =
      text.match(/(?:odo|km|chạy|đi)\s*[:-]?\s*(\d{1,3}(?:[.,]\d{3})+|\d{3,6})\s*(?:km)?(?![\p{L}])/iu) ??
      text.match(/(\d{1,3}(?:[.,]\d{3})+|\d{3,6})\s*km(?![\p{L}\p{N}])/iu);
    if (kmMatch) {
      const raw = kmMatch[1].replace(/[.,]/g, "");
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 100 && n <= 600_000) odoKm = n;
    }
  }

  const parts: string[] = [];
  const cc = text.match(/\b(50|110|125|150|155|160|175|250|300|350|400|500|650|1000)\s*(?:cc|phân\s*khối)(?![\p{L}])/iu);
  if (cc) parts.push(`${cc[1]}cc`);
  if (/\bsố\s*tự\s*động|\b(?:at|cvt)\b/iu.test(text)) parts.push("Số tự động");
  else if (/\bsố\s*sàn|\bmt\b/iu.test(text)) parts.push("Số sàn");
  else if (/\b(?:xe\s*tay\s*ga|tay\s*ga)\b/iu.test(text)) parts.push("Tay ga");
  else if (/\b(?:xe\s*điện|thuần\s*điện)\b/iu.test(text)) parts.push("Xe điện");
  if (/\babs\b/iu.test(text)) parts.push("ABS");

  return { year, odoKm, engineGear: parts.join(" · ") };
}

export function extractPropertySpecs(
  text: string,
  priceVnd: number | null,
): Pick<DomainFields, "areaM2" | "pricePerM2Trieu" | "rooms" | "legal"> {
  let areaM2: number | null = null;
  const areaMatch =
    text.match(/(?:dt|diện\s*tích)?\s*[:-]?\s*(\d{2,4}(?:[.,]\d{1,2})?)\s*(?:m2|m²)(?![\p{L}\p{N}])/iu) ??
    text.match(/\b(\d{1,2})\s*[x×]\s*(\d{1,2}(?:[.,]\d)?)\s*m?(?![\p{L}\p{N}])/iu);
  if (areaMatch) {
    if (areaMatch[2]) {
      const w = Number(areaMatch[1].replace(",", "."));
      const l = Number(areaMatch[2].replace(",", "."));
      const prod = Math.round(w * l * 10) / 10;
      if (prod >= 12 && prod <= 2000) areaM2 = prod;
    } else {
      const val = Number(areaMatch[1].replace(",", "."));
      if (Number.isFinite(val) && val >= 10 && val <= 10_000) areaM2 = val;
    }
  }

  let pricePerM2Trieu: number | null = null;
  if (areaM2 && areaM2 > 0 && priceVnd && priceVnd >= 100_000_000) {
    pricePerM2Trieu = Math.round((priceVnd / areaM2 / 1_000_000) * 10) / 10;
  }

  const roomBits: string[] = [];
  const pn = text.match(/(\d{1,2})\s*(?:pn|phòng\s*ngủ)(?![\p{L}])/iu);
  if (pn) roomBits.push(`${pn[1]}PN`);
  const wc = text.match(/(\d{1,2})\s*(?:wc|toilet|vệ\s*sinh)(?![\p{L}])/iu);
  if (wc) roomBits.push(`${wc[1]}WC`);
  const tang = text.match(/(\d{1,2})\s*(?:tầng|lầu)(?![\p{L}])/iu);
  if (tang) roomBits.push(`${tang[1]} tầng`);

  let legal = "";
  if (/sổ\s*hồng\s*riêng|shr(?![\p{L}])/iu.test(text)) legal = "Sổ hồng riêng";
  else if (/sổ\s*hồng|sổ\s*đỏ/iu.test(text)) legal = "Sổ hồng/đỏ";
  else if (/hđmb|hợp\s*đồng\s*mua\s*bán/iu.test(text)) legal = "HĐMB";
  else if (/vi\s*bằng/iu.test(text)) legal = "Vi bằng";

  return {
    areaM2,
    pricePerM2Trieu,
    rooms: roomBits.join(" · "),
    legal,
  };
}

export function detectDomainFromCategoryOrText(category: string, queryOrSample: string): Exclude<EnrichDomain, "auto"> {
  if (/^(5070|5030|5060)$/.test(category)) return "compute";
  if (/^(5010|5040)$/.test(category)) return "mobile";
  if (/^(2010|2020)$/.test(category)) return "vehicle";
  if (/^(1010|1020)$/.test(category)) return "property";

  const t = queryOrSample.toLowerCase();
  if (/\b(m2|m²|sổ hồng|sổ đỏ|chung cư|căn hộ|phòng ngủ|2pn|3pn)\b/iu.test(t)) return "property";
  if (/\b(odo|vạn km|số tự động|số sàn|125cc|150cc|sh |vision|mazda|toyota|honda|vinfast)\b/iu.test(t)) return "vehicle";
  if (/\b(iphone|ipad|samsung|xiaomi|vn\/a|pin \d{2}%|256gb|128gb)\b/iu.test(t) && !/\b(rtx|gtx|ryzen|core i)\b/iu.test(t)) {
    return "mobile";
  }
  return "compute";
}

export function extractAllDomainSpecs(title: string, body: string, priceVnd: number | null): DomainFields {
  const text = clean(`${title}\n${body}`);
  const machine = extractSpecs(title, body);
  const warranty = extractWarranty(text);
  const mobile = extractMobileSpecs(text);
  const vehicle = extractVehicleSpecs(text);
  const property = extractPropertySpecs(text, priceVnd);

  return {
    ...machine,
    warranty,
    ...mobile,
    ...vehicle,
    ...property,
  };
}

export const DOMAIN_EXTRA_COLUMNS: Record<Exclude<EnrichDomain, "auto">, Column[]> = {
  compute: [
    { key: "cpu", label: "CPU", kind: "text" },
    { key: "ram", label: "RAM", kind: "text" },
    { key: "vga", label: "VGA", kind: "text" },
    { key: "storage", label: "Ổ cứng", kind: "text" },
    { key: "psu", label: "Nguồn", kind: "text" },
    { key: "screen", label: "Màn hình", kind: "text" },
    { key: "warranty", label: "Bảo hành", kind: "text" },
  ],
  mobile: [
    { key: "mobileCapacity", label: "Bộ nhớ", kind: "text" },
    { key: "battery", label: "Pin", kind: "text" },
    { key: "variant", label: "Phiên bản", kind: "text" },
    { key: "warranty", label: "Bảo hành", kind: "text" },
  ],
  vehicle: [
    { key: "year", label: "Đời / Năm", kind: "text" },
    { key: "odoKm", label: "Số km", kind: "number" },
    { key: "engineGear", label: "Động cơ / Hộp số", kind: "text" },
  ],
  property: [
    { key: "areaM2", label: "Diện tích (m²)", kind: "number" },
    { key: "pricePerM2Trieu", label: "Đơn giá (tr/m²)", kind: "number" },
    { key: "rooms", label: "Kết cấu", kind: "text" },
    { key: "legal", label: "Pháp lý", kind: "text" },
  ],
};

export function enrichRowsWithDomainSpecs(
  columns: Column[],
  rows: HarvestRow[],
  domain: EnrichDomain = "auto",
): { domain: Exclude<EnrichDomain, "auto">; columns: Column[]; rows: HarvestRow[]; addedCount: number } {
  const sampleText = rows
    .slice(0, 15)
    .map((r) => `${r.cells.title ?? ""} ${r.cells.name ?? ""} ${r.cells.text ?? ""} ${r.cells.body ?? ""}`)
    .join(" ");
  const resolvedDomain = domain === "auto" ? detectDomainFromCategoryOrText("", sampleText) : domain;
  const targetCols = DOMAIN_EXTRA_COLUMNS[resolvedDomain];

  let addedCount = 0;
  const enrichedRows: HarvestRow[] = rows.map((row) => {
    const title = String(row.cells.title ?? row.cells.name ?? "");
    const body = String(row.cells.body ?? row.cells.text ?? row.cells.description ?? "");
    const price = typeof row.cells.price === "number" ? row.cells.price : null;
    const extracted = extractAllDomainSpecs(title, body, price);
    const nextCells = { ...row.cells };
    let rowHit = false;
    for (const col of targetCols) {
      const val = extracted[col.key as keyof DomainFields];
      if (val != null && val !== "" && (nextCells[col.key] == null || nextCells[col.key] === "")) {
        nextCells[col.key] = val;
        rowHit = true;
      }
    }
    if (rowHit) addedCount += 1;
    return { ...row, cells: nextCells };
  });

  const existingKeys = new Set(columns.map((c) => c.key));
  const nonEmptyNewCols = targetCols.filter(
    (col) => !existingKeys.has(col.key) && enrichedRows.some((r) => r.cells[col.key] != null && r.cells[col.key] !== ""),
  );

  // Insert newly extracted spec columns right after price or title for clean reading
  const insertAfterIdx = columns.findIndex((c) => c.key === "price");
  const anchor = insertAfterIdx >= 0 ? insertAfterIdx + 1 : Math.min(2, columns.length);
  const mergedCols = [...columns.slice(0, anchor), ...nonEmptyNewCols, ...columns.slice(anchor)];

  return {
    domain: resolvedDomain,
    columns: mergedCols,
    rows: enrichedRows,
    addedCount,
  };
}
