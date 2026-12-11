import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import type { Column, HarvestRow, PageHarvest } from "@/lib/columns";

const MAX_BYTES = 1_200_000;
const MAX_ROWS = 200;
const MAX_COLUMNS = 14;

function fail(message: string): never {
  throw new Error(message);
}

function isBlockedAddress(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    value === "localhost" ||
    value.endsWith(".localhost") ||
    value.endsWith(".local") ||
    value.endsWith(".internal") ||
    value === "metadata.google.internal" ||
    value === "0.0.0.0" ||
    value === "::1" ||
    value === "::"
  ) {
    return true;
  }
  const match = value.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (match) {
    const parts = match.slice(1).map(Number);
    if (parts.some((part) => part > 255)) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (value.includes(":")) {
    return value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80");
  }
  return false;
}

async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    fail("Địa chỉ không hợp lệ. Dán đầy đủ, ví dụ https://...");
  }
  if (url.username || url.password) fail("Không nhận địa chỉ có mật khẩu.");
  if (url.protocol !== "http:" && url.protocol !== "https:") fail("Chỉ nhận liên kết http hoặc https.");
  const host = url.hostname.toLowerCase();
  if (host === "chotot.com" || host.endsWith(".chotot.com")) {
    fail("Link Chợ Tốt hãy gặt bằng nguồn Chợ Tốt. Trang này dựng bằng JavaScript nên đọc HTML sẽ trống.");
  }
  if (isBlockedAddress(host)) fail("Không gặt địa chỉ nội bộ.");
  if (isIP(host)) return url;
  try {
    const records = await lookup(host, { all: true });
    if (records.length === 0 || records.some((record) => isBlockedAddress(record.address))) {
      fail("Không gặt địa chỉ nội bộ.");
    }
  } catch {
    fail("Không phân giải được tên miền.");
  }
  return url;
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      fail("Trang quá lớn để gặt trong một lượt.");
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(buffer);
}

async function fetchPublic(raw: string): Promise<{ url: string; type: string; text: string }> {
  let current = await assertPublicUrl(raw);
  for (let hop = 0; hop < 4; hop += 1) {
    let response: Response;
    try {
      response = await fetch(current, {
        redirect: "manual",
        headers: {
          Accept: "text/html,application/json;q=0.9,*/*;q=0.5",
          "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.6",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      fail("Không tải được trang. Trang có thể chặn hoặc không phản hồi.");
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) fail("Trang chuyển hướng không rõ đích.");
      current = await assertPublicUrl(new URL(location, current).href);
      continue;
    }
    if (!response.ok) fail(`Trang trả về lỗi ${response.status}.`);
    const type = (response.headers.get("content-type") ?? "").toLowerCase();
    const text = await readLimited(response);
    return { url: current.href, type, text };
  }
  fail("Trang chuyển hướng quá nhiều lần.");
}

function cellValue(value: unknown): string | number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const text = value.replace(/\s+/g, " ").trim();
    return text ? text.slice(0, 500) : null;
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  return null;
}

function labelFromKey(key: string): string {
  const clean = key.replace(/[_-]+/g, " ").trim();
  if (!clean) return "Cột";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function rowsFromObjects(items: Record<string, unknown>[]): { columns: Column[]; rows: HarvestRow[] } {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const [key, value] of Object.entries(item)) {
      if (cellValue(value) == null) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const keys = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_COLUMNS)
    .map(([key]) => key);
  const columns: Column[] = keys.map((key) => {
    const numeric = items.some((item) => typeof item[key] === "number");
    const urls = /url|link|href/i.test(key);
    const images = /image|img|thumb|photo/i.test(key);
    return {
      key,
      label: labelFromKey(key),
      kind: images ? "image" : urls ? "url" : numeric ? "number" : "text",
    };
  });
  const rows = items.slice(0, MAX_ROWS).map((item, index) => {
    const cells: HarvestRow["cells"] = {};
    for (const key of keys) cells[key] = cellValue(item[key]);
    const id = cellValue(item.id) ?? cellValue(item.url) ?? `row-${index + 1}`;
    return { id: String(id), cells };
  });
  return { columns, rows };
}

function findObjectArray(data: unknown): Record<string, unknown>[] | null {
  if (Array.isArray(data)) {
    const objects = data.filter((item) => item && typeof item === "object" && !Array.isArray(item)) as Record<string, unknown>[];
    return objects.length ? objects : null;
  }
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  for (const key of ["data", "items", "results", "ads", "list", "products", "records", "entries"]) {
    const found = findObjectArray(record[key]);
    if (found) return found;
  }
  for (const value of Object.values(record)) {
    if (Array.isArray(value)) {
      const found = findObjectArray(value);
      if (found) return found;
    }
  }
  return null;
}

function harvestJson(text: string, finalUrl: string): PageHarvest {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    fail("JSON trên trang không đọc được.");
  }
  const items = findObjectArray(data);
  if (!items) fail("Không thấy danh sách trong JSON.");
  const table = rowsFromObjects(items);
  return {
    title: new URL(finalUrl).hostname,
    finalUrl,
    note: "Lấy từ JSON công khai trên địa chỉ này.",
    columns: table.columns,
    rows: table.rows,
  };
}

function absolute(href: string | undefined, base: string): string | null {
  if (!href) return null;
  try {
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

type CheerioRoot = cheerio.CheerioAPI;

function textOf(node: { text: () => string }): string {
  return node.text().replace(/\s+/g, " ").trim();
}

function harvestTable($: CheerioRoot, base: string): PageHarvest | null {
  const tables = $("table").toArray();
  let bestIndex = -1;
  let bestRows = 0;
  tables.forEach((table, index) => {
    const count = $(table).find("tr").length;
    if (count > bestRows) {
      bestRows = count;
      bestIndex = index;
    }
  });
  if (bestIndex < 0 || bestRows < 2) return null;
  const trs = $(tables[bestIndex]).find("tr").toArray();
  const headerCells = $(trs[0]).find("th, td");
  const headers = headerCells.toArray().map((cell, index) => textOf($(cell)) || `Cột ${index + 1}`);
  const keys = headers.slice(0, MAX_COLUMNS).map((label, index) => `c${index}`);
  const columns: Column[] = keys.map((key, index) => ({ key, label: headers[index].slice(0, 40), kind: "text" }));
  const linkKey = "link";
  let hasLink = false;
  const rows: HarvestRow[] = [];
  for (const tr of trs.slice(1, MAX_ROWS + 1)) {
    const cells = $(tr).find("td, th").toArray();
    if (!textOf($(tr))) continue;
    const record: HarvestRow["cells"] = {};
    keys.forEach((key, index) => {
      record[key] = textOf($(cells[index])) || null;
    });
    const href = absolute($(tr).find("a[href]").first().attr("href"), base);
    if (href) {
      record[linkKey] = href;
      hasLink = true;
    }
    rows.push({ id: href || `row-${rows.length + 1}`, cells: record });
  }
  if (rows.length < 1) return null;
  if (hasLink) columns.push({ key: linkKey, label: "Link", kind: "url" });
  return {
    title: textOf($("h1").first()) || $("title").text().trim() || new URL(base).hostname,
    finalUrl: base,
    note: "Lấy từ bảng HTML trên trang.",
    columns,
    rows,
  };
}

function harvestSelector($: CheerioRoot, selector: string, base: string): PageHarvest {
  let nodes;
  try {
    nodes = $(selector);
  } catch {
    fail("Bộ chọn CSS không hợp lệ.");
  }
  if (nodes.length === 0) fail("Bộ chọn không khớp phần tử nào.");
  const rows: HarvestRow[] = [];
  nodes.each((index, element) => {
    if (rows.length >= MAX_ROWS) return;
    const node = $(element);
    const link = absolute(node.find("a[href]").addBack("a[href]").first().attr("href"), base);
    const image = absolute(node.find("img").first().attr("src") || node.find("img").first().attr("data-src"), base);
    const title = textOf(node.find("h1, h2, h3, h4").first()) || textOf(node.find("a").first()) || textOf(node).slice(0, 180);
    if (!title) return;
    rows.push({
      id: link || `row-${index + 1}`,
      cells: {
        image,
        title,
        text: textOf(node).slice(0, 400) || null,
        url: link,
      },
    });
  });
  if (rows.length === 0) fail("Bộ chọn khớp, nhưng không có chữ để lấy.");
  return {
    title: textOf($("h1").first()) || new URL(base).hostname,
    finalUrl: base,
    note: `Lấy ${rows.length} khối theo bộ chọn CSS.`,
    columns: [
      { key: "image", label: "Ảnh", kind: "image" },
      { key: "title", label: "Tiêu đề", kind: "text" },
      { key: "text", label: "Nội dung", kind: "text" },
      { key: "url", label: "Link", kind: "url" },
    ],
    rows,
  };
}

function harvestCards($: CheerioRoot, base: string): PageHarvest | null {
  let best: Element[] = [];
  $("ul, ol, section, div").each((_, element) => {
    const kids = $(element)
      .children()
      .toArray()
      .filter((child) => {
        const node = $(child);
        const text = textOf(node);
        return node.find("a[href]").length > 0 && text.length >= 20 && text.length <= 600;
      });
    if (kids.length >= 4 && kids.length <= 80 && kids.length > best.length) best = kids;
  });
  if (best.length < 4) return null;
  const rows: HarvestRow[] = [];
  best.forEach((element, index) => {
    if (rows.length >= MAX_ROWS) return;
    const node = $(element);
    const link = absolute(node.find("a[href]").first().attr("href"), base);
    const image = absolute(node.find("img").first().attr("src") || node.find("img").first().attr("data-src"), base);
    const title = textOf(node.find("h1, h2, h3, h4, a").first()).slice(0, 180);
    if (!title) return;
    rows.push({
      id: link || `row-${index + 1}`,
      cells: { image, title, text: textOf(node).slice(0, 400) || null, url: link },
    });
  });
  if (rows.length < 4) return null;
  return {
    title: textOf($("h1").first()) || $("title").text().trim() || new URL(base).hostname,
    finalUrl: base,
    note: "Tự nhận các khối lặp trên trang. Xem lại vài dòng trước khi xuất.",
    columns: [
      { key: "image", label: "Ảnh", kind: "image" },
      { key: "title", label: "Tiêu đề", kind: "text" },
      { key: "text", label: "Nội dung", kind: "text" },
      { key: "url", label: "Link", kind: "url" },
    ],
    rows,
  };
}

function harvestHtml(html: string, base: string, selector: string): PageHarvest {
  const $ = cheerio.load(html);
  if (selector.trim()) return harvestSelector($, selector.trim(), base);
  const table = harvestTable($, base);
  if (table && table.rows.length >= 2) return table;
  const cards = harvestCards($, base);
  if (cards) return cards;
  fail("Không thấy bảng hay danh sách lặp. Trang có thể dựng bằng JavaScript. Thử dán bộ chọn CSS, hoặc một đường dẫn JSON.");
}

export async function readWebPage(rawUrl: string, rowSelector: string): Promise<PageHarvest> {
  const loaded = await fetchPublic(rawUrl);
  if (loaded.type.includes("json") || loaded.text.trim().startsWith("{") || loaded.text.trim().startsWith("[")) {
    if (loaded.type.includes("html")) return harvestHtml(loaded.text, loaded.url, rowSelector);
    try {
      return harvestJson(loaded.text, loaded.url);
    } catch (error) {
      if (loaded.type.includes("html") || loaded.text.includes("<html")) {
        return harvestHtml(loaded.text, loaded.url, rowSelector);
      }
      throw error;
    }
  }
  if (loaded.type && !loaded.type.includes("html") && !loaded.type.includes("text") && !loaded.type.includes("xml")) {
    fail("Địa chỉ này không phải trang HTML hay JSON.");
  }
  return harvestHtml(loaded.text, loaded.url, rowSelector);
}
