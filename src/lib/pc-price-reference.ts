import type { Column, HarvestRow } from "./columns.ts";
import { formatTrieu } from "./format.ts";

export type PriceRange = [number, number];

export type PcComponentGroupKey =
  "cpu" | "gpu" | "ram_ddr4" | "mainboard" | "storage" | "psu" | "cooling_and_case";

export type PcHardwareTier = "mainstream" | "high-end";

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
    sources?: string[];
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
  tier: PcHardwareTier;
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
  "storage",
  "mainboard",
  "ram_ddr4",
  "psu",
  "cooling_and_case",
];

/**
 * Embedded snapshot from `gia-linh-kien-pc-2026-12-12.json` (updated 13/12/2026 · VN).
 */
export const DEFAULT_PC_PRICE_CATALOG: PcPriceCatalog = {
  metadata: {
    currency: "VND",
    updated_date: "2026-12-13",
    market: "Vietnam (TP.HCM & Hà Nội)",
    sources: [
      "GearVN, MemoryZone, Phong Vũ, KCCShop, Phúc Anh (Giá mới Box chính hãng)",
      "Nguyễn Công PC, Tin Học Ngôi Sao, Hoàng Long Computer (Giá mới Tray & linh kiện ráp máy)",
      "Chợ Tốt, Diễn đàn Voz (f68), Tin Học Anh Phát, Hội nhóm Chợ Linh Kiện PC VN (Giá cũ sang tay / 2nd)",
    ],
    note: "Giá tham chiếu thị trường linh kiện PC để bàn (Desktop) từ phổ thông đến Gaming cao cấp / Flagship tính đến 13/12/2026. Bao gồm khung giá cũ sang tay (tùy ngoại hình & hạn bảo hành hãng còn lại) và giá mới (Tray không quạt / Box chính hãng).",
  },
  components: {
    cpu: [
      {
        model: "Intel Core i5-10400F",
        specs: "6 nhân 12 luồng, Turbo 4.3GHz, 12MB Cache, LGA 1200",
        new_tray_price_range: null,
        new_box_price_range: null,
        used_price_range: [1350000, 1650000],
      },
      {
        model: "Intel Core i5-11400F",
        specs: "6 nhân 12 luồng, Turbo 4.4GHz, 12MB Cache, PCIe 4.0, LGA 1200",
        new_tray_price_range: null,
        new_box_price_range: null,
        used_price_range: [1650000, 2000000],
      },
      {
        model: "Intel Core i3-12100F",
        specs: "4 nhân 8 luồng, Turbo 4.3GHz, 12MB Cache, LGA 1700",
        new_tray_price_range: [1550000, 1850000],
        new_box_price_range: [1950000, 2350000],
        used_price_range: [1100000, 1350000],
      },
      {
        model: "Intel Core i3-13100F",
        specs: "4 nhân 8 luồng, Turbo 4.5GHz, 12MB Cache, LGA 1700",
        new_tray_price_range: [2150000, 2500000],
        new_box_price_range: [2650000, 3100000],
        used_price_range: [1550000, 1850000],
      },
      {
        model: "Intel Core i5-12400F",
        specs: "6 nhân 12 luồng, Turbo 4.4GHz, 18MB Cache, LGA 1700",
        new_tray_price_range: [2650000, 3100000],
        new_box_price_range: [3690000, 4290000],
        used_price_range: [2200000, 2600000],
      },
      {
        model: "Intel Core i5-13400F",
        specs: "10 nhân (6P+4E) 16 luồng, Turbo 4.6GHz, 20MB Cache, LGA 1700",
        new_tray_price_range: [3050000, 3400000],
        new_box_price_range: [4140000, 4590000],
        used_price_range: [2500000, 2850000],
      },
      {
        model: "Intel Core i5-14400F",
        specs: "10 nhân (6P+4E) 16 luồng, Turbo 4.7GHz, 20MB Cache, LGA 1700",
        new_tray_price_range: [2590000, 3100000],
        new_box_price_range: [4500000, 4980000],
        used_price_range: [2300000, 2600000],
      },
      {
        model: "Intel Core i5-12600KF",
        specs: "10 nhân (6P+4E) 16 luồng, Turbo 4.9GHz, 20MB Cache, Mở khóa xung, LGA 1700",
        new_tray_price_range: [3850000, 4400000],
        new_box_price_range: [4600000, 5300000],
        used_price_range: [3100000, 3650000],
      },
      {
        model: "Intel Core i5-13600K / 13600KF",
        specs: "14 nhân (6P+8E) 20 luồng, Turbo 5.1GHz, 24MB Cache, Gaming & Đồ họa, LGA 1700",
        new_tray_price_range: [4900000, 5500000],
        new_box_price_range: [5800000, 6500000],
        used_price_range: [3800000, 4400000],
      },
      {
        model: "Intel Core i5-14600K / 14600KF",
        specs: "14 nhân (6P+8E) 20 luồng, Turbo 5.3GHz, 24MB Cache, Gaming Cao cấp, LGA 1700",
        new_tray_price_range: [5200000, 5800000],
        new_box_price_range: [6100000, 7100000],
        used_price_range: [4100000, 4700000],
      },
      {
        model: "Intel Core i7-12700F",
        specs: "12 nhân (8P+4E) 20 luồng, Turbo 4.9GHz, 25MB Cache, LGA 1700",
        new_tray_price_range: [5200000, 5800000],
        new_box_price_range: [6200000, 6900000],
        used_price_range: [4100000, 4700000],
      },
      {
        model: "Intel Core i7-12700K / 12700KF",
        specs: "12 nhân (8P+4E) 20 luồng, Turbo 5.0GHz, 25MB Cache, Mở khóa xung, LGA 1700",
        new_tray_price_range: [5800000, 6500000],
        new_box_price_range: [6700000, 7500000],
        used_price_range: [4500000, 5300000],
      },
      {
        model: "Intel Core i7-13700K / 13700KF",
        specs: "16 nhân (8P+8E) 24 luồng, Turbo 5.4GHz, 30MB Cache, Gaming & Render, LGA 1700",
        new_tray_price_range: [7600000, 8400000],
        new_box_price_range: [8900000, 10200000],
        used_price_range: [5800000, 6800000],
      },
      {
        model: "Intel Core i7-14700K / 14700KF",
        specs: "20 nhân (8P+12E) 28 luồng, Turbo 5.6GHz, 33MB Cache, High-End Gaming, LGA 1700",
        new_tray_price_range: [8400000, 9200000],
        new_box_price_range: [9600000, 11200000],
        used_price_range: [6500000, 7600000],
      },
      {
        model: "Intel Core i9-13900K / 13900KF",
        specs: "24 nhân (8P+16E) 32 luồng, Turbo 5.8GHz, 36MB Cache, Flagship Gen 13, LGA 1700",
        new_tray_price_range: [10500000, 11800000],
        new_box_price_range: [12200000, 13800000],
        used_price_range: [7800000, 9200000],
      },
      {
        model: "Intel Core i9-14900K / 14900KF",
        specs: "24 nhân (8P+16E) 32 luồng, Turbo 6.0GHz, 36MB Cache, Flagship Gen 14, LGA 1700",
        new_tray_price_range: [11800000, 13000000],
        new_box_price_range: [13300000, 15500000],
        used_price_range: [9000000, 10800000],
      },
      {
        model: "Intel Core Ultra 5 245K",
        specs: "14 nhân (6P+8E) 14 luồng, Turbo 5.2GHz, 24MB Cache, Arrow Lake, LGA 1851",
        new_tray_price_range: [5800000, 6500000],
        new_box_price_range: [6800000, 7600000],
        used_price_range: [4800000, 5500000],
      },
      {
        model: "Intel Core Ultra 7 265K / 265KF",
        specs: "20 nhân (8P+12E) 20 luồng, Turbo 5.5GHz, 30MB Cache, Arrow Lake Cao cấp, LGA 1851",
        new_tray_price_range: [7100000, 8200000],
        new_box_price_range: [8300000, 9500000],
        used_price_range: [6000000, 6900000],
      },
      {
        model: "Intel Core Ultra 9 285K",
        specs: "24 nhân (8P+16E) 24 luồng, Turbo 5.7GHz, 36MB Cache, Flagship Arrow Lake, LGA 1851",
        new_tray_price_range: [13200000, 14500000],
        new_box_price_range: [14900000, 16800000],
        used_price_range: [11200000, 12800000],
      },
      {
        model: "AMD Ryzen 5 3600",
        specs: "6 nhân 12 luồng, Turbo 4.2GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: [1650000, 1950000],
        new_box_price_range: null,
        used_price_range: [1200000, 1550000],
      },
      {
        model: "AMD Ryzen 5 5500",
        specs: "6 nhân 12 luồng, Turbo 4.2GHz, 16MB L3 Cache, PCIe 3.0, AM4",
        new_tray_price_range: [2190000, 2550000],
        new_box_price_range: [2550000, 2920000],
        used_price_range: [1700000, 1950000],
      },
      {
        model: "AMD Ryzen 5 5500GT",
        specs: "6 nhân 12 luồng, Turbo 4.4GHz, 16MB L3 Cache, Radeon Graphics, PCIe 3.0, AM4",
        new_tray_price_range: [2790000, 3290000],
        new_box_price_range: [3500000, 3990000],
        used_price_range: [2000000, 2350000],
      },
      {
        model: "AMD Ryzen 5 5600G",
        specs: "6 nhân 12 luồng, Turbo 4.4GHz, 16MB L3 Cache, Radeon Vega 7, PCIe 3.0, AM4",
        new_tray_price_range: [2650000, 3000000],
        new_box_price_range: [3200000, 3600000],
        used_price_range: [1800000, 2100000],
      },
      {
        model: "AMD Ryzen 5 5600",
        specs: "6 nhân 12 luồng, Turbo 4.4GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: [2200000, 2600000],
        new_box_price_range: [2890000, 3350000],
        used_price_range: [1750000, 2100000],
      },
      {
        model: "AMD Ryzen 5 5600X",
        specs: "6 nhân 12 luồng, Turbo 4.6GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: [2890000, 3490000],
        new_box_price_range: [3900000, 4600000],
        used_price_range: [2200000, 2550000],
      },
      {
        model: "AMD Ryzen 7 3700X",
        specs: "8 nhân 16 luồng, Turbo 4.4GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: null,
        new_box_price_range: null,
        used_price_range: [2000000, 2500000],
      },
      {
        model: "AMD Ryzen 7 5700X",
        specs: "8 nhân 16 luồng, Turbo 4.6GHz, 32MB L3 Cache, PCIe 4.0, AM4",
        new_tray_price_range: [2950000, 3450000],
        new_box_price_range: [3950000, 4500000],
        used_price_range: [2400000, 2850000],
      },
      {
        model: "AMD Ryzen 7 5700X3D",
        specs: "8 nhân 16 luồng, Turbo 4.1GHz, 96MB 3D V-Cache, Chuyên Gaming AM4",
        new_tray_price_range: [4500000, 5100000],
        new_box_price_range: [5300000, 5900000],
        used_price_range: [3800000, 4350000],
      },
      {
        model: "AMD Ryzen 7 5800X3D",
        specs: "8 nhân 16 luồng, Turbo 4.5GHz, 96MB 3D V-Cache, Flagship Gaming AM4",
        new_tray_price_range: null,
        new_box_price_range: null,
        used_price_range: [5200000, 6200000],
      },
      {
        model: "AMD Ryzen 5 7500F",
        specs: "6 nhân 12 luồng, Turbo 5.0GHz, 32MB L3 Cache, PCIe 5.0, AM5",
        new_tray_price_range: [3350000, 3800000],
        new_box_price_range: null,
        used_price_range: [2800000, 3200000],
      },
      {
        model: "AMD Ryzen 5 7600 / 7600X",
        specs: "6 nhân 12 luồng, Turbo 5.1–5.3GHz, 32MB L3 Cache, Radeon iGPU, AM5",
        new_tray_price_range: [4200000, 4800000],
        new_box_price_range: [4900000, 5600000],
        used_price_range: [3500000, 4100000],
      },
      {
        model: "AMD Ryzen 7 7700 / 7700X",
        specs: "8 nhân 16 luồng, Turbo 5.3–5.4GHz, 32MB L3 Cache, Gaming & Đa nhiệm, AM5",
        new_tray_price_range: [5200000, 6100000],
        new_box_price_range: [6800000, 7900000],
        used_price_range: [4400000, 5200000],
      },
      {
        model: "AMD Ryzen 7 9700X",
        specs: "8 nhân 16 luồng, Zen 5 Turbo 5.5GHz, 32MB L3 Cache, 65W Mát mẻ, AM5",
        new_tray_price_range: [7400000, 8200000],
        new_box_price_range: [8600000, 9600000],
        used_price_range: [6300000, 7100000],
      },
      {
        model: "AMD Ryzen 7 7800X3D",
        specs: "8 nhân 16 luồng, Turbo 5.0GHz, 96MB 3D V-Cache, Vua Gaming Cao cấp AM5",
        new_tray_price_range: [7400000, 8300000],
        new_box_price_range: [8600000, 9800000],
        used_price_range: [6500000, 7300000],
      },
      {
        model: "AMD Ryzen 7 9800X3D",
        specs: "8 nhân 16 luồng, Zen 5 Turbo 5.2GHz, 96MB 3D V-Cache Gen 2, Top 1 Gaming AM5",
        new_tray_price_range: [11400000, 12400000],
        new_box_price_range: [12800000, 13900000],
        used_price_range: [9800000, 11000000],
      },
      {
        model: "AMD Ryzen 9 7950X3D",
        specs:
          "16 nhân 32 luồng, Turbo 5.7GHz, 128MB 3D V-Cache, Flagship Gaming & Workstation AM5",
        new_tray_price_range: [12500000, 13800000],
        new_box_price_range: [14500000, 16200000],
        used_price_range: [10500000, 12000000],
      },
      {
        model: "AMD Ryzen 9 9950X",
        specs: "16 nhân 32 luồng, Zen 5 Turbo 5.7GHz, 64MB L3 Cache, Flagship Đa nhiệm AM5",
        new_tray_price_range: [13500000, 14600000],
        new_box_price_range: [14900000, 16500000],
        used_price_range: [11500000, 12800000],
      },
      {
        model: "AMD Ryzen 9 9950X3D",
        specs:
          "16 nhân 32 luồng, Zen 5 Turbo 5.7GHz, 128MB 3D V-Cache Gen 2, Đỉnh cao Gaming & Đồ họa AM5",
        new_tray_price_range: [16500000, 17900000],
        new_box_price_range: [18500000, 20500000],
        used_price_range: [14500000, 16200000],
      },
    ],
    gpu: [
      {
        model: "AMD Radeon RX 580 8GB",
        vram: "8GB GDDR5 (256-bit)",
        new_price_range: null,
        used_price_range: [1100000, 1600000],
      },
      {
        model: "NVIDIA GTX 1060 6GB",
        vram: "6GB GDDR5 (192-bit)",
        new_price_range: null,
        used_price_range: [1500000, 1900000],
      },
      {
        model: "NVIDIA GTX 1650 4GB",
        vram: "4GB GDDR6 (128-bit)",
        new_price_range: [3200000, 3850000],
        used_price_range: [1800000, 2200000],
      },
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
        model: "NVIDIA RTX 3050 8GB",
        vram: "8GB GDDR6 (128-bit)",
        new_price_range: [5500000, 6500000],
        used_price_range: [3900000, 4500000],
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
        model: "AMD Radeon RX 6650 XT 8GB",
        vram: "8GB GDDR6 (128-bit)",
        new_price_range: null,
        used_price_range: [4800000, 5400000],
      },
      {
        model: "AMD Radeon RX 7600 8GB",
        vram: "8GB GDDR6 (128-bit, RDNA 3)",
        new_price_range: [7200000, 8400000],
        used_price_range: [4800000, 5600000],
      },
      {
        model: "Intel Arc B580 12GB",
        vram: "12GB GDDR6 (192-bit, Battlemage)",
        new_price_range: [6600000, 7600000],
        used_price_range: [5400000, 6200000],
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
        model: "NVIDIA RTX 3070 Ti 8GB",
        vram: "8GB GDDR6X (256-bit)",
        new_price_range: null,
        used_price_range: [6800000, 8200000],
      },
      {
        model: "NVIDIA RTX 4060 8GB",
        vram: "8GB GDDR6 (128-bit)",
        new_price_range: [7800000, 8900000],
        used_price_range: [6500000, 7300000],
      },
      {
        model: "AMD Radeon RX 6800 16GB",
        vram: "16GB GDDR6 (256-bit, Gaming 2K & AI)",
        new_price_range: null,
        used_price_range: [6200000, 7400000],
      },
      {
        model: "NVIDIA RTX 4060 Ti 8GB",
        vram: "8GB GDDR6 (128-bit, DLSS 3)",
        new_price_range: [9500000, 11200000],
        used_price_range: [7400000, 8500000],
      },
      {
        model: "NVIDIA RTX 4060 Ti 16GB",
        vram: "16GB GDDR6 (128-bit, Gaming & AI)",
        new_price_range: [11800000, 13600000],
        used_price_range: [9200000, 10600000],
      },
      {
        model: "AMD Radeon RX 6800 XT 16GB",
        vram: "16GB GDDR6 (256-bit, Gaming 2K Cao cấp)",
        new_price_range: null,
        used_price_range: [8000000, 9600000],
      },
      {
        model: "NVIDIA RTX 3080 10GB / 12GB",
        vram: "10GB–12GB GDDR6X (320/384-bit, Gaming 2K/4K)",
        new_price_range: null,
        used_price_range: [8500000, 10500000],
      },
      {
        model: "AMD Radeon RX 6900 XT 16GB",
        vram: "16GB GDDR6 (256-bit, Flagship RDNA 2)",
        new_price_range: null,
        used_price_range: [9200000, 11000000],
      },
      {
        model: "AMD Radeon RX 7700 XT 12GB",
        vram: "12GB GDDR6 (192-bit, RDNA 3 Gaming 2K)",
        new_price_range: [12200000, 13900000],
        used_price_range: [9000000, 10400000],
      },
      {
        model: "NVIDIA RTX 5060 8GB",
        vram: "8GB GDDR7 (128-bit, Blackwell DLSS 4)",
        new_price_range: [11200000, 13800000],
        used_price_range: [9200000, 10600000],
      },
      {
        model: "NVIDIA RTX 3080 Ti 12GB",
        vram: "12GB GDDR6X (384-bit, High-End 2K/4K)",
        new_price_range: null,
        used_price_range: [10500000, 12500000],
      },
      {
        model: "NVIDIA RTX 5060 Ti 8GB",
        vram: "8GB GDDR7 (128-bit, Blackwell DLSS 4)",
        new_price_range: [13500000, 15500000],
        used_price_range: [11000000, 12500000],
      },
      {
        model: "NVIDIA RTX 4070 12GB",
        vram: "12GB GDDR6X (192-bit, Gaming 2K Chuẩn mực)",
        new_price_range: [14500000, 17200000],
        used_price_range: [11500000, 13200000],
      },
      {
        model: "AMD Radeon RX 7800 XT 16GB",
        vram: "16GB GDDR6 (256-bit, RDNA 3 Gaming 2K)",
        new_price_range: [14500000, 16800000],
        used_price_range: [11400000, 13200000],
      },
      {
        model: "NVIDIA RTX 4070 Super 12GB",
        vram: "12GB GDDR6X (192-bit, High-End 2K Gaming)",
        new_price_range: [16500000, 20200000],
        used_price_range: [13000000, 15000000],
      },
      {
        model: "AMD Radeon RX 7900 GRE 16GB",
        vram: "16GB GDDR6 (256-bit, High-End 2K/4K)",
        new_price_range: [16800000, 19200000],
        used_price_range: [13500000, 15200000],
      },
      {
        model: "AMD Radeon RX 9070 16GB",
        vram: "16GB GDDR6 (256-bit, RDNA 4 FSR 4)",
        new_price_range: [15900000, 18500000],
        used_price_range: [13500000, 15200000],
      },
      {
        model: "NVIDIA RTX 5060 Ti 16GB",
        vram: "16GB GDDR7 (128-bit, Blackwell Gaming & AI)",
        new_price_range: [16500000, 19800000],
        used_price_range: [13800000, 15800000],
      },
      {
        model: "NVIDIA RTX 3090 24GB",
        vram: "24GB GDDR6X (384-bit, Flagship Gen 30 & AI LLM)",
        new_price_range: null,
        used_price_range: [14200000, 16800000],
      },
      {
        model: "NVIDIA RTX 4070 Ti 12GB",
        vram: "12GB GDDR6X (192-bit, High-End 2K/4K)",
        new_price_range: [18900000, 22000000],
        used_price_range: [14800000, 17000000],
      },
      {
        model: "AMD Radeon RX 9070 XT 16GB",
        vram: "16GB GDDR6 (256-bit, RDNA 4 High-End Gaming)",
        new_price_range: [18200000, 22500000],
        used_price_range: [15500000, 17800000],
      },
      {
        model: "NVIDIA RTX 5070 12GB",
        vram: "12GB GDDR7 (192-bit, Blackwell High-End 2K)",
        new_price_range: [18500000, 24500000],
        used_price_range: [15800000, 18500000],
      },
      {
        model: "NVIDIA RTX 4070 Ti Super 16GB",
        vram: "16GB GDDR6X (256-bit, High-End 2K/4K Gaming)",
        new_price_range: [21500000, 25800000],
        used_price_range: [17200000, 19800000],
      },
      {
        model: "AMD Radeon RX 7900 XT 20GB",
        vram: "20GB GDDR6 (320-bit, 4K Gaming RDNA 3)",
        new_price_range: [23500000, 27500000],
        used_price_range: [17800000, 20500000],
      },
      {
        model: "NVIDIA RTX 4080 16GB",
        vram: "16GB GDDR6X (256-bit, 4K Gaming Cao cấp)",
        new_price_range: null,
        used_price_range: [20500000, 23800000],
      },
      {
        model: "AMD Radeon RX 7900 XTX 24GB",
        vram: "24GB GDDR6 (384-bit, Flagship 4K RDNA 3)",
        new_price_range: [27900000, 33500000],
        used_price_range: [21000000, 24500000],
      },
      {
        model: "NVIDIA RTX 5070 Ti 16GB",
        vram: "16GB GDDR7 (256-bit, Blackwell 4K Gaming)",
        new_price_range: [25500000, 32500000],
        used_price_range: [21800000, 25500000],
      },
      {
        model: "NVIDIA RTX 4080 Super 16GB",
        vram: "16GB GDDR6X (256-bit, 4K Gaming Cao cấp)",
        new_price_range: [28500000, 34500000],
        used_price_range: [22500000, 26000000],
      },
      {
        model: "NVIDIA RTX 5080 16GB",
        vram: "16GB GDDR7 (256-bit, Blackwell Flagship 4K)",
        new_price_range: [38500000, 52000000],
        used_price_range: [33000000, 39500000],
      },
      {
        model: "NVIDIA RTX 4090 24GB",
        vram: "24GB GDDR6X (384-bit, Flagship Ada 4K & AI)",
        new_price_range: [46000000, 56000000],
        used_price_range: [33500000, 41000000],
      },
      {
        model: "NVIDIA RTX 5090 32GB",
        vram: "32GB GDDR7 (512-bit, Đỉnh cao Flagship Blackwell)",
        new_price_range: [68000000, 88000000],
        used_price_range: [58000000, 69000000],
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
        model: "B760M DDR4 Phổ thông (Colorful Battle-AX B760M-D Pro / Huananzhi B760M)",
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
        model:
          "Z790 DDR5 Gaming (MSI PRO Z790-P Wifi / ASUS TUF Z790-Plus Wifi / Gigabyte Z790 UD)",
        socket: "LGA 1700",
        new_price_range: [4900000, 6900000],
        used_price_range: [3500000, 4800000],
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
      {
        model:
          "B650M DDR5 Gaming (MSI B650M Gaming Plus Wifi / ASRock B650M Pro RS / ASUS TUF B650M-E)",
        socket: "AM5",
        new_price_range: [3350000, 4450000],
        used_price_range: [2450000, 3250000],
      },
      {
        model: "X670E / X870 DDR5 Cao cấp (ASUS TUF X670E-Plus / Gigabyte X870 Eagle Wifi7)",
        socket: "AM5",
        new_price_range: [6500000, 8900000],
        used_price_range: [4800000, 6600000],
      },
    ],
    storage: [
      {
        model: "SSD SATA 2.5 inch 240GB - 256GB",
        interface: "SATA III (500–550MB/s)",
        new_price_range: [950000, 1200000],
        used_price_range: [450000, 600000],
      },
      {
        model: "SSD SATA 2.5 inch 480GB - 512GB (Kingston A400 / Crucial BX500 / Samsung 870 EVO)",
        interface: "SATA III (500–560MB/s)",
        new_price_range: [1150000, 1650000],
        used_price_range: [550000, 800000],
      },
      {
        model: "SSD SATA 2.5 inch 1TB (Samsung 870 EVO / Crucial MX500 / Kingston)",
        interface: "SATA III (530–560MB/s)",
        new_price_range: [1950000, 2650000],
        used_price_range: [1000000, 1400000],
      },
      {
        model: "SSD NVMe M.2 250GB - 256GB (SSTC / Lexar NM620 / Samsung 970 EVO Plus)",
        interface: "PCIe 3.0 x4",
        new_price_range: [1290000, 1650000],
        used_price_range: [500000, 800000],
      },
      {
        model: "SSD NVMe M.2 500GB - 512GB Gen 3 (SSTC E130 / Biwin NV3500)",
        interface: "PCIe 3.0 x4 (3000–3500MB/s)",
        new_price_range: [2100000, 2650000],
        used_price_range: [850000, 1100000],
      },
      {
        model: "SSD NVMe M.2 1TB Gen 3 (Lexar NM620 / Kingston NV1 / Samsung 970 EVO Plus)",
        interface: "PCIe 3.0 x4 (3300–3500MB/s)",
        new_price_range: [1750000, 2250000],
        used_price_range: [1150000, 1500000],
      },
      {
        model: "SSD NVMe M.2 500GB - 512GB Gen 4 (Kingston NV3 / Lexar NQ710)",
        interface: "PCIe 4.0 x4 (4800–5000MB/s)",
        new_price_range: [2600000, 3290000],
        used_price_range: [950000, 1200000],
      },
      {
        model:
          "SSD NVMe M.2 500GB - 512GB Gen 4 Cao cấp DRAM (Samsung 980 Pro / Kingston KC3000 / WD Black SN850X)",
        interface: "PCIe 4.0 x4 (6900–7000MB/s, DRAM Cache)",
        new_price_range: [1950000, 2450000],
        used_price_range: [1100000, 1450000],
      },
      {
        model: "SSD NVMe M.2 1TB Gen 4 Phổ thông (Kingston NV3 / WD Blue SN580 / Crucial P3 Plus)",
        interface: "PCIe 4.0 x4 (4150–6000MB/s)",
        new_price_range: [1850000, 2350000],
        used_price_range: [1300000, 1650000],
      },
      {
        model: "SSD NVMe M.2 1TB Gen 4 Tốc độ cao (Lexar NM790 / WD Black SN770 / Acer GM7)",
        interface: "PCIe 4.0 x4 (5150–7400MB/s, Gaming HMB)",
        new_price_range: [2150000, 2650000],
        used_price_range: [1500000, 1850000],
      },
      {
        model:
          "SSD NVMe M.2 1TB Gen 4 Cao cấp DRAM (Kingston KC3000 / Samsung 980 Pro / WD Black SN850X)",
        interface: "PCIe 4.0 x4 (7000–7300MB/s, DRAM Cache)",
        new_price_range: [2450000, 3250000],
        used_price_range: [1650000, 2200000],
      },
      {
        model: "SSD NVMe M.2 1TB Gen 4 Flagship (Samsung 990 Pro)",
        interface: "PCIe 4.0 x4 (7450MB/s, DRAM Flagship)",
        new_price_range: [3050000, 3850000],
        used_price_range: [2200000, 2800000],
      },
      {
        model: "SSD NVMe M.2 2TB Gen 4 Gaming (Kingston NV3 / Lexar NM790 / WD SN580)",
        interface: "PCIe 4.0 x4 (6000–7400MB/s)",
        new_price_range: [3350000, 4450000],
        used_price_range: [2500000, 3250000],
      },
      {
        model:
          "SSD NVMe M.2 2TB Gen 4 Cao cấp DRAM (Kingston KC3000 / WD Black SN850X / Samsung 980 Pro)",
        interface: "PCIe 4.0 x4 (7000–7300MB/s, DRAM Cache)",
        new_price_range: [4300000, 5500000],
        used_price_range: [3100000, 4100000],
      },
      {
        model: "SSD NVMe M.2 2TB Gen 4 Flagship (Samsung 990 Pro)",
        interface: "PCIe 4.0 x4 (7450MB/s, DRAM Flagship)",
        new_price_range: [5200000, 6500000],
        used_price_range: [4300000, 5400000],
      },
      {
        model:
          "SSD NVMe M.2 4TB Gen 4 Gaming & Workstation (Lexar NM790 / Kingston KC3000 / Samsung 990 Pro)",
        interface: "PCIe 4.0 x4 (7000–7450MB/s)",
        new_price_range: [7800000, 12200000],
        used_price_range: [6000000, 9000000],
      },
      {
        model:
          "SSD NVMe M.2 1TB Gen 5 Siêu tốc (Crucial T700 / Kingston Fury Renegade G5 / MSI Spatium M580)",
        interface: "PCIe 5.0 x4 (12000–14500MB/s, Heatsink)",
        new_price_range: [4500000, 6000000],
        used_price_range: [3400000, 4400000],
      },
      {
        model:
          "SSD NVMe M.2 2TB Gen 5 Siêu tốc (Crucial T705 / MSI Spatium M580 / Corsair MP700 Pro)",
        interface: "PCIe 5.0 x4 (12400–14500MB/s, Heatsink)",
        new_price_range: [7600000, 10500000],
        used_price_range: [5800000, 7800000],
      },
      {
        model: "HDD 3.5 inch 1TB (WD Blue / Seagate Barracuda)",
        interface: "SATA III 7200RPM",
        new_price_range: [1150000, 1400000],
        used_price_range: [350000, 500000],
      },
      {
        model: "HDD 3.5 inch 2TB (Seagate Barracuda)",
        interface: "SATA III 7200RPM",
        new_price_range: [1550000, 1850000],
        used_price_range: [600000, 800000],
      },
    ],
    psu: [
      {
        model: "Nguồn 500W - 550W phổ thông (Jetek 550W / Segotep 550W / MSI MAG A500N-H)",
        new_price_range: [650000, 950000],
        used_price_range: [350000, 550000],
      },
      {
        model: "Nguồn 600W - 650W 80 Plus (MIK C650B / FSP 600W / Corsair CV650 / MSI MAG A650BN)",
        new_price_range: [1050000, 1350000],
        used_price_range: [550000, 950000],
      },
      {
        model: "Nguồn 750W (Antec Atom V750 / Deepcool PK750D 80 Plus Bronze)",
        new_price_range: [1250000, 1690000],
        used_price_range: [800000, 1150000],
      },
      {
        model:
          "Nguồn 850W 80 Plus Gold ATX 3.0 / PCIe 5.0 (Corsair RM850e / MSI MAG A850GL / SuperFlower)",
        new_price_range: [2450000, 3350000],
        used_price_range: [1650000, 2250000],
      },
      {
        model:
          "Nguồn 1000W - 1200W 80 Plus Gold/Platinum ATX 3.0 (Corsair RM1000e / Seasonic GX-1000 / ASUS TUF)",
        new_price_range: [3800000, 5600000],
        used_price_range: [2600000, 3800000],
      },
    ],
    cooling_and_case: [
      {
        model: "Tản nhiệt khí tháp đơn (Jonsbo CR1000/CR1200/CR1400 / Deepcool AG400 / Centaur)",
        new_price_range: [250000, 490000],
        used_price_range: [150000, 300000],
      },
      {
        model:
          "Tản nhiệt khí tháp đôi cao cấp (Thermalright Peerless Assassin 120 SE / Phantom Spirit / AK620)",
        new_price_range: [750000, 1450000],
        used_price_range: [480000, 900000],
      },
      {
        model: "Tản nhiệt nước AIO 240mm (Cooler Master / ID-Cooling 240 ARGB)",
        new_price_range: [1150000, 1550000],
        used_price_range: [500000, 750000],
      },
      {
        model:
          "Tản nhiệt nước AIO 360mm Gaming (Thermalright Frozen Notte 360 / Deepcool LT720 / Lian Li)",
        new_price_range: [1750000, 3600000],
        used_price_range: [1100000, 2200000],
      },
      {
        model: "Vỏ case gaming kèm 3-5 fan LED (Xigmatek / VSP Aqual X3 / MIK H2 / Bể cá SAMA)",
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
    .replace(
      /^(NVIDIA|AMD Radeon|Intel(?!\s+Core\s+Ultra)\s+Core|Intel(?!\s+Core\s+Ultra)|AMD)\s+/i,
      "",
    )
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
}

function classifyHardwareTier(
  group: PcComponentGroupKey,
  name: string,
  usedRange: PriceRange,
): PcHardwareTier {
  if (group === "cpu") {
    return usedRange[1] >= 4_000_000 || /\b(X3D|Core\s+Ultra|i[79]-|1[34]600K)\b/i.test(name)
      ? "high-end"
      : "mainstream";
  }
  if (group === "gpu") {
    return usedRange[1] >= 8_500_000 ||
      /\b(4060\s*Ti\s*16GB|5060|4070|4080|4090|5070|5080|5090|6800\s*XT|6900\s*XT|7700\s*XT|7800\s*XT|7900|9070|3080|3090)\b/i.test(
        name,
      )
      ? "high-end"
      : "mainstream";
  }
  if (group === "storage") {
    return /\b(Gen\s*5|990\s*Pro|Cao\s*cấp\s*DRAM|4TB|2TB)\b/i.test(name)
      ? "high-end"
      : "mainstream";
  }
  if (group === "mainboard") {
    return /\b(Z790|X570|B650|X670|X870)\b/i.test(name) ? "high-end" : "mainstream";
  }
  if (group === "ram_ddr4") {
    return /\b32GB\b/i.test(name) ? "high-end" : "mainstream";
  }
  if (group === "psu") {
    return /\b(850W|1000W)\b/i.test(name) ? "high-end" : "mainstream";
  }
  if (group === "cooling_and_case") {
    return /\b(tháp\s*đôi|AIO\s*360)\b/i.test(name) ? "high-end" : "mainstream";
  }
  return "mainstream";
}

function deriveSearchKeyword(group: PcComponentGroupKey, rawName: string): string {
  if (group === "cpu") {
    const ultra = rawName.match(/Core\s+Ultra\s+[579]\s+\d{3}[a-z]*/i);
    if (ultra) return ultra[0];
    const intel = rawName.match(/i[3579]-\d{4,5}[a-z]*/i);
    if (intel) return intel[0];
    const ryzen = rawName.match(/Ryzen\s+[3579]\s+\d{4}[a-z0-9]*/i);
    if (ryzen) return ryzen[0];
  }
  if (group === "gpu") {
    const arc = rawName.match(/Arc\s*[AB]\d{3}/i);
    if (arc) return arc[0];
    const gpu = rawName.match(
      /(?:RTX|GTX|RX)\s*\d{3,4}(?:\s*Ti\s*Super|\s*(?:Ti|Super|XTX|XT|GRE))?/i,
    );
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
    const chip = rawName.match(/\b(H610M?|B760M?|Z790|A520M?|B550M?|X570|B650M?|X670E?|X870)\b/i);
    if (chip) return `Main ${chip[1]}`;
  }
  if (group === "storage") {
    if (/HDD.*2TB/i.test(rawName)) return "HDD 2TB";
    if (/HDD.*1TB/i.test(rawName)) return "HDD 1TB";
    if (/Gen\s*5.*2TB|2TB.*Gen\s*5/i.test(rawName)) return "SSD Gen 5 2TB";
    if (/Gen\s*5.*1TB|1TB.*Gen\s*5/i.test(rawName)) return "SSD Gen 5 1TB";
    if (/990\s*Pro/i.test(rawName) && /2TB/i.test(rawName)) return "Samsung 990 Pro 2TB";
    if (/990\s*Pro/i.test(rawName) && /1TB/i.test(rawName)) return "Samsung 990 Pro 1TB";
    if (/4TB/i.test(rawName)) return "SSD NVMe 4TB";
    if (/2TB.*DRAM/i.test(rawName)) return "KC3000 2TB";
    if (/2TB/i.test(rawName)) return "SSD NVMe 2TB";
    if (/1TB.*DRAM/i.test(rawName)) return "KC3000 1TB";
    if (/1TB.*NM790/i.test(rawName)) return "Lexar NM790 1TB";
    if (/1TB.*Gen\s*4/i.test(rawName)) return "SSD NVMe 1TB Gen 4";
    if (/1TB.*Gen\s*3/i.test(rawName)) return "SSD NVMe 1TB";
    if (/500GB.*DRAM/i.test(rawName)) return "980 Pro 500GB";
    if (/NVMe.*500GB.*Gen 4/i.test(rawName)) return "NVMe 512GB Gen 4";
    if (/NVMe.*500GB/i.test(rawName)) return "NVMe 512GB";
    if (/NVMe.*250GB/i.test(rawName)) return "NVMe 256GB";
    if (/SATA.*1TB/i.test(rawName)) return "SSD SATA 1TB";
    if (/SATA.*480GB/i.test(rawName)) return "SSD 512GB SATA";
    if (/SATA.*240GB/i.test(rawName)) return "SSD 256GB";
  }
  if (group === "psu") {
    const w = rawName.match(/\b(1000W|850W|750W|650W|550W)\b/i);
    if (w) return `Nguồn ${w[1]}`;
  }
  if (group === "cooling_and_case") {
    if (/AIO\s*360/i.test(rawName)) return "Tản AIO 360";
    if (/AIO\s*240/i.test(rawName)) return "Tản AIO 240";
    if (/Peerless\s*Assassin/i.test(rawName)) return "Thermalright PA120";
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

  const parsedSources = Array.isArray(meta.sources)
    ? meta.sources.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    : undefined;

  const metadata: PcPriceCatalog["metadata"] = {
    currency: typeof meta.currency === "string" ? meta.currency : "VND",
    updated_date: typeof meta.updated_date === "string" ? meta.updated_date : "Chưa rõ ngày",
    market: typeof meta.market === "string" ? meta.market : "Việt Nam",
    ...(parsedSources && parsedSources.length > 0 ? { sources: parsedSources } : {}),
    note: typeof meta.note === "string" ? meta.note : "",
  };

  const catalog: PcPriceCatalog = {
    metadata,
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
    const name = prettifyViText(cpu.model);

    items.push({
      id: `cpu-${idx}`,
      group: "cpu",
      groupLabel: PC_GROUP_LABELS.cpu,
      tier: classifyHardwareTier("cpu", name, cpu.used_price_range),
      name,
      shortName: deriveShortName(cpu.model),
      detail: prettifyViText(cpu.specs),
      usedRange: cpu.used_price_range,
      newRange: combinedNew,
      newLabel: newBits.length > 0 ? newBits.join(" · ") : null,
      searchKeyword: deriveSearchKeyword("cpu", cpu.model),
    });
  });

  catalog.components.gpu.forEach((gpu, idx) => {
    const name = prettifyViText(gpu.model);
    items.push({
      id: `gpu-${idx}`,
      group: "gpu",
      groupLabel: PC_GROUP_LABELS.gpu,
      tier: classifyHardwareTier("gpu", name, gpu.used_price_range),
      name,
      shortName: deriveShortName(gpu.model),
      detail: gpu.vram,
      usedRange: gpu.used_price_range,
      newRange: gpu.new_price_range,
      newLabel: gpu.new_price_range ? formatPriceRange(gpu.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("gpu", gpu.model),
    });
  });

  catalog.components.storage.forEach((st, idx) => {
    const name = prettifyViText(st.model);
    items.push({
      id: `storage-${idx}`,
      group: "storage",
      groupLabel: PC_GROUP_LABELS.storage,
      tier: classifyHardwareTier("storage", name, st.used_price_range),
      name,
      shortName: deriveShortName(st.model),
      detail: st.interface,
      usedRange: st.used_price_range,
      newRange: st.new_price_range,
      newLabel: st.new_price_range ? formatPriceRange(st.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("storage", st.model),
    });
  });

  catalog.components.mainboard.forEach((mb, idx) => {
    const name = prettifyViText(mb.model);
    items.push({
      id: `mainboard-${idx}`,
      group: "mainboard",
      groupLabel: PC_GROUP_LABELS.mainboard,
      tier: classifyHardwareTier("mainboard", name, mb.used_price_range),
      name,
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
      tier: classifyHardwareTier("ram_ddr4", title, ram.used_price_range),
      name: title,
      shortName: `RAM ${ram.capacity.split(" ")[0]} (${ram.speed.replace(/\s+/g, "")})`,
      detail: `Bus ${ram.speed}`,
      usedRange: ram.used_price_range,
      newRange: ram.new_price_range,
      newLabel: ram.new_price_range ? formatPriceRange(ram.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("ram_ddr4", ram.capacity),
    });
  });

  catalog.components.psu.forEach((psu, idx) => {
    const name = prettifyViText(psu.model);
    items.push({
      id: `psu-${idx}`,
      group: "psu",
      groupLabel: PC_GROUP_LABELS.psu,
      tier: classifyHardwareTier("psu", name, psu.used_price_range),
      name,
      shortName: deriveShortName(psu.model),
      detail: "Nguồn máy tính",
      usedRange: psu.used_price_range,
      newRange: psu.new_price_range,
      newLabel: psu.new_price_range ? formatPriceRange(psu.new_price_range) : null,
      searchKeyword: deriveSearchKeyword("psu", psu.model),
    });
  });

  catalog.components.cooling_and_case.forEach((cc, idx) => {
    const name = prettifyViText(cc.model);
    items.push({
      id: `cooling-case-${idx}`,
      group: "cooling_and_case",
      groupLabel: PC_GROUP_LABELS.cooling_and_case,
      tier: classifyHardwareTier("cooling_and_case", name, cc.used_price_range),
      name,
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
  /\b(laptop|macbook|thinkpad|ideapad|vivobook|zenbook|inspiron|latitude|tuf\s*dash|tuf\s*gaming\s*[fa]1[567]|rog\s*strix\s*(?:g1[5678]|scar)|rog\s*zephyrus|nitro\s*5|nitro\s*v|legion\s*5|legion\s*7|victus|pavilion|omen\s*1[567]|predator\s*helios|surface\s*pro|surface\s*laptop)\b/iu;

function matchCpuItem(text: string, items: PcReferenceItem[]): PcReferenceItem | null {
  const cpus = items.filter((i) => i.group === "cpu");
  // Sort longer model names first so e.g. 5700X3D matches before 5700X, 5500GT before 5500, 12700K/KF before 12700F
  const candidates = [...cpus].sort((a, b) => b.name.length - a.name.length);
  for (const item of candidates) {
    // 1. Intel Core Ultra 200S desktop (e.g. Core Ultra 5 245K, Core Ultra 7 265K / 265KF, Core Ultra 9 285K)
    const ultra = item.name.match(/Core\s+Ultra\s+([579])\s+(\d{3})(K|KF)/i);
    if (ultra) {
      const tier = ultra[1];
      const num = ultra[2];
      const mobileUltraRe = new RegExp(`\\b${num}(?:h|hx|hs|u|v)\\b`, "i");
      if (mobileUltraRe.test(text)) continue;
      const re = new RegExp(
        `(?:core\\s*ultra\\s*${tier}\\s*|ultra\\s*${tier}\\s*)?\\b${num}\\s*(?:kf|k)\\b`,
        "i",
      );
      if (re.test(text)) return item;
      continue;
    }

    // 2. Intel Core i3/i5/i7/i9 desktop
    const intel = item.name.match(/i([3579])-(\d{4,5})([a-z]*)/i);
    if (intel) {
      const tier = intel[1];
      const baseNum = intel[2];
      const suffix = intel[3].toLowerCase();
      // Exclude laptop mobile CPUs (12400H, 13700HX, 1365U, 1240P...)
      const mobileRe = new RegExp(`\\b${baseNum}(?:h|hx|hk|u|p|g[147])\\b`, "i");
      if (mobileRe.test(text)) continue;

      if (suffix.startsWith("k")) {
        const re = new RegExp(`(?:i${tier}\\s*-?\\s*)?\\b${baseNum}\\s*(?:kf|ks|k)\\b`, "i");
        if (re.test(text)) return item;
      } else {
        const re = new RegExp(
          `(?:(?:i${tier}\\s*-?\\s*)\\b${baseNum}f?\\b|\\b${baseNum}f\\b)(?!\\s*(?:k|kf|ks)\\b)`,
          "i",
        );
        if (re.test(text)) return item;
      }
      continue;
    }

    // 3. AMD Ryzen desktop (AM4 / AM5, including X3D and combined e.g. 7600 / 7600X)
    const ryzenCombined = item.name.match(/Ryzen\s+([3579])\s+(\d{4})\s*\/\s*\2X\b/i);
    if (ryzenCombined) {
      const tier = ryzenCombined[1];
      const num = ryzenCombined[2];
      const mobileRe = new RegExp(`\\b${num}(?:h|hs|hx|u)\\b`, "i");
      if (mobileRe.test(text)) continue;
      const withX = new RegExp(
        `(?<!\\brx\\s*|\\bradeon\\s*)(?:ryzen\\s*${tier}\\s*|r${tier}\\s*-?\\s*)?\\b${num}\\s*x\\b`,
        "i",
      );
      const plainWithPrefix = new RegExp(
        `(?<!\\brx\\s*|\\bradeon\\s*)(?:ryzen\\s*${tier}\\s*|r${tier}\\s*-?\\s*|cpu\\s+|chip\\s+)\\b${num}\\b(?!\\s*(?:xt|xtx|x3d|gt|g|f|u|h|hs|s|m)\\b)`,
        "i",
      );
      if (withX.test(text) || plainWithPrefix.test(text)) return item;
      continue;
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
          `(?<!\\brx\\s*|\\bradeon\\s*)(?:ryzen\\s*${tier}\\s*|r${tier}\\s*-?\\s*)?\\b${num}\\s*${suffix}\\b`,
          "i",
        );
        if (re.test(text)) return item;
      } else {
        // Plain e.g. Ryzen 5 3600 / 5500 / 5600: ensure not GPU (RX 5500/5600) and not RAM bus speed (Bus 3600 / 3600MHz)
        const re = new RegExp(
          `(?<!\\brx\\s*|\\bradeon\\s*|\\bbus\\s*|\\bddr[45]\\s*)(?:ryzen\\s*${tier}\\s*|r${tier}\\s*-?\\s*)?\\b${num}\\b(?!\\s*(?:gt|x|g|f|x3d|u|h|hs|xt|xtx|mhz|mt\\/s)\\b)`,
          "i",
        );
        if (
          re.test(text) &&
          /\b(ryzen|r[3579]|am4|am5|a320|a520|b450|b550|b650|cpu|chip)\b/i.test(text)
        ) {
          return item;
        }
      }
    }
  }
  return null;
}

function gpuVariantRank(name: string): number {
  if (/\bTi\s+Super\b/i.test(name)) return 3;
  if (/\b(XTX|GRE)\b/i.test(name)) return 2;
  if (/\b(Ti|Super|XT)\b/i.test(name)) return 1;
  return 0;
}

function matchGpuItem(text: string, items: PcReferenceItem[]): PcReferenceItem | null {
  const gpus = items.filter((i) => i.group === "gpu");
  // Check compound variants (Ti Super) -> XTX/GRE -> single variants (Ti/Super/XT) -> base models
  const ordered = [...gpus].sort((a, b) => {
    const rankDiff = gpuVariantRank(b.name) - gpuVariantRank(a.name);
    if (rankDiff !== 0) return rankDiff;
    return b.name.length - a.name.length;
  });

  for (const item of ordered) {
    if (/1660\s*Super\s*\/\s*1660\s*Ti/i.test(item.name)) {
      if (/\b(?:gtx\s*)?1660\s*(?:super|ti|s)\b/i.test(text)) return item;
      continue;
    }

    // Intel Arc desktop GPUs (e.g. Intel Arc B580 12GB)
    const arc = item.name.match(/\bArc\s*([AB]\d{3})\b/i);
    if (arc) {
      const code = arc[1];
      const re = new RegExp(`\\barc\\s*${code}\\b|\\b${code}\\s*12\\s*g`, "i");
      if (re.test(text)) return item;
      continue;
    }

    const m = item.name.match(
      /\b(RTX|GTX|RX)\s*(\d{3,4})(?:\s*(Ti\s+Super|Ti|Super|XTX|XT|GRE))?/i,
    );
    if (!m) continue;
    const prefix = m[1];
    const num = m[2];
    const variant = m[3]?.replace(/\s+/g, " ").toLowerCase();

    // Disambiguate dual-VRAM SKUs (4060 Ti 8GB vs 16GB, 5060 Ti 8GB vs 16GB, 3050 6GB vs 8GB)
    if ((num === "4060" || num === "5060") && variant === "ti") {
      const is16GbEntry = /\b16GB\b/i.test(item.name);
      const mentions16Gb = new RegExp(
        `\\b${num}\\s*ti\\b[^,\\n]{0,22}\\b16\\s*g(?:b)?\\b|\\b16\\s*g(?:b)?\\b[^,\\n]{0,14}\\b${num}\\s*ti\\b`,
        "i",
      ).test(text);
      if (is16GbEntry !== mentions16Gb) continue;
    }
    if (num === "3050" && !variant) {
      const is8GbEntry = /\b8GB\b/i.test(item.name);
      const mentions8Gb = /\b3050\b[^,\n]{0,18}\b8\s*g(?:b)?\b/i.test(text);
      if (is8GbEntry !== mentions8Gb) continue;
    }

    if (variant === "ti super") {
      const re = new RegExp(`\\b(?:${prefix}\\s*)?${num}\\s*ti\\s*(?:super|s)\\b`, "i");
      if (re.test(text)) return item;
    } else if (variant) {
      const varPattern = variant === "super" ? "(?:super|s)" : variant;
      const postGuard = variant === "ti" ? "(?!\\s*(?:super|s)\\b)" : "";
      const re = new RegExp(`\\b(?:${prefix}\\s*)?${num}\\s*${varPattern}\\b${postGuard}`, "i");
      if (re.test(text)) return item;
    } else {
      // Base model (e.g. RTX 4070, RTX 3060, RX 7600, RX 580): ensure NOT followed by Ti / Super / XT / XTX / GRE
      const re = new RegExp(`\\b${prefix}\\s*${num}\\b(?!\\s*(?:ti|super|xt|xtx|gre|s)\\b)`, "i");
      if (re.test(text)) return item;
    }
  }
  return null;
}

function matchMainboardItem(text: string, items: PcReferenceItem[]): PcReferenceItem | null {
  const boards = items.filter((i) => i.group === "mainboard");
  const findBoard = (re: RegExp) => boards.find((b) => re.test(b.name)) ?? null;

  if (/\b(x670e?|x870e?)\b/i.test(text)) {
    return findBoard(/X670E|X870/i);
  }
  if (/\bb650m?\b/i.test(text)) {
    return findBoard(/B650/i);
  }
  if (/\bz[67]90\b/i.test(text)) {
    return findBoard(/Z790/i);
  }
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

  // Strip explicit HDD capacity phrases before detecting SSD size so "SSD 512GB + HDD 2TB" never matches SSD 2TB
  const ssdText = combined
    .replace(/\bhdd\b[^,+.\n]{0,16}?\b[124]\s*tb\b/gi, " ")
    .replace(/\b[124]\s*tb\b[^,+.\n]{0,12}?\bhdd\b/gi, " ")
    .replace(/\bbarracuda\s*[124]\s*tb\b/gi, " ");

  const isGen5 = /\b(gen\s*5|pcie\s*5|t700|t705|m580|mp700|renegade\s*g5)\b/i.test(ssdText);
  const is990Pro = /\b990\s*pro\b/i.test(ssdText);
  const isHighEndDram =
    /\b(980\s*pro|kc3000|sn850x?|fury\s*renegade|firecuda\s*530|p41\s*platinum)\b/i.test(ssdText);
  const isFastHmb = /\b(nm790|sn770|gm7|mp44)\b/i.test(ssdText);
  const isGen4 =
    is990Pro ||
    isHighEndDram ||
    isFastHmb ||
    /\b(gen\s*4|pcie\s*4|nv3|nq710|sn580|p3\s*plus)\b/i.test(ssdText);
  const isGen3Explicit = /\b(gen\s*3|pcie\s*3|nm620|970\s*evo|nv1|nv2|sn570|e130|nv3500)\b/i.test(
    ssdText,
  );
  const isExplicitSata = /\b(sata|860\s*evo|870\s*evo|bx500|mx500|a400|2\.5\s*inch)\b/i.test(
    ssdText,
  );
  const isNvme = isGen5 || isGen4 || isGen3Explicit || /\b(nvme|m\.?2)\b/i.test(ssdText);
  const hasSsdSignal = isNvme || isExplicitSata || /\bssd\b/i.test(ssdText);

  if (hasSsdSignal) {
    if (/\b(4\s*tb|4000\s*g(?:b)?|4096\s*g(?:b)?)\b/i.test(ssdText)) {
      const hit = storages.find((s) => /4TB/i.test(s.name));
      if (hit) out.push(hit);
    } else if (/\b(2\s*tb|2000\s*g(?:b)?|2048\s*g(?:b)?)\b/i.test(ssdText)) {
      const hit = isGen5
        ? storages.find((s) => /2TB.*Gen 5/i.test(s.name))
        : is990Pro
          ? storages.find((s) => /2TB.*990 Pro/i.test(s.name))
          : isHighEndDram
            ? storages.find((s) => /2TB.*DRAM/i.test(s.name))
            : storages.find((s) => /2TB.*Gen 4/i.test(s.name));
      if (hit) out.push(hit);
    } else if (/\b(1\s*tb|1000\s*g(?:b)?|1024\s*g(?:b)?)\b/i.test(ssdText)) {
      const hit = isGen5
        ? storages.find((s) => /1TB.*Gen 5/i.test(s.name))
        : is990Pro
          ? storages.find((s) => /1TB.*990 Pro/i.test(s.name))
          : isHighEndDram
            ? storages.find((s) => /1TB.*DRAM/i.test(s.name))
            : isFastHmb
              ? storages.find((s) => /1TB.*Tốc độ cao/i.test(s.name))
              : isExplicitSata && !/\b(nvme|m\.?2)\b/i.test(ssdText)
                ? storages.find((s) => /SATA.*1TB/i.test(s.name))
                : isGen3Explicit
                  ? storages.find((s) => /1TB.*Gen 3/i.test(s.name))
                  : storages.find((s) => /1TB.*Gen 4 Phổ thông/i.test(s.name));
      if (hit) out.push(hit);
    } else if (/\b(480|500|512)\s*g(?:b)?\b/i.test(ssdText)) {
      const hit =
        isHighEndDram || is990Pro
          ? storages.find((s) => /500GB.*DRAM/i.test(s.name))
          : isGen4
            ? storages.find((s) => /500GB.*Gen 4 \(/i.test(s.name))
            : isExplicitSata && !/\b(nvme|m\.?2)\b/i.test(ssdText)
              ? storages.find((s) => /SATA.*480GB/i.test(s.name))
              : (storages.find((s) => /500GB.*Gen 3/i.test(s.name)) ??
                storages.find((s) => /500GB/i.test(s.name)));
      if (hit) out.push(hit);
    } else if (/\b(240|250|256)\s*g(?:b)?\b/i.test(ssdText)) {
      const hit = isNvme
        ? storages.find((s) => /NVMe.*250GB/i.test(s.name))
        : storages.find((s) => /SATA.*240GB/i.test(s.name));
      if (hit) out.push(hit);
    }
  }

  if (
    /\bhdd\b[^.\n]{0,16}\b2\s*tb\b|\b2\s*tb\b[^.\n]{0,12}\bhdd\b|\bbarracuda\s*2\s*tb\b/i.test(
      combined,
    )
  ) {
    const hdd2 = storages.find((s) => /HDD.*2TB/i.test(s.name));
    if (hdd2 && !out.includes(hdd2)) out.push(hdd2);
  } else if (
    /\bhdd\b[^.\n]{0,16}\b1\s*tb\b|\b1\s*tb\b[^.\n]{0,12}\bhdd\b|\bbarracuda\s*1\s*tb\b/i.test(
      combined,
    )
  ) {
    const hdd1 = storages.find((s) => /HDD.*1TB/i.test(s.name));
    if (hdd1 && !out.includes(hdd1)) out.push(hdd1);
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
    const m = text.match(/(?:nguồn|nguon|psu|cst|rm|gx-)[^.\n]{0,20}?(\d{3,4})\s*w\b/i);
    if (m) watts = Number(m[1]);
  }
  if (watts >= 950 && watts <= 1600) return psus.find((p) => /1000W/i.test(p.name)) ?? null;
  if (watts >= 800 && watts < 950) return psus.find((p) => /850W/i.test(p.name)) ?? null;
  if (watts >= 700 && watts < 800) return psus.find((p) => /750W/i.test(p.name)) ?? null;
  if (watts >= 600 && watts < 700) return psus.find((p) => /600W/i.test(p.name)) ?? null;
  if (watts >= 450 && watts < 600) return psus.find((p) => /500W/i.test(p.name)) ?? null;
  return null;
}

function matchCoolingAndCaseItems(text: string, items: PcReferenceItem[]): PcReferenceItem[] {
  const list = items.filter((i) => i.group === "cooling_and_case");
  const out: PcReferenceItem[] = [];

  if (/\b(aio\s*360|tản\s*nước\s*360|lt720|frozen\s*notte\s*360|kraken\s*360)\b/i.test(text)) {
    const aio360 = list.find((c) => /AIO\s*360/i.test(c.name));
    if (aio360) out.push(aio360);
  } else if (/\baio\s*240\b|\btản\s*nước\s*240\b|\bid-?cooling\s*240\b/i.test(text)) {
    const aio240 = list.find((c) => /AIO\s*240/i.test(c.name));
    if (aio240) out.push(aio240);
  } else if (
    /\b(pa120|peerless\s*assassin|phantom\s*spirit|ps120|ak620|ag620|tháp\s*đôi)\b/i.test(text)
  ) {
    const dualAir = list.find((c) => /tháp\s*đôi/i.test(c.name));
    if (dualAir) out.push(dualAir);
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
  { key: "tierLabel", label: "Phân khúc", kind: "text" },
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
      tierLabel: item.tier === "high-end" ? "Gaming Cao cấp" : "Phổ thông / Tầm trung",
      name: item.name,
      title: item.name,
      detail: item.detail,
      price: Math.round((item.usedRange[0] + item.usedRange[1]) / 2),
      usedRangeText: formatPriceRange(item.usedRange),
      newRangeText: item.newLabel ?? "Ngừng bán mới",
    },
  }));
}
