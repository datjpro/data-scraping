import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { HarvestRow } from "./columns.ts";
import { formatMarkdownTable } from "./export-file.ts";
import { buildMarketBreakdown } from "./market-analytics.ts";
import { diffHarvestSnapshots, toggleWatchlistRow } from "./snapshots-and-diff.ts";

describe("diffHarvestSnapshots & Watchlist", () => {
  it("detects new rows, price drops, price increases, and removed rows across snapshots", () => {
    const baseline: HarvestRow[] = [
      { id: "1", cells: { title: "Laptop A", price: 15_000_000, url: "https://ex.com/a" } },
      { id: "2", cells: { title: "Laptop B", price: 18_000_000, url: "https://ex.com/b" } },
      { id: "3", cells: { title: "Laptop C (Sold)", price: 12_000_000, url: "https://ex.com/c" } },
    ];
    const current: HarvestRow[] = [
      { id: "1", cells: { title: "Laptop A", price: 14_200_000, url: "https://ex.com/a/" } },
      { id: "2", cells: { title: "Laptop B", price: 18_500_000, url: "https://ex.com/b" } },
      { id: "4", cells: { title: "Laptop D (New)", price: 16_000_000, url: "https://ex.com/d" } },
    ];

    const diff = diffHarvestSnapshots(current, baseline);
    assert.equal(diff.newCount, 1);
    assert.equal(diff.priceDownCount, 1);
    assert.equal(diff.priceUpCount, 1);
    assert.equal(diff.removedRows.length, 1);
    assert.equal(diff.removedRows[0].id, "3");
    assert.equal(diff.byRowId.get("1")?.status, "price-down");
    assert.equal(diff.byRowId.get("1")?.priceDelta, -800_000);
    assert.equal(diff.byRowId.get("4")?.status, "new");
  });

  it("toggles rows in and out of the watchlist cleanly", () => {
    const row: HarvestRow = {
      id: "r-10",
      cells: { title: "MacBook Pro M2", price: 24_000_000, url: "https://ex.com/m2" },
    };
    const step1 = toggleWatchlistRow([], row, "Mẻ Laptop");
    assert.equal(step1.added, true);
    assert.equal(step1.next.length, 1);
    assert.equal(step1.next[0].title, "MacBook Pro M2");

    const step2 = toggleWatchlistRow(step1.next, row, "Mẻ Laptop");
    assert.equal(step2.added, false);
    assert.equal(step2.next.length, 0);
  });
});

describe("buildMarketBreakdown", () => {
  it("computes price histogram bins, regional medians, and seller ratios", () => {
    const rows: HarvestRow[] = [
      { id: "1", cells: { title: "A", price: 10_000_000, district: "Quận 1", sellerType: "Cá nhân" } },
      { id: "2", cells: { title: "B", price: 12_000_000, district: "Quận 1", sellerType: "Cá nhân" } },
      { id: "3", cells: { title: "C", price: 14_000_000, district: "Thủ Đức", sellerType: "Cửa hàng" } },
      { id: "4", cells: { title: "D", price: 16_000_000, district: "Thủ Đức", sellerType: "Cá nhân" } },
      { id: "5", cells: { title: "E", price: 18_000_000, district: "Thủ Đức", sellerType: "Cửa hàng" } },
    ];

    const breakdown = buildMarketBreakdown(rows);
    assert.equal(breakdown.groupDimensionLabel, "Khu vực");
    assert.equal(breakdown.personalCount, 3);
    assert.equal(breakdown.shopCount, 2);
    assert.ok(breakdown.histogram.length >= 3);
    assert.equal(breakdown.groups[0].label, "Thủ Đức");
    assert.equal(breakdown.groups[0].count, 3);
    assert.equal(breakdown.groups[0].medianPrice, 16_000_000);
  });

  it("formats exported tables cleanly into GitHub/Notion Markdown", () => {
    const md = formatMarkdownTable(
      [
        { key: "title", label: "Sản phẩm", kind: "text" },
        { key: "price", label: "Giá", kind: "number" },
      ],
      [{ id: "1", cells: { title: "Bàn phím | Cơ", price: 1_500_000 } }],
    );
    assert.match(md, /\| Sản phẩm \| Giá \|/);
    assert.match(md, /\| --- \| ---: \|/);
    assert.match(md, /\| Bàn phím \\\| Cơ \| 1500000 \|/);
  });
});
