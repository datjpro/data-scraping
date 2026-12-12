import type { Column, HarvestRow } from "./columns.ts";
import { formatTrieu } from "./format.ts";

export type PriceRange = [number, number];

export type PcComponentGroupKey =
  "cpu" | "gpu" | "ram_ddr4" | "mainboard" | "storage" | "psu" | "cooling_and_case";

export type RawCpuEntry = {
  model: string;
  specs: string;
  new_tray_price_range: PriceRange | null;
  new_box_price_range: PriceRange | null;
  used_price_range: PriceRange;
};

export type RawGpuEntry = {
  model: string;
  vram: string;
  new_price_range: PriceRange | null;
  used_price_range: PriceRange;
};

export type RawRamEntry = {
  capacity: string;
  speed: string;
  new_price_range: PriceRange | null;
  used_price_range: PriceRange;
};

export type RawMainboardEntry = {
  model: string;
  socket: string;
  new_price_range: PriceRange | null;
  used_price_range: PriceRange;
};

export type RawStorageEntry = {
  model: string;
  interface: string;
  new_price_range: PriceRange | null;
  used_price_range: PriceRange;
};

export type RawSimplePartEntry = {
  model: string;
  new_price_range: PriceRange | null;
  used_price_range: PriceRange;
};

export type PcPriceCatalog = {
  metadata: {
    currency: string;
    updated_date: string;
    market: string;
    note: string;
  };
  components: {
    cpu: RawCpuEntry[];
    gpu: RawGpuEntry[];
    ram_ddr4: RawRamEntry[];
    mainboard: RawMainboardEntry[];
    storage: RawStorageEntry[];
    psu: RawSimplePartEntry[];
    cooling_and_case: RawSimplePartEntry[];
  };
};

export type PcReferenceItem = {
  id: string;
  group: PcComponentGroupKey;
  groupLabel: string;
  name: string;
  shortName: string;
  detail: string;
  usedRange: PriceRange;
  newRange: PriceRange | null;
  newLabel: string | null;
  searchKeyword: string;
};

export type MatchedPcPart = {
  group: PcComponentGroupKey;
  groupLabel: string;
  item: PcReferenceItem;
};

export type RowPcReferenceEstimate = {
  matchedParts: MatchedPcPart[];
  usedRange: PriceRange;
  newRange: PriceRange | null;
  hasMonitorBundle: boolean;
  badgeLabel: string;
  tooltip: string;
  /** Compared against listing price when enough signal exists. */
  priceStatus: "below-ref" | "within-ref" | "above-ref" | "partial";
};

export const PC_GROUP_LABELS: Record<PcComponentGroupKey, string> = {
  cpu: "CPU",
  gpu: "VGA / GPU",
  ram_ddr4: "RAM DDR4",
  mainboard: "Mainboard",
  storage: "Ổ cứng",
  psu: "Nguồn (PSU)",
  cooling_and_case: "Tản & Vỏ case",
};

export const PC_GROUP_ORDER: PcComponentGroupKey[] = [
  "cpu",
  "gpu",
  "mainboard",
  "ram_ddr4",
  "storage",
  "psu",
  "cooling_and_case",
];

/**
 * Embedded snapshot from `gia-linh-kien-pc-2026-12-12.json` (12/12/2026 · TP.HCM).
 */
export const DEFAULT_PC_PRICE_CATALOG: PcPriceCatalog = {
  metadata: {
    currency: "VND",
    updated_date: "2026-12-12",
    market: "Vietnam (TP.HCM)",
    note: "Gia tham chieu thi truong linh kien PC moi va cu (sang tay / bao hanh ngan / bao hanh dai) tinh den ngay 12/12/2026. Gia RAM DDR4 va SSD dang o muc cao do bien dong nguon cung cuoi nam 2026.",
  },
  components: {
    cpu: [
      {
        model: "Intel Core i5-12400F",
        specs: "6 nhan 12 luong, Turbo 4.4GHz, 18MB Cache, LGA 1700",
        new_tray_price_range: [2650000, 3100000],
        new_box_price_range: [3690000, 4290000],
        used_price_range: [2200000, 2600000],
      },
      {
        model: "Intel Core i5-13400F",
        specs: "10 nhan (6P+4E) 16 luong, Turbo 4.6GHz, 20MB Cache, LGA 1700",
        new_tray_price_range: [3050000, 3400000],
        new_box_price_range: [4140000, 4590000],
        used_price_range: [2500000, 2850000],
      },
      {
        model: "Intel Core i5-14400F",
        specs: "10 nhan (6P+4E) 16 luong, Turbo 4.7GHz, 20MB Cache, LGA 1700",
        new_tray_price_range: [2590000, 3100000],
        new_box_price_range: [4500000, 4980000],
        used_price_range: [2300000, 2600000],
      },
      {
        model: "AMD Ryzen 5 5500",
        specs: "6 nhan 12 luong, Turbo 4.2GHz, 16MB L3 Cache, PCIe 3.0, AM4",
        new_tray_price_range: [2190000, 2550000],
        new_box_price_range: [2550000, 2920000],
        used_price_range: [1700000, 1950000],
      },
      {
        model: "AMD Ryzen 5 5500GT",
        specs: "6 nhan 12 luong, Turbo 4.4GHz, 16MB L3 Cache, Radeon Graphics, PCIe 3.0, AM4",
        new_tray_price_range: [2790000, 3290000],
        new_box_price_range: [3500000, 3990000],
        used_price_range: [2000000, 2350000],
      },
      {
        model: "AMD Ryzen 5 5600G",
        specs: "6 nhan 12 luong, Turbo 4.4GHz, 16MB L3 Cache, Radeon Vega 7, PCIe 3.0, AM4",
        new_tray_price_range: [2650000, 3000000],
        new_box_price_range: [3200000, 3600000],
        used_price_range: [1800000, 2100000],
      },
      {
        model: "AMD Ryzen 5 5600X",
        specs: "6 nhan 12 luong, Turbo 4.6GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: [2890000, 3490000],
        new_box_price_range: [3900000, 4600000],
        used_price_range: [2200000, 2550000],
      },
      {
        model: "AMD Ryzen 7 3700X",
        specs: "8 nhan 16 luong, Turbo 4.4GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: null,
        new_box_price_range: null,
        used_price_range: [2000000, 2500000],
      },
    ],
    gpu: [
      {
        model: "NVIDIA GTX 1650 Super 4GB",
        vram: "4GB GDDR6",
        new_price_range: null,
        used_price_range: [2200000, 2600000],
      },
      {
        model: "AMD Radeon RX 6500 XT 4GB",
        vram: "4GB GDDR6 (PCIe 4.0 x4)",
        new_price_range: [3500000, 4200000],
        used_price_range: [2200000, 2600000],
      },
      {
        model: "NVIDIA GTX 1660 Super / 1660 Ti 6GB",
        vram: "6GB GDDR6",
        new_price_range: null,
        used_price_range: [2800000, 3400000],
      },
      {
        model: "NVIDIA RTX 2060 6GB",
        vram: "6GB GDDR6",
        new_price_range: null,
        used_price_range: [3100000, 3550000],
      },
      {
        model: "NVIDIA RTX 3050 6GB",
        vram: "6GB GDDR6 (96-bit, 70W)",
        new_price_range: [4890000, 5800000],
        used_price_range: [3500000, 4200000],
      },
      {
        model: "NVIDIA RTX 2060 Super 8GB",
        vram: "8GB GDDR6 (256-bit)",
        new_price_range: null,
        used_price_range: [3800000, 4350000],
      },
      {
        model: "AMD Radeon RX 6600 8GB",
        vram: "8GB GDDR6",
        new_price_range: [5200000, 5900000],
        used_price_range: [3800000, 4200000],
      },
      {
        model: "NVIDIA RTX 2070 Super 8GB",
        vram: "8GB GDDR6 (256-bit)",
        new_price_range: null,
        used_price_range: [4000000, 4500000],
      },
      {
        model: "AMD Radeon RX 6600 XT 8GB",
        vram: "8GB GDDR6",
        new_price_range: null,
        used_price_range: [4600000, 5200000],
      },
      {
        model: "AMD Radeon RX 6700 XT 12GB",
        vram: "12GB GDDR6 (192-bit)",
        new_price_range: null,
        used_price_range: [5000000, 5600000],
      },
      {
        model: "NVIDIA RTX 3060 12GB",
        vram: "12GB GDDR6 (192-bit)",
        new_price_range: [7200000, 8200000],
        used_price_range: [5300000, 6000000],
      },
      {
        model: "NVIDIA RTX 3060 Ti 8GB",
        vram: "8GB GDDR6 (256-bit)",
        new_price_range: null,
        used_price_range: [6000000, 6800000],
      },
      {
        model: "NVIDIA RTX 3070 8GB",
        vram: "8GB GDDR6 (256-bit)",
        new_price_range: null,
        used_price_range: [6200000, 7200000],
      },
      {
        model: "NVIDIA RTX 4060 8GB",
        vram: "8GB GDDR6 (128-bit)",
        new_price_range: [7800000, 8900000],
        used_price_range: [6500000, 7300000],
      },
    ],
    ram_ddr4: [
      {
        capacity: "8GB (1x8GB)",
        speed: "3200MHz",
        new_price_range: [1650000, 1950000],
        used_price_range: [950000, 1250000],
      },
      {
        capacity: "16GB (2x8GB)",
        speed: "2666MHz",
        new_price_range: null,
        used_price_range: [1500000, 1750000],
      },
      {
        capacity: "16GB (1x16GB or 2x8GB)",
        speed: "3200MHz - 3600MHz",
        new_price_range: [2800000, 3690000],
        used_price_range: [1750000, 2400000],
      },
      {
        capacity: "32GB (2x16GB or 4x8GB)",
        speed: "3000MHz - 3200MHz",
        new_price_range: [5500000, 7200000],
        used_price_range: [3200000, 4000000],
      },
    ],
    mainboard: [
      {
        model: "H610M DDR4 (MSI PRO H610M-E / ASUS Prime H610M-K)",
        socket: "LGA 1700",
        new_price_range: [1650000, 1950000],
        used_price_range: [900000, 1300000],
      },
      {
        model: "B760M DDR4 Pho thong (Colorful Battle-AX B760M-D Pro / Huananzhi B760M)",
        socket: "LGA 1700",
        new_price_range: [1750000, 2100000],
        used_price_range: [1250000, 1550000],
      },
      {
        model: "ASUS TUF Gaming B760M-E DDR4",
        socket: "LGA 1700",
        new_price_range: [2990000, 3150000],
        used_price_range: [1950000, 2250000],
      },
      {
        model: "A520M DDR4 (ASRock A520M / MSI A520M-A Pro)",
        socket: "AM4",
        new_price_range: [1400000, 1650000],
        used_price_range: [900000, 1150000],
      },
      {
        model: "ASRock A520M/AC DDR4 (Wifi)",
        socket: "AM4",
        new_price_range: [1750000, 1950000],
        used_price_range: [1200000, 1400000],
      },
      {
        model: "ASRock B550M Pro4 DDR4",
        socket: "AM4",
        new_price_range: [2350000, 2650000],
        used_price_range: [1400000, 1700000],
      },
      {
        model: "X570 DDR4 (Gigabyte X570 UD / ASUS TUF X570-Plus Wifi)",
        socket: "AM4",
        new_price_range: [4500000, 5600000],
        used_price_range: [1600000, 2300000],
      },
    ],
    storage: [
      {
        model: "SSD SATA 2.5 inch 240GB - 256GB",
        interface: "SATA III",
        new_price_range: [950000, 1200000],
        used_price_range: [450000, 600000],
      },
      {
        model: "SSD NVMe M.2 250GB - 256GB (SSTC / Lexar NM620 / Samsung 970 EVO Plus)",
        interface: "PCIe 3.0 x4",
        new_price_range: [1290000, 1650000],
        used_price_range: [500000, 800000],
      },
      {
        model: "SSD NVMe M.2 500GB - 512GB Gen 3 (SSTC E130 / Biwin NV3500)",
        interface: "PCIe 3.0 x4",
        new_price_range: [2100000, 2650000],
        used_price_range: [850000, 1100000],
      },
      {
        model: "SSD NVMe M.2 500GB - 512GB Gen 4 (Kingston NV3 / Lexar NQ710)",
        interface: "PCIe 4.0 x4",
        new_price_range: [2600000, 3290000],
        used_price_range: [950000, 1200000],
      },
      {
        model: "HDD 3.5 inch 2TB (Seagate Barracuda)",
        interface: "SATA III",
        new_price_range: [1550000, 1850000],
        used_price_range: [600000, 800000],
      },
    ],
    psu: [
      {
        model: "Nguon 500W - 550W pho thong (Jetek 550W / Segotep 550W / MSI MAG A500N-H)",
        new_price_range: [650000, 950000],
        used_price_range: [350000, 550000],
      },
      {
        model: "Nguon 600W - 650W 80 Plus (MIK C650B / FSP 600W / Corsair CV650 / MSI MAG A650BN)",
        new_price_range: [1050000, 1350000],
        used_price_range: [550000, 950000],
      },
      {
        model: "Nguon 750W (Antec Atom V750 / Deepcool PK750D 80 Plus Bronze)",
        new_price_range: [1250000, 1690000],
        used_price_range: [800000, 1150000],
      },
    ],
    cooling_and_case: [
      {
        model: "Tan nhiet khi thap don (Jonsbo CR1000/CR1200/CR1400 / Deepcool AG400 / Centaur)",
        new_price_range: [250000, 490000],
        used_price_range: [150000, 300000],
      },
      {
        model: "Tan nhiet nuoc AIO 240mm (Cooler Master / ID-Cooling 240 ARGB)",
        new_price_range: [1150000, 1550000],
        used_price_range: [500000, 750000],
      },
      {
        model: "Vo case gaming kem 3-5 fan LED (Xigmatek / VSP Aqual X3 / MIK H2 / Be ca SAMA)",
        new_price_range: [550000, 950000],
        used_price_range: [300000, 550000],
      },
    ],
  },
};

function isValidRange(val: unknown): val is PriceRange {
  return (
    Array.isArray(val) &&
    val.length === 2 &&
    typeof val[0] === "number" &&
    typeof val[1] === "number" &&
    Number.isFinite(val[0]) &&
    Number.isFinite(val[1]) &&
    val[0] > 0 &&
    val[1] >= val[0]
  );
}

function asOptionalRange(val: unknown): PriceRange | null {
  if (val == null) return null;
  return isValidRange(val) ? [val[0], val[1]] : null;
}

export function formatPriceRange(range: PriceRange | null): string {
  if (!range) return "Ngừng bán mới";
  const [low, high] = range;
  if (low === high) return formatTrieu(low);
  return `${formatTrieu(low).replace(" tr", "")} – ${formatTrieu(high)}`;
}

/**
 * Restore readable Vietnamese diacritics on common ASCII-stripped phrases in
 * `gia-linh-kien-pc-*.json` while keeping model numbers untouched.
 */
function prettifyViText(raw: string): string {
  return raw
    .replace(/\b(\d+)\s+nhan\b/gi, "$1 nhân")
    .replace(/\b(\d+)\s+luong\b/gi, "$1 luồng")
    .replace(/\bPho thong\b/g, "Phổ thông")
    .replace(/\bpho thong\b/g, "phổ thông")
    .replace(/^Nguon\b/, "Nguồn")
    .replace(/^Tan nhiet khi thap don\b/, "Tản nhiệt khí tháp đơn")
    .replace(/^Tan nhiet nuoc\b/, "Tản nhiệt nước")
    .replace(/^Vo case gaming kem\b/, "Vỏ case gaming kèm")
    .replace(/\bBe ca SAMA\b/, "Bể cá SAMA")
    .replace(
      /^Gia tham chieu thi truong linh kien PC moi va cu \(sang tay \/ bao hanh ngan \/ bao hanh dai\) tinh den ngay ([\d/]+)\. Gia RAM DDR4 va SSD dang o muc cao do bien dong nguon cung cuoi nam (\d{4})\.$/,
      "Giá tham chiếu thị trường linh kiện PC mới và cũ (sang tay / bảo hành ngắn / bảo hành dài) tính đến ngày $1. Giá RAM DDR4 và SSD đang ở mức cao do biến động nguồn cung cuối năm $2.",
    );
}

export function prettifyCatalogNote(note: string): string {
  return prettifyViText(note);
}

function deriveShortName(name: string): string {
  return prettifyViText(name)
    .replace(/^(NVIDIA|AMD Radeon|Intel Core|AMD)\s+/i, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
}

function deriveSearchKeyword(group: PcComponentGroupKey, rawName: string): string {
  if (group === "cpu") {
    const intel = rawName.match(/i[3579]-\d{4,5}[a-z]*/i);
    if (intel) return intel[0];
    const ryzen = rawName.match(/Ryzen\s+[3579]\s+\d{4}[a-z]*/i);
    if (ryzen) return ryzen[0];
  }
  if (group === "gpu") {
    const gpu = rawName.match(/(?:RTX|GTX|RX)\s*\d{3,4}(?:\s*(?:Ti|Super|XT|XTX))?/i);
    if (gpu) return gpu[0];
  }
  if (group === "ram_ddr4") {
    const cap = rawName.match(/^\d+GB/i);
    return cap ? `RAM DDR4 ${cap[0]}` : "RAM DDR4";
  }
  if (group === "mainboard") {
    if (/TUF.*B760/i.test(rawName)) return "TUF B760M";
    if (/A520M\/AC/i.test(rawName)) return "A520M AC";
    if (/B550M\s*Pro4/i.test(rawName)) return "B550M Pro4";
    const chip = rawName.match(/\b(H610M?|B760M?|A520M?|B550M?|X570)\b/i);
    if (chip) return `Main ${chip[1]}`;
  }
  if (group === "storage") {
    if (/HDD.*2TB/i.test(rawName)) return "HDD 2TB";
    if (/NVMe.*500GB.*Gen 4/i.test(rawName)) return "NVMe 512GB Gen 4";
    if (/NVMe.*500GB/i.test(rawName)) return "NVMe 512GB";
    if (/NVMe.*250GB/i.test(rawName)) return "NVMe 256GB";
    if (/SATA.*240GB/i.test(rawName)) return "SSD 256GB";
  }
  if (group === "psu") {
    const w = rawName.match(/\b(550W|650W|750W)\b/i);
    if (w) return `Nguồn ${w[1]}`;
  }
  if (group === "cooling_and_case") {
    if (/AIO\s*240/i.test(rawName)) return "Tản AIO 240";
    if (/CR1000/i.test(rawName)) return "Jonsbo CR1000";
    return "Vỏ case gaming";
  }
  return deriveShortName(rawName);
}

/**
 * Parse and validate an uploaded `gia-linh-kien-pc-*.json` document.
 */
export function parsePcPriceCatalog(jsonText: string): PcPriceCatalog {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new Error("File JSON không hợp lệ.");
  }
  if (!raw || typeof raw !== "object") {
    throw new Error("Cấu trúc JSON bảng giá không đúng định dạng.");
  }
  const doc = raw as Record<string, unknown>;
  const meta = (doc.metadata && typeof doc.metadata === "object" ? doc.metadata : {}) as Record<
    string,
    unknown
  >;
  const comps = doc.components as Record<string, unknown> | undefined;
  if (!comps || typeof comps !== "object") {
    throw new Error('Thiếu trường "components" trong file JSON.');
  }

  const requireList = <T>(
    key: PcComponentGroupKey,
    mapItem: (entry: Record<string, unknown>) => T | null,
  ): T[] => {
    const arr = comps[key];
    if (!Array.isArray(arr)) return [];
    const out: T[] = [];
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      const mapped = mapItem(item as Record<string, unknown>);
      if (mapped) out.push(mapped);
    }
    return out;
  };

  const catalog: PcPriceCatalog = {
    metadata: {
      currency: typeof meta.currency === "string" ? meta.currency : "VND",
      updated_date: typeof meta.updated_date === "string" ? meta.updated_date : "Chưa rõ ngày",
      market: typeof meta.market === "string" ? meta.market : "Việt Nam",
      note: typeof meta.note === "string" ? meta.note : "",
    },
    components: {
      cpu: requireList("cpu", (e) =>
        typeof e.model === "string" && isValidRange(e.used_price_range)
          ? {
              model: e.model,
              specs: typeof e.specs === "string" ? e.specs : "",
              new_tray_price_range: asOptionalRange(e.new_tray_price_range),
              new_box_price_range: asOptionalRange(e.new_box_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
      gpu: requireList("gpu", (e) =>
        typeof e.model === "string" && isValidRange(e.used_price_range)
          ? {
              model: e.model,
              vram: typeof e.vram === "string" ? e.vram : "",
              new_price_range: asOptionalRange(e.new_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
      ram_ddr4: requireList("ram_ddr4", (e) =>
        typeof e.capacity === "string" && isValidRange(e.used_price_range)
          ? {
              capacity: e.capacity,
              speed: typeof e.speed === "string" ? e.speed : "",
              new_price_range: asOptionalRange(e.new_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
      mainboard: requireList("mainboard", (e) =>
        typeof e.model === "string" && isValidRange(e.used_price_range)
          ? {
              model: e.model,
              socket: typeof e.socket === "string" ? e.socket : "",
              new_price_range: asOptionalRange(e.new_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
      storage: requireList("storage", (e) =>
        typeof e.model === "string" && isValidRange(e.used_price_range)
          ? {
              model: e.model,
              interface: typeof e.interface === "string" ? e.interface : "",
              new_price_range: asOptionalRange(e.new_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
      psu: requireList("psu", (e) =>
        typeof e.model === "string" && isValidRange(e.used_price_range)
          ? {
              model: e.model,
              new_price_range: asOptionalRange(e.new_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
      cooling_and_case: requireList("cooling_and_case", (e) =>
        typeof e.model === "string" && isValidRange(e.used_price_range)
          ? {
              model: e.model,
              new_price_range: asOptionalRange(e.new_price_range),
              used_price_range: [e.used_price_range[0], e.used_price_range[1]],
            }
          : null,
      ),
    },
  };

  const totalCount = flattenPcPriceCatalog(catalog).length;
  if (totalCount === 0) {
    throw new Error("Không tìm thấy mã linh kiện hợp lệ nào trong file JSON.");
  }
  return catalog;
}

export function flattenPcPriceCatalog(
  catalog: PcPriceCatalog = DEFAULT_PC_PRICE_CATALOG,
): PcReferenceItem[] {
  const items: PcReferenceItem[] = [];

  catalog.components.cpu.forEach((cpu, idx) => {
    const tray = cpu.new_tray_price_range;
    const box = cpu.new_box_price_range;
    const combinedNew: PriceRange | null =
      tray && box ? [Math.min(tray[0], box[0]), Math.max(tray[1], box[1])] : (tray ?? box ?? null);
    const newBits: string[] = [];
    if (tray) newBits.push(`Tray ${formatPriceRange(tray)}`);
    if (box) newBits.push(`Box ${formatPriceRange(box)}`);

    items.push({
      id: `cpu-${idx}`,
      group: "cpu",
      groupLabel: PC_GROUP_LABELS.cpu,
      name: prettifyViText(cpu.model),
      shortName: deriveShortName(cpu.model),
      detail: prettifyViText(cpu.specs),
      usedRange: cpu.used_price_range,
      newRange: combinedNew,
      newLabel: newBits.length > 0 ? newBits.join(" · ") : null,
      searchKeyword: deriveSearchKeyword("cpu", cpu.model),
    });
  });

  catalog.components.gpu.forEach((gpu, idx) => {
    items.push({
      id: `gpu-${idx}`,
      group: "gpu",
      groupLabel: PC_GROUP_LABELS.gpu,
      name: prettifyViText(gpu.model),
      shortName: deriveShortName(gpu.model),
      detail: gpu.vram,
      usedRange: gpu.used_price_range,
      newRange: gpu.new_price_range,
      newLabel: gpu.new_price_range ? formatPriceRange(gpu.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("gpu", gpu.model),
    });
  });

  catalog.components.mainboard.forEach((mb, idx) => {
    items.push({
      id: `mainboard-${idx}`,
      group: "mainboard",
      groupLabel: PC_GROUP_LABELS.mainboard,
      name: prettifyViText(mb.model),
      shortName: deriveShortName(mb.model),
      detail: `Socket ${mb.socket}`,
      usedRange: mb.used_price_range,
      newRange: mb.new_price_range,
      newLabel: mb.new_price_range ? formatPriceRange(mb.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("mainboard", mb.model),
    });
  });

  catalog.components.ram_ddr4.forEach((ram, idx) => {
    const title = `RAM DDR4 ${ram.capacity}`;
    items.push({
      id: `ram-${idx}`,
      group: "ram_ddr4",
      groupLabel: PC_GROUP_LABELS.ram_ddr4,
      name: title,
      shortName: `RAM ${ram.capacity.split(" ")[0]} (${ram.speed.replace(/\s+/g, "")})`,
      detail: `Bus ${ram.speed}`,
      usedRange: ram.used_price_range,
      newRange: ram.new_price_range,
      newLabel: ram.new_price_range ? formatPriceRange(ram.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("ram_ddr4", ram.capacity),
    });
  });

  catalog.components.storage.forEach((st, idx) => {
    items.push({
      id: `storage-${idx}`,
      group: "storage",
      groupLabel: PC_GROUP_LABELS.storage,
      name: prettifyViText(st.model),
      shortName: deriveShortName(st.model),
      detail: st.interface,
      usedRange: st.used_price_range,
      newRange: st.new_price_range,
      newLabel: st.new_price_range ? formatPriceRange(st.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("storage", st.model),
    });
  });

  catalog.components.psu.forEach((psu, idx) => {
    items.push({
      id: `psu-${idx}`,
      group: "psu",
      groupLabel: PC_GROUP_LABELS.psu,
      name: prettifyViText(psu.model),
      shortName: deriveShortName(psu.model),
      detail: "Nguồn máy tính",
      usedRange: psu.used_price_range,
      newRange: psu.new_price_range,
      newLabel: psu.new_price_range ? formatPriceRange(psu.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("psu", psu.model),
    });
  });

  catalog.components.cooling_and_case.forEach((cc, idx) => {
    items.push({
      id: `cooling-case-${idx}`,
      group: "cooling_and_case",
      groupLabel: PC_GROUP_LABELS.cooling_and_case,
      name: prettifyViText(cc.model),
      shortName: deriveShortName(cc.model),
      detail: "Tản nhiệt & Vỏ máy",
      usedRange: cc.used_price_range,
      newRange: cc.new_price_range,
      newLabel: cc.new_price_range ? formatPriceRange(cc.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("cooling_and_case", cc.model),
    });
  });

  return items;
}

const LAPTOP_RE =
  /\b(laptop|macbook|thinkpad|ideapad|vivobook|zenbook|inspiron|latitude|tuf\s*dash|tuf\s*gaming\s*[fa]1[567]|rog\s*strix|rog\s*zephyrus|nitro\s*5|nitro\s*v|legion\s*5|victus|pavilion|omen\s*1[567]|predator\s*helios|surface\s*pro|surface\s*laptop)\b/iu;

function matchCpuItem(text: string, items: PcReferenceItem[]): PcReferenceItem | null {
  const cpus = items.filter((i) => i.group === "cpu");
  // Sort longer model tokens first so e.g. 5500GT matches before 5500
  const candidates = [...cpus].sort((a, b) => b.name.length - a.name.length);
  for (const item of candidates) {
    const intel = item.name.match(/i([3579])-(\d{4,5}[a-z]*)/i);
    if (intel) {
      const tier = intel[1];
      const code = intel[2];
      // Match `i5-12400F`, `i5 12400f`, or standalone `12400F`
      const baseNum = code.replace(/[a-z]+$/i, "");
      const suffix = code.slice(baseNum.length);
      const re = suffix
        ? new RegExp(`(?:i${tier}\\s*-?\\s*)?\\b${baseNum}${suffix}?\\b(?![0-9])`, "i")
        : new RegExp(`(?:i${tier}\\s*-?\\s*)\\b${baseNum}\\b`, "i");
      // Avoid matching `i5-12400` without F if text explicitly says `12400` iGPU? Wait: 12400 & 12400F share close used range,
      // but let's avoid matching `12400H` (laptop mobile CPU)!
      const mobileRe = new RegExp(`\\b${baseNum}(?:h|hx|hk|u|p)\\b`, "i");
      if (mobileRe.test(text)) continue;
      if (re.test(text)) return item;
    }

    const ryzen = item.name.match(/Ryzen\s+([3579])\s+(\d{4})([a-z0-9]*)/i);
    if (ryzen) {
      const tier = ryzen[1];
      const num = ryzen[2];
      const suffix = ryzen[3];
      const mobileRe = new RegExp(`\\b${num}(?:h|hs|hx|u)\\b`, "i");
      if (mobileRe.test(text)) continue;
      if (suffix) {
        const re = new RegExp(
          `(?:ryzen\\s*${tier}\\s*|r${tier}\\s*-?\\s*)?\\b${num}\\s*${suffix}\\b`,
          "i",
        );
        if (re.test(text)) return item;
      } else {
        // Plain e.g. Ryzen 5 5500: ensure not followed by GT/X/G/U/H
        const re = new RegExp(
          `(?:ryzen\\s*${tier}\\s*|r${tier}\\s*-?\\s*)?\\b${num}\\b(?!\\s*(?:gt|x|g|x3d|u|h|hs|xt)\\b)`,
          "i",
        );
        if (re.test(text) && /\b(ryzen|r[3579]|am4|a520|b450|b550|cpu|chip)\b/i.test(text))
          return item;
      }
    }
  }
  return null;
}

function matchGpuItem(text: string, items: PcReferenceItem[]): PcReferenceItem | null {
  const gpus = items.filter((i) => i.group === "gpu");
  // Check Ti / Super / XT variants BEFORE base models
  const ordered = [...gpus].sort((a, b) => {
    const aVariant = /\b(Ti|Super|XT|XTX)\b/i.test(a.name) ? 1 : 0;
    const bVariant = /\b(Ti|Super|XT|XTX)\b/i.test(b.name) ? 1 : 0;
    if (aVariant !== bVariant) return bVariant - aVariant;
    return b.name.length - a.name.length;
  });

  for (const item of ordered) {
    if (/1660\s*Super\s*\/\s*1660\s*Ti/i.test(item.name)) {
      if (/\b(?:gtx\s*)?1660\s*(?:super|ti|s)\b/i.test(text)) return item;
      continue;
    }
    const m = item.name.match(/\b(RTX|GTX|RX)\s*(\d{3,4})(?:\s*(Ti|Super|XT))?/i);
    if (!m) continue;
    const prefix = m[1];
    const num = m[2];
    const variant = m[3];

    if (variant) {
      const varPattern = variant.toLowerCase() === "super" ? "(?:super|s)" : variant.toLowerCase();
      const re = new RegExp(`\\b(?:${prefix}\\s*)?${num}\\s*${varPattern}\\b`, "i");
      if (re.test(text)) return item;
    } else {
      // Base model (e.g. RTX 3060, RTX 2060, RX 6600): ensure NOT followed by Ti / Super / XT / S
      const re = new RegExp(`\\b${prefix}\\s*${num}\\b(?!\\s*(?:ti|super|xt|xtx|gre|s)\\b)`, "i");
      if (re.test(text)) return item;
    }
  }
  return null;
}

function matchMainboardItem(text: string, items: PcReferenceItem[]): PcReferenceItem | null {
  const boards = items.filter((i) => i.group === "mainboard");
  const findBoard = (re: RegExp) => boards.find((b) => re.test(b.name)) ?? null;

  if (/\btuf\b[^.\n]{0,20}\bb760/i.test(text) || /\bb760m?-e\b/i.test(text)) {
    return findBoard(/TUF.*B760/i);
  }
  if (/\bb760m?\b/i.test(text)) {
    return findBoard(/B760M.*Ph[oổ]\s*th[oô]ng/i) ?? findBoard(/B760/i);
  }
  if (/\bh610m?\b/i.test(text)) {
    return findBoard(/H610/i);
  }
  if (/\ba520m?\/ac\b/i.test(text) || /\ba520m?\b[^.\n]{0,16}\bwifi\b/i.test(text)) {
    return findBoard(/A520M\/AC/i) ?? findBoard(/A520/i);
  }
  if (/\ba520m?\b/i.test(text)) {
    return findBoard(/^A520M/i) ?? findBoard(/A520/i);
  }
  if (/\bb550m?\b/i.test(text)) {
    return findBoard(/B550/i);
  }
  if (/\bx570\b/i.test(text)) {
    return findBoard(/X570/i);
  }
  return null;
}

function matchRamItem(
  text: string,
  ramCell: string,
  items: PcReferenceItem[],
): PcReferenceItem | null {
  if (/\bddr5\b/i.test(text)) return null;
  const rams = items.filter((i) => i.group === "ram_ddr4");
  let gb = 0;
  const cellMatch = ramCell.match(/^(\d+)\s*GB$/i);
  if (cellMatch) {
    gb = Number(cellMatch[1]);
  } else {
    const labeled =
      text.match(/\bram\s*(?:ddr4\s*)?[:-]?\s*(\d{1,2})\s*g(?:b)?\b/i) ??
      text.match(/\b(\d{1,2})\s*g(?:b)?\s*ddr4\b/i);
    if (labeled) gb = Number(labeled[1]);
  }

  if (gb === 8) return rams.find((r) => /\b8GB\b/i.test(r.name)) ?? null;
  if (gb === 16) {
    if (/\b2666\s*mhz\b|\bbus\s*2666\b/i.test(text)) {
      return rams.find((r) => /\b16GB\b/i.test(r.name) && /2666/.test(r.detail)) ?? null;
    }
    return (
      rams.find((r) => /\b16GB\b/i.test(r.name) && /3200/.test(r.detail)) ??
      rams.find((r) => /\b16GB\b/i.test(r.name)) ??
      null
    );
  }
  if (gb === 32) return rams.find((r) => /\b32GB\b/i.test(r.name)) ?? null;
  return null;
}

function matchStorageItem(
  text: string,
  storageCell: string,
  items: PcReferenceItem[],
): PcReferenceItem[] {
  const storages = items.filter((i) => i.group === "storage");
  const combined = `${storageCell} ${text}`;
  const out: PcReferenceItem[] = [];

  const isNvme = /\b(nvme|m\.?2|nm620|970\s*evo|nv2|nv3|nq710|sn570|sn580|gen\s*[34])\b/i.test(
    combined,
  );
  const isGen4 = /\b(gen\s*4|pcie\s*4|nv3|nq710|sn580|980\s*pro|990\s*pro)\b/i.test(combined);

  if (/\b(500|512)\s*g(?:b)?\b/i.test(combined) && /\b(ssd|nvme|m\.?2)\b/i.test(combined)) {
    const hit = isGen4
      ? storages.find((s) => /500GB.*Gen 4/i.test(s.name))
      : (storages.find((s) => /500GB.*Gen 3/i.test(s.name)) ??
        storages.find((s) => /500GB/i.test(s.name)));
    if (hit) out.push(hit);
  } else if (
    /\b(240|250|256)\s*g(?:b)?\b/i.test(combined) &&
    /\b(ssd|nvme|m\.?2)\b/i.test(combined)
  ) {
    const hit = isNvme
      ? storages.find((s) => /NVMe.*250GB/i.test(s.name))
      : storages.find((s) => /SATA.*240GB/i.test(s.name));
    if (hit) out.push(hit);
  }

  if (
    /\bhdd\b[^.\n]{0,16}\b2\s*tb\b|\b2\s*tb\b[^.\n]{0,12}\bhdd\b|\bbarracuda\s*2\s*tb\b/i.test(
      combined,
    )
  ) {
    const hdd = storages.find((s) => /HDD.*2TB/i.test(s.name));
    if (hdd && !out.includes(hdd)) out.push(hdd);
  }

  return out;
}

function matchPsuItem(
  text: string,
  psuCell: string,
  items: PcReferenceItem[],
): PcReferenceItem | null {
  const psus = items.filter((i) => i.group === "psu");
  let watts = 0;
  const cellM = psuCell.match(/(\d{3,4})\s*W/i);
  if (cellM) {
    watts = Number(cellM[1]);
  } else {
    const m = text.match(/(?:nguồn|nguon|psu|cst)[^.\n]{0,20}?(\d{3})\s*w\b/i);
    if (m) watts = Number(m[1]);
  }
  if (watts >= 700 && watts <= 850) return psus.find((p) => /750W/i.test(p.name)) ?? null;
  if (watts >= 600 && watts < 700) return psus.find((p) => /600W/i.test(p.name)) ?? null;
  if (watts >= 450 && watts < 600) return psus.find((p) => /500W/i.test(p.name)) ?? null;
  return null;
}

function matchCoolingAndCaseItems(text: string, items: PcReferenceItem[]): PcReferenceItem[] {
  const list = items.filter((i) => i.group === "cooling_and_case");
  const out: PcReferenceItem[] = [];

  if (/\baio\s*240\b|\btản\s*nước\s*240\b|\bid-?cooling\s*240\b/i.test(text)) {
    const aio = list.find((c) => /AIO\s*240/i.test(c.name));
    if (aio) out.push(aio);
  } else if (/\b(cr-?1000|cr-?1200|cr-?1400|ag400|ak400|tản\s*khí|tản\s*tháp)\b/i.test(text)) {
    const air = list.find((c) => /CR1000/i.test(c.name));
    if (air) out.push(air);
  }

  if (
    /\b(vỏ\s*case|case\s*bể\s*cá|bể\s*cá|xigmatek|aqual|mik\s*h2|\d\s*fan\s*led|\d\s*fan\s*argb|\d\s*fan\s*rgb)\b/i.test(
      text,
    )
  ) {
    const pcCase = list.find((c) => /case\s*gaming/i.test(c.name));
    if (pcCase) out.push(pcCase);
  }

  return out;
}

/**
 * Match a scraped listing row against the PC hardware reference catalog and
 * compute estimated used/new price ranges for the detected parts.
 */
export function estimateRowPcReference(
  row: HarvestRow,
  catalog: PcPriceCatalog = DEFAULT_PC_PRICE_CATALOG,
): RowPcReferenceEstimate | null {
  if (row.id.startsWith("pc-ref-")) return null;
  // Skip rows that already carry vehicle or real-estate fields
  if (row.cells.odoKm != null || row.cells.areaM2 != null || row.cells.mobileCapacity) {
    return null;
  }

  const title = String(row.cells.title ?? row.cells.name ?? "");
  const body = String(row.cells.body ?? row.cells.text ?? row.cells.description ?? "");
  const fullText = `${title}\n${body}`.trim();
  if (!fullText || LAPTOP_RE.test(fullText)) return null;

  const items = flattenPcPriceCatalog(catalog);
  const matchedParts: MatchedPcPart[] = [];
  const pushPart = (item: PcReferenceItem | null) => {
    if (!item) return;
    matchedParts.push({ group: item.group, groupLabel: item.groupLabel, item });
  };

  pushPart(matchCpuItem(`${row.cells.cpu ?? ""} ${fullText}`, items));
  pushPart(matchGpuItem(`${row.cells.vga ?? ""} ${fullText}`, items));
  pushPart(matchMainboardItem(fullText, items));
  pushPart(matchRamItem(fullText, String(row.cells.ram ?? ""), items));
  for (const st of matchStorageItem(fullText, String(row.cells.storage ?? ""), items)) pushPart(st);
  pushPart(matchPsuItem(fullText, String(row.cells.psu ?? ""), items));
  for (const cc of matchCoolingAndCaseItems(fullText, items)) pushPart(cc);

  if (matchedParts.length === 0) return null;

  let usedLow = 0;
  let usedHigh = 0;
  let newLow = 0;
  let newHigh = 0;
  let allHaveNew = true;

  for (const { item } of matchedParts) {
    usedLow += item.usedRange[0];
    usedHigh += item.usedRange[1];
    if (item.newRange) {
      newLow += item.newRange[0];
      newHigh += item.newRange[1];
    } else {
      allHaveNew = false;
    }
  }

  const usedRange: PriceRange = [usedLow, usedHigh];
  const newRange: PriceRange | null = allHaveNew ? [newLow, newHigh] : null;
  const hasMonitorBundle =
    Boolean(row.cells.screen) ||
    /\b(full\s*bộ\s*kèm\s*màn|kèm\s*màn|tặng\s*màn|màn\s*hình\s*2[247]\b)/iu.test(fullText);

  const isFullPcListing =
    matchedParts.length >= 2 ||
    /\b(thùng\s*pc|bộ\s*pc|dàn\s*pc|case\s*pc|pc\s*gaming|máy\s*tính\s*bàn)\b/iu.test(title);

  const price = typeof row.cells.price === "number" && row.cells.price > 0 ? row.cells.price : null;
  // Price comparison is meaningful when either it's a single component sale (1 part, not a full PC title)
  // or a PC build with at least 4 matched components and no unpriced monitor bundle.
  const canCompareDirectly =
    price != null &&
    !hasMonitorBundle &&
    ((!isFullPcListing && matchedParts.length === 1) ||
      (isFullPcListing && matchedParts.length >= 4));

  let priceStatus: RowPcReferenceEstimate["priceStatus"] = "partial";
  if (canCompareDirectly && price != null) {
    if (price < usedLow * 0.95) priceStatus = "below-ref";
    else if (price > usedHigh * 1.12) priceStatus = "above-ref";
    else priceStatus = "within-ref";
  }

  const rangeText = formatPriceRange(usedRange);
  const badgeLabel =
    matchedParts.length === 1
      ? `TK cũ: ${rangeText}`
      : `TK ${matchedParts.length} LK cũ: ${rangeText}${hasMonitorBundle ? " (+màn)" : ""}`;

  const breakdownLines = matchedParts.map(
    ({ groupLabel, item }) =>
      `• ${groupLabel}: ${item.shortName} (${formatPriceRange(item.usedRange)})`,
  );
  if (hasMonitorBundle) {
    breakdownLines.push(
      "• Lưu ý: Tin rao có kèm màn hình (chưa cộng trong tổng linh kiện thùng máy).",
    );
  }
  const tooltip = [
    `Tổng giá cũ tham khảo (${catalog.metadata.updated_date}): ${rangeText}`,
    ...breakdownLines,
  ].join("\n");

  return {
    matchedParts,
    usedRange,
    newRange,
    hasMonitorBundle,
    badgeLabel,
    tooltip,
    priceStatus,
  };
}

export const PC_REFERENCE_SHEET_COLUMNS: Column[] = [
  { key: "group", label: "Nhóm", kind: "text" },
  { key: "name", label: "Linh kiện", kind: "text" },
  { key: "detail", label: "Thông số", kind: "text" },
  { key: "price", label: "Giá cũ TB (đ)", kind: "number" },
  { key: "usedRangeText", label: "Khung giá cũ", kind: "text" },
  { key: "newRangeText", label: "Khung giá mới", kind: "text" },
];

/**
 * Convert the PC reference catalog into a `HarvestRow[]` table so the user can
 * filter, sort, or export it to Excel / CSV / Markdown directly in HarvestDesk.
 */
export function catalogToHarvestRows(
  catalog: PcPriceCatalog = DEFAULT_PC_PRICE_CATALOG,
): HarvestRow[] {
  return flattenPcPriceCatalog(catalog).map((item) => ({
    id: `pc-ref-${item.id}`,
    cells: {
      group: item.groupLabel,
      name: item.name,
      title: item.name,
      detail: item.detail,
      price: Math.round((item.usedRange[0] + item.usedRange[1]) / 2),
      usedRangeText: formatPriceRange(item.usedRange),
      newRangeText: item.newLabel ?? "Ngừng bán mới",
    },
  }));
}
