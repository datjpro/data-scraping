import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_PC_PRICE_CATALOG,
  catalogToHarvestRows,
  estimateRowPcReference,
  flattenPcPriceCatalog,
  parsePcPriceCatalog,
} from "./pc-price-reference.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

describe("pc-price-reference catalog & estimator", () => {
  it("matches gia-linh-kien-pc-2026-12-12.json byte-for-byte in structure and ranges", () => {
    const rawJson = readFileSync(join(ROOT, "gia-linh-kien-pc-2026-12-12.json"), "utf8");
    const parsed = parsePcPriceCatalog(rawJson);
    assert.deepEqual(parsed, DEFAULT_PC_PRICE_CATALOG);

    const flat = flattenPcPriceCatalog(parsed);
    assert.equal(flat.length, 44);
    assert.equal(catalogToHarvestRows(parsed).length, 44);
  });

  it("estimates used reference total for a full desktop PC build and compares against asking price", () => {
    const est = estimateRowPcReference({
      id: "pc-1",
      cells: {
        title:
          "Thùng PC Gaming i5-12400F B760M RAM 16GB 3200MHz RTX 3060 NVMe 512GB Nguồn 650W Vỏ bể cá 5 fan LED",
        cpu: "i5-12400F",
        ram: "16 GB",
        vga: "RTX 3060",
        storage: "NVMe 512 GB",
        psu: "650W",
        price: 11_800_000,
      },
    });

    assert.ok(est);
    assert.equal(est.matchedParts.length, 7);
    // 12400F (2.2-2.6) + RTX 3060 (5.3-6.0) + B760M (1.25-1.55) + RAM 16G (1.75-2.4) + NVMe 512 Gen3 (0.85-1.1) + PSU 650W (0.55-0.95) + Case (0.3-0.55)
    assert.deepEqual(est.usedRange, [12_200_000, 15_150_000]);
    assert.equal(est.priceStatus, "within-ref");
  });

  it("distinguishes Ti / Super / XT / GT variants from base models", () => {
    const singleVga = estimateRowPcReference({
      id: "vga-1",
      cells: {
        title: "Bán lẻ card VGA RTX 3060 Ti 8GB nguyên tem",
        vga: "RTX 3060 Ti",
        price: 5_200_000,
      },
    });
    assert.ok(singleVga);
    assert.equal(singleVga.matchedParts.length, 1);
    assert.match(singleVga.matchedParts[0].item.name, /RTX 3060 Ti/);
    assert.deepEqual(singleVga.usedRange, [6_000_000, 6_800_000]);
    assert.equal(singleVga.priceStatus, "below-ref");

    const ryzenGt = estimateRowPcReference({
      id: "cpu-1",
      cells: {
        title: "CPU AMD Ryzen 5 5500GT còn BH dài",
        price: 2_200_000,
      },
    });
    assert.ok(ryzenGt);
    assert.match(ryzenGt.matchedParts[0].item.name, /5500GT/);
  });

  it("skips laptops, phones, and vehicles so desktop component prices never misfire", () => {
    const laptop = estimateRowPcReference({
      id: "lap-1",
      cells: {
        title: "Laptop ASUS TUF Gaming F15 i5-12400H RAM 16GB RTX 3050 SSD 512GB",
        price: 13_500_000,
      },
    });
    assert.equal(laptop, null);

    const phone = estimateRowPcReference({
      id: "ph-1",
      cells: {
        title: "iPhone 14 Pro 256GB VN/A",
        mobileCapacity: "256 GB",
        price: 16_000_000,
      },
    });
    assert.equal(phone, null);
  });
});
