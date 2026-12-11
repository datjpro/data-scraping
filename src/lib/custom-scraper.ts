import * as cheerio from "cheerio";
import type { AnyNode } from "domhandler";
import type { Cell, Column, ColumnKind, HarvestRow, PageHarvest } from "./columns.ts";
import { parseSmartPriceOrNumber } from "./web-inspector.ts";

export type FieldTransform = "text" | "price-vnd" | "number" | "url" | "regex";

export type CustomFieldRule = {
  id: string;
  key: string;
  label: string;
  selector: string;
  attr: string;
  transform: FieldTransform;
  regex?: string;
};

export type CrawlMode = "single" | "pagination" | "batch";

export function sanitizeFieldKey(label: string, index: number): string {
  const slug = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 28);
  return slug || `field_${index + 1}`;
}

function cleanText(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim();
}

function resolveUrl(href: string | undefined | null, base: string): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("javascript:") || trimmed === "#") return null;
  try {
    return new URL(trimmed, base).href;
  } catch {
    return null;
  }
}

export function applyFieldTransform(
  raw: string,
  transform: FieldTransform,
  baseUrl: string,
  regexPattern?: string,
): Cell {
  const trimmed = cleanText(raw);
  if (!trimmed) return null;

  switch (transform) {
    case "url":
      return resolveUrl(trimmed, baseUrl);
    case "price-vnd": {
      const smart = parseSmartPriceOrNumber(trimmed);
      if (smart != null) return smart;
      const fallback = Number(trimmed.replace(/[^\d.-]/g, ""));
      return Number.isFinite(fallback) && fallback > 0 ? fallback : null;
    }
    case "number": {
      const match = trimmed.match(/-?\d+(?:[.,]\d+)*/);
      if (!match) return null;
      const token = match[0];
      // Distinguish thousand separators (1.250.000 or 1,250) from decimals (4.8 or 4,8)
      let normalized = token;
      if (/^\d{1,3}(\.\d{3})+$/.test(token)) {
        normalized = token.replace(/\./g, "");
      } else if (/^\d{1,3}(,\d{3})+$/.test(token)) {
        normalized = token.replace(/,/g, "");
      } else {
        normalized = token.replace(",", ".");
      }
      const num = Number(normalized);
      return Number.isFinite(num) ? num : null;
    }
    case "regex": {
      const pattern = regexPattern?.trim();
      if (!pattern || pattern.length > 160) return trimmed.slice(0, 600);
      try {
        const re = new RegExp(pattern, "iu");
        const hit = trimmed.match(re);
        if (!hit) return null;
        return cleanText(hit[1] ?? hit[0]).slice(0, 600) || null;
      } catch {
        throw new Error(`Biểu thức Regex không hợp lệ: "${pattern}"`);
      }
    }
    case "text":
    default:
      return trimmed.slice(0, 600);
  }
}

function readRawAttribute($: cheerio.CheerioAPI, $scope: cheerio.Cheerio<AnyNode>, rule: CustomFieldRule): string {
  const sel = rule.selector.trim();
  let target: cheerio.Cheerio<AnyNode>;
  if (!sel || sel === ":scope" || sel === ".") {
    target = $scope;
  } else {
    try {
      target = $scope.find(sel).first();
    } catch {
      throw new Error(`Bộ chọn cột "${rule.label}" không hợp lệ: ${sel}`);
    }
  }
  if (target.length === 0) return "";

  const attr = (rule.attr || "text").trim();
  if (attr === "text") return cleanText(target.text());
  if (attr === "html") return cleanText(target.html() ?? "");
  if (attr === "src") {
    return (
      target.attr("src") ||
      target.attr("data-src") ||
      target.attr("data-lazy-src") ||
      target.attr("srcset")?.split(",")[0]?.trim().split(/\s+/)[0] ||
      ""
    );
  }
  return target.attr(attr) ?? "";
}

function inferKindForRule(rule: CustomFieldRule): ColumnKind {
  if (rule.transform === "price-vnd" || rule.transform === "number") return "number";
  if (rule.transform === "url") {
    if (rule.attr === "src" || /img|image|anh|thumb|photo|bia/i.test(`${rule.key} ${rule.label} ${rule.selector}`)) {
      return "image";
    }
    return "url";
  }
  return "text";
}

export function extractWithCustomRules(
  html: string,
  baseUrl: string,
  rowSelector: string,
  rules: CustomFieldRule[],
  maxRows = 250,
): PageHarvest {
  const activeRules = rules.filter((r) => r.label.trim() || r.selector.trim());
  if (activeRules.length === 0) {
    throw new Error("Cần ít nhất 1 cột trong cấu hình cột tùy chỉnh.");
  }

  const $ = cheerio.load(html);
  const cleanRowSel = rowSelector.trim();
  let rowNodes: AnyNode[];
  if (cleanRowSel) {
    try {
      rowNodes = $(cleanRowSel).toArray();
    } catch {
      throw new Error(`Bộ chọn dòng CSS không hợp lệ: "${cleanRowSel}"`);
    }
    if (rowNodes.length === 0) {
      throw new Error(`Không tìm thấy phần tử nào khớp bộ chọn dòng "${cleanRowSel}".`);
    }
  } else {
    rowNodes = $("body").toArray();
  }

  const normalizedRules = activeRules.map((rule, index) => {
    const label = rule.label.trim() || `Cột ${index + 1}`;
    const key = rule.key.trim() || sanitizeFieldKey(label, index);
    return { ...rule, key, label };
  });

  // Deduplicate keys if two rules produced identical keys
  const usedKeys = new Set<string>();
  const columns: Column[] = normalizedRules.map((rule, idx) => {
    let key = rule.key;
    if (usedKeys.has(key)) key = `${key}_${idx + 1}`;
    usedKeys.add(key);
    rule.key = key;
    return {
      key,
      label: rule.label,
      kind: inferKindForRule(rule),
    };
  });

  const rows: HarvestRow[] = [];
  for (let i = 0; i < rowNodes.length && rows.length < maxRows; i += 1) {
    const $row = $(rowNodes[i]);
    const cells: Record<string, Cell> = {};
    let nonEmptyCount = 0;
    for (const rule of normalizedRules) {
      const raw = readRawAttribute($, $row, rule);
      const val = applyFieldTransform(raw, rule.transform, baseUrl, rule.regex);
      cells[rule.key] = val;
      if (val != null && val !== "") nonEmptyCount += 1;
    }
    if (nonEmptyCount === 0) continue;

    const urlCell = normalizedRules.find((r) => r.transform === "url" && r.attr === "href");
    const rowId =
      (urlCell && typeof cells[urlCell.key] === "string" ? String(cells[urlCell.key]) : "") ||
      `${baseUrl}#row-${i + 1}`;
    rows.push({ id: rowId, cells });
  }

  if (rows.length === 0) {
    throw new Error("Các bộ chọn cột không lấy được dữ liệu nào bên trong khối dòng đã chọn.");
  }

  const pageTitle = cleanText($("h1").first().text()) || cleanText($("title").first().text()) || new URL(baseUrl).hostname;
  return {
    title: pageTitle,
    finalUrl: baseUrl,
    note: `Quét theo ${columns.length} cột tùy chỉnh · được ${rows.length} dòng.`,
    columns,
    rows,
  };
}

export function detectNextPageUrl(html: string, baseUrl: string, nextSelector?: string): string | null {
  const $ = cheerio.load(html);
  const custom = nextSelector?.trim();
  if (custom) {
    try {
      const el = $(custom).first();
      if (!el.length) return null;
      const href = el.attr("href") || el.find("a[href]").first().attr("href");
      return resolveUrl(href, baseUrl);
    } catch {
      throw new Error(`Bộ chọn nút Trang tiếp không hợp lệ: "${custom}"`);
    }
  }

  const autoCandidates = [
    'link[rel="next"]',
    'a[rel="next"]',
    "a.next",
    "li.next > a[href]",
    ".pagination a.next",
    'a[aria-label*="Next" i]',
    'a[aria-label*="Trang sau" i]',
    "a.morelink",
  ];
  for (const sel of autoCandidates) {
    const href = $(sel).first().attr("href");
    const resolved = resolveUrl(href, baseUrl);
    if (resolved && resolved !== baseUrl) return resolved;
  }
  return null;
}

export function buildPaginatedUrls(patternUrl: string, startPage: number, pageCount: number): string[] {
  const clean = patternUrl.trim();
  if (!clean) return [];
  const safeStart = Math.max(1, Math.floor(startPage || 1));
  const safeCount = Math.min(10, Math.max(1, Math.floor(pageCount || 1)));

  if (!clean.includes("{page}")) {
    return [clean];
  }

  const urls: string[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    const pageNum = safeStart + i;
    urls.push(clean.replaceAll("{page}", String(pageNum)));
  }
  return urls;
}

export function parseBatchUrls(rawText: string, maxUrls = 25): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of rawText.split(/[\r\n]+/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (!/^https?:\/\//i.test(trimmed)) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxUrls) break;
  }
  return out;
}

export function mergeHarvestBatches(batches: { sourceUrl: string; harvest: PageHarvest }[], includeSourceCol = false): {
  columns: Column[];
  rows: HarvestRow[];
} {
  const colMap = new Map<string, Column>();
  const seenRowIds = new Set<string>();
  const rows: HarvestRow[] = [];

  for (const { sourceUrl, harvest } of batches) {
    for (const col of harvest.columns) {
      if (!colMap.has(col.key)) {
        colMap.set(col.key, col);
      }
    }
    for (const row of harvest.rows) {
      const uniqueId = seenRowIds.has(row.id) ? `${sourceUrl}::${row.id}` : row.id;
      if (seenRowIds.has(uniqueId)) continue;
      seenRowIds.add(uniqueId);
      const cells = includeSourceCol ? { ...row.cells, _sourceUrl: sourceUrl } : { ...row.cells };
      rows.push({ id: uniqueId, cells });
    }
  }

  if (includeSourceCol && rows.length > 0 && !colMap.has("_sourceUrl")) {
    colMap.set("_sourceUrl", { key: "_sourceUrl", label: "Nguồn URL", kind: "url" });
  }

  return {
    columns: [...colMap.values()],
    rows,
  };
}
