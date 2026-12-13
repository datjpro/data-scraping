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
import { extractSpecs } from "./specs.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");

describe("pc-price-reference catalog & estimator", () => {
  it("matches gia-linh-kien-pc-2026-12-12.json byte-for-byte in structure and ranges", () => {
    const rawJson = readFileSync(join(ROOT, "gia-linh-kien-pc-2026-12-12.json"), "utf8");
    const parsed = parsePcPriceCatalog(rawJson);
    assert.deepEqual(parsed, DEFAULT_PC_PRICE_CATALOG);
    assert.equal(parsed.components.cpu.length, 38);
    assert.equal(parsed.components.gpu.length, 51);
    assert.equal(parsed.components.storage.length, 20);
    assert.ok((parsed.metadata.sources?.length ?? 0) >= 3);

    const flat = flattenPcPriceCatalog(parsed);
    assert.equal(flat.length, 133);
    assert.equal(catalogToHarvestRows(parsed).length, 133);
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

  it("distinguishes Ti / Super / Ti Super / XT / XTX / GRE / VRAM variants accurately", () => {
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

    const tiSuperSpecs = extractSpecs("Card ASUS TUF RTX 4070 Ti Super 16GB Fullbox BH 2028", "");
    assert.equal(tiSuperSpecs.vga, "RTX 4070 Ti Super");

    const tiSuper = estimateRowPcReference({
      id: "vga-4070tis",
      cells: {
        title: "Card ASUS TUF RTX 4070 Ti Super 16GB Fullbox BH 2028",
        vga: tiSuperSpecs.vga,
        price: 18_500_000,
      },
    });
    assert.ok(tiSuper);
    assert.match(tiSuper.matchedParts[0].item.name, /RTX 4070 Ti Super 16GB/);

    const plainTi = estimateRowPcReference({
      id: "vga-4070ti",
      cells: {
        title: "VGA MSI Gaming X Trio RTX 4070 Ti 12GB",
        price: 15_800_000,
      },
    });
    assert.ok(plainTi);
    assert.match(plainTi.matchedParts[0].item.name, /RTX 4070 Ti 12GB/);

    const vga4060Ti16 = estimateRowPcReference({
      id: "vga-4060ti16",
      cells: {
        title: "VGA RTX 4060 Ti 16GB chuyên AI Stable Diffusion",
        price: 9_800_000,
      },
    });
    assert.ok(vga4060Ti16);
    assert.match(vga4060Ti16.matchedParts[0].item.name, /RTX 4060 Ti 16GB/);

    const xtx = estimateRowPcReference({
      id: "vga-7900xtx",
      cells: {
        title: "Sapphire Nitro+ RX 7900 XTX 24GB likenew",
        price: 22_000_000,
      },
    });
    assert.ok(xtx);
    assert.match(xtx.matchedParts[0].item.name, /RX 7900 XTX 24GB/);

    const rogStrix4090 = estimateRowPcReference({
      id: "vga-4090",
      cells: {
        title: "Bán VGA ASUS ROG Strix RTX 4090 24GB trắng còn BH hãng",
        price: 38_000_000,
      },
    });
    assert.ok(rogStrix4090);
    assert.match(rogStrix4090.matchedParts[0].item.name, /RTX 4090 24GB/);
  });

  it("matches high-end gaming CPUs (X3D, Core i7/i9 K/KF, Core Ultra 200S) without colliding with GPUs or RAM bus", () => {
    const x3dBuild = estimateRowPcReference({
      id: "pc-high-1",
      cells: {
        title:
          "Dàn PC Gaming Ryzen 7 9800X3D X870 RTX 5080 SSD Samsung 990 Pro 2TB Nguồn 1000W Tản AIO 360 Vỏ bể cá",
        price: 54_000_000,
      },
    });
    assert.ok(x3dBuild);
    const names = x3dBuild.matchedParts.map((p) => p.item.name);
    assert.ok(names.some((n) => /9800X3D/.test(n)));
    assert.ok(names.some((n) => /RTX 5080/.test(n)));
    assert.ok(names.some((n) => /2TB.*990 Pro/.test(n)));
    assert.ok(names.some((n) => /X870/.test(n)));
    assert.ok(names.some((n) => /1000W/.test(n)));
    assert.ok(names.some((n) => /AIO 360/.test(n)));

    const coreUltra = estimateRowPcReference({
      id: "cpu-ultra",
      cells: {
        title: "CPU Intel Core Ultra 7 265K fullbox BH 36T",
        price: 6_500_000,
      },
    });
    assert.ok(coreUltra);
    assert.match(coreUltra.matchedParts[0].item.name, /Core Ultra 7 265K/);

    const i7NonK = estimateRowPcReference({
      id: "cpu-12700f",
      cells: { title: "Chip Intel Core i7-12700F tray", price: 4_300_000 },
    });
    const i7Unlocked = estimateRowPcReference({
      id: "cpu-12700kf",
      cells: { title: "Chip Intel Core i7-12700KF còn BH", price: 4_900_000 },
    });
    assert.ok(i7NonK && i7Unlocked);
    assert.match(i7NonK.matchedParts[0].item.name, /i7-12700F$/);
    assert.match(i7Unlocked.matchedParts[0].item.name, /i7-12700K \/ 12700KF/);

    // RX 7600 GPU listing must NOT misfire as Ryzen 5 7600 CPU
    const rx7600Only = estimateRowPcReference({
      id: "vga-rx7600",
      cells: {
        title: "Card màn hình AMD Radeon RX 7600 8GB Dual Fan",
        price: 5_100_000,
      },
    });
    assert.ok(rx7600Only);
    assert.equal(rx7600Only.matchedParts.length, 1);
    assert.equal(rx7600Only.matchedParts[0].group, "gpu");

    // RAM DDR4 Bus 3600 for Ryzen AM4 must NOT misfire as Ryzen 5 3600 CPU
    const ramBus3600 = estimateRowPcReference({
      id: "ram-3600",
      cells: {
        title: "Kit RAM DDR4 16GB Bus 3600 hỗ trợ main B550 AMD Ryzen AM4",
        price: 1_900_000,
      },
    });
    assert.ok(ramBus3600);
    assert.ok(!ramBus3600.matchedParts.some((p) => p.group === "cpu"));
  });

  it("matches Gen 4 DRAM, Gen 5 SSDs, and keeps SSD + HDD combos separate", () => {
    const kc3000 = estimateRowPcReference({
      id: "ssd-kc3000",
      cells: {
        title: "Ổ cứng SSD Kingston KC3000 1TB PCIe Gen 4 sk 99%",
        price: 1_800_000,
      },
    });
    assert.ok(kc3000);
    assert.match(kc3000.matchedParts[0].item.name, /1TB Gen 4 Cao cấp DRAM/);

    const gen5 = estimateRowPcReference({
      id: "ssd-gen5",
      cells: {
        title: "SSD Crucial T705 2TB PCIe Gen 5 x4 fullbox",
        price: 6_900_000,
      },
    });
    assert.ok(gen5);
    assert.match(gen5.matchedParts[0].item.name, /2TB Gen 5/);

    const comboStorage = estimateRowPcReference({
      id: "pc-combo-storage",
      cells: {
        title: "PC i5-12400F RTX 3060 SSD NVMe 512GB + HDD 2TB",
        price: 11_000_000,
      },
    });
    assert.ok(comboStorage);
    const storageMatches = comboStorage.matchedParts
      .filter((p) => p.group === "storage")
      .map((p) => p.item.name);
    assert.equal(storageMatches.length, 2);
    assert.ok(storageMatches.some((n) => /500GB - 512GB/.test(n)));
    assert.ok(storageMatches.some((n) => /HDD.*2TB/.test(n)));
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

    const rogLaptop = estimateRowPcReference({
      id: "lap-2",
      cells: {
        title: "ASUS ROG Strix G16 i7-13650HX RTX 4060 SSD 1TB",
        price: 26_500_000,
      },
    });
    assert.equal(rogLaptop, null);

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
