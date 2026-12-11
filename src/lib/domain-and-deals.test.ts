import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Column, HarvestRow } from "./columns.ts";
import { analyzeDealsAndDuplicates } from "./deal-analyzer.ts";
import {
  enrichRowsWithDomainSpecs,
  extractMobileSpecs,
  extractPropertySpecs,
  extractVehicleSpecs,
  extractWarranty,
} from "./domain-extractors.ts";

describe("multi-domain extractors", () => {
  it("extracts mobile capacity, battery health, variant, and warranty", () => {
    const mobile = extractMobileSpecs("iPhone 15 Pro Max 256GB bản VN/A nguyên zin, pin 94%");
    assert.equal(mobile.mobileCapacity, "256 GB");
    assert.equal(mobile.battery, "Pin 94%");
    assert.equal(mobile.variant, "VN/A");
    assert.equal(extractWarranty("Máy đẹp còn bảo hành hãng đến 11/2027"), "BH 11/2027");
  });

  it("extracts vehicle year, ODO in km and vạn, and engine/transmission", () => {
    const bike = extractVehicleSpecs("Honda SH 150cc phanh ABS xe tay ga đk 2022 odo 12.500km chính chủ");
    assert.equal(bike.year, "2022");
    assert.equal(bike.odoKm, 12_500);
    assert.match(bike.engineGear, /150cc/);
    assert.match(bike.engineGear, /ABS/);

    const car = extractVehicleSpecs("Mazda 3 đời 2021 số tự động chạy 3,2 vạn km");
    assert.equal(car.year, "2021");
    assert.equal(car.odoKm, 32_000);
    assert.match(car.engineGear, /Số tự động/);
  });

  it("extracts real-estate area, computes price per m2, rooms, and legal status", () => {
    const prop = extractPropertySpecs(
      "Bán căn hộ 72.5m2 thiết kế 2PN 2WC đã có sổ hồng riêng",
      3_625_000_000,
    );
    assert.equal(prop.areaM2, 72.5);
    assert.equal(prop.pricePerM2Trieu, 50);
    assert.equal(prop.rooms, "2PN · 2WC");
    assert.equal(prop.legal, "Sổ hồng riêng");
  });

  it("enriches generic scraped web rows automatically by detecting domain", () => {
    const cols: Column[] = [
      { key: "title", label: "Tiêu đề", kind: "text" },
      { key: "price", label: "Giá", kind: "number" },
    ];
    const rows: HarvestRow[] = [
      { id: "1", cells: { title: "PC Gaming i5-12400F RAM 16GB RTX 3060 SSD 512GB BH 12 tháng", price: 12_500_000 } },
      { id: "2", cells: { title: "Thùng máy Ryzen 5 5600X 32GB DDR4 RX 6600 XT NVMe 1TB", price: 13_900_000 } },
    ];

    const enriched = enrichRowsWithDomainSpecs(cols, rows, "auto");
    assert.equal(enriched.domain, "compute");
    assert.equal(enriched.addedCount, 2);
    assert.ok(enriched.columns.some((c) => c.key === "cpu"));
    assert.ok(enriched.columns.some((c) => c.key === "vga"));
    assert.equal(enriched.rows[0].cells.ram, "16 GB");
  });
});

describe("analyzeDealsAndDuplicates", () => {
  it("flags bait outliers, great deals, high prices, and duplicate spam rows", () => {
    const rows: HarvestRow[] = [
      { id: "bait-1", cells: { title: "Trả góp PC RTX 3060 chỉ đưa trước", price: 1_500_000, seller: "Shop A" } },
      { id: "great-1", cells: { title: "Dàn PC i5 12400F RTX 3060 màn 24 inch", price: 11_000_000, seller: "Nam" } },
      { id: "fair-1", cells: { title: "PC đồ họa i5 12400F RAM 16G RTX 3060", price: 14_000_000, seller: "Minh" } },
      { id: "fair-2", cells: { title: "Máy tính bàn Ryzen 5 5600 RTX 3060", price: 14_500_000, seller: "Hùng" } },
      { id: "fair-3", cells: { title: "Case PC gaming i5 12400F VGA 3060", price: 15_000_000, seller: "Shop B" } },
      { id: "dup-1", cells: { title: "Thanh lý!! Case PC gaming i5 12400F VGA 3060", price: 15_000_000, seller: "Shop B" } },
      { id: "high-1", cells: { title: "PC full bộ RTX 3060 cao cấp", price: 19_500_000, seller: "Shop C" } },
    ];

    const summary = analyzeDealsAndDuplicates(rows);
    assert.equal(summary.baitCount, 1);
    assert.equal(summary.greatCount, 1);
    assert.equal(summary.duplicateCount, 1);
    assert.equal(summary.byRowId.get("bait-1")?.dealKind, "bait");
    assert.equal(summary.byRowId.get("great-1")?.dealKind, "great");
    assert.equal(summary.byRowId.get("high-1")?.dealKind, "high");
    assert.equal(summary.byRowId.get("dup-1")?.isDuplicate, true);
  });
});
