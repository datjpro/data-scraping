import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import type { Cell, Column, ColumnKind, HarvestRow, PageHarvest } from "./columns.ts";

export type DiscoveryKind =
  | "json-api"
  | "json-ld"
  | "next-data"
  | "rss-feed"
  | "html-table"
  | "repeating-cards"
  | "page-links"
  | "page-meta";

export type SuggestedField = {
  key: string;
  label: string;
  selector: string;
  attr: "text" | "href" | "src" | "datetime" | "content" | "data-price";
  transform: "text" | "number" | "price-vnd" | "url";
};

export type DiscoveredSource = {
  id: string;
  kind: DiscoveryKind;
  label: string;
  description: string;
  itemCount: number;
  selector?: string;
  sampleColumns: string[];
  samplePreview: string;
  suggestedFields?: SuggestedField[];
};

export type PageInspection = {
  title: string;
  finalUrl: string;
  contentType: string;
  sources: DiscoveredSource[];
};

export type ExtractTargetOptions = {
  targetId?: string;
  rowSelector?: string;
  maxRows?: number;
};

const MAX_DEFAULT_ROWS = 250;
const MAX_COLUMNS = 16;

function cleanText(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw.replace(/\s+/g, " ").trim();
}

function absoluteUrl(href: string | undefined | null, base: string): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("javascript:") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:") || trimmed === "#") {
    return null;
  }
  try {
    return new URL(trimmed, base).href;
  } catch {
    return null;
  }
}

export function parseSmartPriceOrNumber(raw: string): number | null {
  const text = cleanText(raw);
  if (!text) return null;

  const trieuMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:triệu|tr)(?![\p{L}\p{N}])/iu);
  if (trieuMatch) {
    const num = Number(trieuMatch[1].replace(",", "."));
    return Number.isFinite(num) && num > 0 ? Math.round(num * 1_000_000) : null;
  }

  const tyMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:tỷ|tỉ)(?![\p{L}\p{N}])/iu);
  if (tyMatch) {
    const num = Number(tyMatch[1].replace(",", "."));
    return Number.isFinite(num) && num > 0 ? Math.round(num * 1_000_000_000) : null;
  }

  const vndMatch = text.match(/(\d{1,3}(?:[.,]\d{3})+)\s*(?:đ|₫|vnd|vnđ)(?![\p{L}\p{N}])/iu);
  if (vndMatch) {
    const digits = Number(vndMatch[1].replace(/[.,]/g, ""));
    return Number.isFinite(digits) && digits > 0 ? digits : null;
  }

  const usdMatch = text.match(/(?:\$|usd\s*)(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i);
  if (usdMatch) {
    const num = Number(usdMatch[1].replace(/,/g, ""));
    return Number.isFinite(num) ? num : null;
  }

  return null;
}

function flattenRecord(input: Record<string, unknown>, prefix = "", depth = 0): Record<string, Cell> {
  const out: Record<string, Cell> = {};
  for (const [rawKey, value] of Object.entries(input)) {
    if (rawKey.startsWith("@") && rawKey !== "@type") continue;
    const key = prefix ? `${prefix}_${rawKey}` : rawKey;
    if (value == null) continue;
    if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = value;
    } else if (typeof value === "string") {
      const cleaned = cleanText(value);
      if (cleaned) out[key] = cleaned.slice(0, 600);
    } else if (typeof value === "boolean") {
      out[key] = value ? "true" : "false";
    } else if (Array.isArray(value)) {
      const primitives = value
        .map((v) => {
          if (typeof v === "string" || typeof v === "number") return cleanText(String(v));
          if (v && typeof v === "object" && "name" in v && typeof (v as Record<string, unknown>).name === "string") {
            return cleanText((v as Record<string, string>).name);
          }
          if (v && typeof v === "object" && "url" in v && typeof (v as Record<string, unknown>).url === "string") {
            return cleanText((v as Record<string, string>).url);
          }
          return "";
        })
        .filter(Boolean);
      if (primitives.length > 0) {
        out[key] = primitives[0].startsWith("http") && /image|img|photo|thumb/i.test(key)
          ? primitives[0]
          : primitives.slice(0, 5).join(", ").slice(0, 600);
      } else if (depth < 1 && value[0] && typeof value[0] === "object" && !Array.isArray(value[0])) {
        Object.assign(out, flattenRecord(value[0] as Record<string, unknown>, key, depth + 1));
      }
    } else if (typeof value === "object" && depth < 2) {
      const nested = value as Record<string, unknown>;
      if (typeof nested.name === "string" && Object.keys(nested).length <= 3) {
        out[key] = cleanText(nested.name).slice(0, 300);
      } else {
        Object.assign(out, flattenRecord(nested, key, depth + 1));
      }
    }
  }

  if (out.price == null) {
    for (const candidate of ["offers_price", "offers_lowPrice", "priceSpecification_price"]) {
      if (out[candidate] != null) {
        const raw = out[candidate];
        const num = typeof raw === "number" ? raw : Number(String(raw).replace(/[^\d.]/g, ""));
        out.price = Number.isFinite(num) && num > 0 ? num : raw;
        break;
      }
    }
  }
  return out;
}

function labelFromKey(key: string): string {
  const friendly: Record<string, string> = {
    title: "Tiêu đề",
    name: "Tên",
    price: "Giá",
    url: "Link",
    link: "Link",
    image: "Ảnh",
    description: "Mô tả",
    text: "Nội dung",
    pubDate: "Ngày đăng",
    datePublished: "Ngày đăng",
    author: "Tác giả",
    category: "Danh mục",
  };
  if (friendly[key]) return friendly[key];
  const clean = key.replace(/[_-]+/g, " ").trim();
  if (!clean) return "Cột";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function inferColumnKind(key: string, rows: Record<string, Cell>[]): ColumnKind {
  if (/^(image|img|thumb|thumbnail|photo|avatar)$/i.test(key) || /_(image|thumb|photo)$/i.test(key)) {
    const sample = rows.find((r) => typeof r[key] === "string")?.[key];
    if (typeof sample === "string" && /^https?:\/\//i.test(sample)) return "image";
  }
  if (/^(url|link|href|permalink|loc)$/i.test(key) || /_(url|link|href)$/i.test(key)) {
    const sample = rows.find((r) => typeof r[key] === "string")?.[key];
    if (typeof sample === "string" && /^https?:\/\//i.test(sample)) return "url";
  }
  const nonNull = rows.map((r) => r[key]).filter((v) => v != null && v !== "");
  if (nonNull.length > 0 && nonNull.every((v) => typeof v === "number")) return "number";
  return "text";
}

export function buildTableFromRecords(
  items: Record<string, unknown>[],
  baseUrl: string,
  maxRows = MAX_DEFAULT_ROWS,
): { columns: Column[]; rows: HarvestRow[] } {
  const flattened = items.slice(0, maxRows).map((item) => {
    const flat = flattenRecord(item);
    for (const [k, v] of Object.entries(flat)) {
      if (typeof v === "string" && (/^(url|link|href|image|thumbnail)$/i.test(k) || /_(url|image)$/i.test(k))) {
        const abs = absoluteUrl(v, baseUrl);
        if (abs) flat[k] = abs;
      }
    }
    return flat;
  });

  const counts = new Map<string, number>();
  for (const row of flattened) {
    for (const [key, val] of Object.entries(row)) {
      if (val == null || val === "") continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const priority = ["image", "title", "name", "price", "category", "author", "pubDate", "datePublished", "description", "url", "link"];
  const keys = [...counts.entries()]
    .sort((a, b) => {
      const pa = priority.indexOf(a[0]);
      const pb = priority.indexOf(b[0]);
      if (pa !== -1 || pb !== -1) {
        if (pa === -1) return 1;
        if (pb === -1) return -1;
        return pa - pb;
      }
      return b[1] - a[1] || a[0].localeCompare(b[0]);
    })
    .slice(0, MAX_COLUMNS)
    .map(([key]) => key);

  const columns: Column[] = keys.map((key) => ({
    key,
    label: labelFromKey(key),
    kind: inferColumnKind(key, flattened),
  }));

  const rows: HarvestRow[] = flattened.map((flat, index) => {
    const cells: Record<string, Cell> = {};
    for (const key of keys) cells[key] = flat[key] ?? null;
    const rawId = flat.id ?? flat.sku ?? flat.url ?? flat.link ?? `row-${index + 1}`;
    return { id: String(rawId), cells };
  });

  return { columns, rows };
}

type NamedObjectArray = {
  path: string;
  items: Record<string, unknown>[];
};

export function findNamedObjectArrays(data: unknown, currentPath = "root", depth = 0): NamedObjectArray[] {
  if (depth > 5 || data == null) return [];
  if (Array.isArray(data)) {
    const objects = data.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && !Array.isArray(item) && Object.keys(item).length >= 2,
    );
    if (objects.length >= 2) {
      return [{ path: currentPath, items: objects }];
    }
    return [];
  }
  if (typeof data !== "object") return [];

  const found: NamedObjectArray[] = [];
  const record = data as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (key === "buildId" || key === "__N_SSP" || key === "locale" || key === "locales") continue;
    const nextPath = currentPath === "root" ? key : `${currentPath}.${key}`;
    found.push(...findNamedObjectArrays(value, nextPath, depth + 1));
  }
  return found.sort((a, b) => b.items.length - a.items.length);
}

function getByPath(data: unknown, path: string): Record<string, unknown>[] | null {
  if (path === "root") {
    return Array.isArray(data) ? (data as Record<string, unknown>[]) : null;
  }
  let cur: unknown = data;
  for (const part of path.split(".")) {
    if (!cur || typeof cur !== "object" || Array.isArray(cur)) return null;
    cur = (cur as Record<string, unknown>)[part];
  }
  if (!Array.isArray(cur)) return null;
  return cur.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object" && !Array.isArray(x));
}

function collectJsonLdRecords($: cheerio.CheerioAPI): Record<string, unknown>[] {
  const records: Record<string, unknown>[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as unknown;
      const pushEntity = (entity: unknown) => {
        if (!entity || typeof entity !== "object") return;
        if (Array.isArray(entity)) {
          entity.forEach(pushEntity);
          return;
        }
        const obj = entity as Record<string, unknown>;
        if (Array.isArray(obj["@graph"])) {
          obj["@graph"].forEach(pushEntity);
          return;
        }
        if (obj["@type"] === "ItemList" && Array.isArray(obj.itemListElement)) {
          for (const entry of obj.itemListElement) {
            if (entry && typeof entry === "object") {
              const e = entry as Record<string, unknown>;
              if (e.item && typeof e.item === "object") {
                records.push(e.item as Record<string, unknown>);
              } else {
                records.push(e);
              }
            }
          }
          return;
        }
        if (obj["@type"] === "BreadcrumbList" || obj["@type"] === "WebSite" || obj["@type"] === "Organization") {
          return;
        }
        records.push(obj);
      };
      pushEntity(parsed);
    } catch {
      /* ignore invalid JSON-LD blocks */
    }
  });
  return records;
}

function collectNextDataArrays($: cheerio.CheerioAPI): NamedObjectArray[] {
  const raw = $("script#__NEXT_DATA__").first().html();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rootScope =
      parsed.props && typeof parsed.props === "object"
        ? ((parsed.props as Record<string, unknown>).pageProps ?? parsed.props)
        : parsed;
    return findNamedObjectArrays(rootScope, "pageProps").slice(0, 4);
  } catch {
    return [];
  }
}

function isXmlFeed(text: string, contentType: string): boolean {
  const head = text.trimStart().slice(0, 600).toLowerCase();
  if (contentType.includes("rss") || contentType.includes("atom")) return true;
  return head.includes("<rss") || head.includes("<feed") || head.includes("<urlset");
}

function parseXmlFeed(xml: string, baseUrl: string, maxRows = MAX_DEFAULT_ROWS): PageHarvest | null {
  const $ = cheerio.load(xml, { xmlMode: true });
  const items = $("item").toArray();
  if (items.length > 0) {
    const feedTitle = cleanText($("channel > title").first().text()) || new URL(baseUrl).hostname;
    const rows: HarvestRow[] = items.slice(0, maxRows).map((el, idx) => {
      const node = $(el);
      const link = absoluteUrl(node.find("link").first().text() || node.find("guid").first().text(), baseUrl);
      const descHtml = node.find("description").first().text();
      const descText = cleanText(cheerio.load(descHtml).text()).slice(0, 500);
      const categories = node
        .find("category")
        .toArray()
        .map((c) => cleanText($(c).text()))
        .filter(Boolean)
        .join(", ");
      const title = cleanText(node.find("title").first().text()) || `Mục ${idx + 1}`;
      return {
        id: link || `rss-${idx + 1}`,
        cells: {
          title,
          pubDate: cleanText(node.find("pubDate").first().text() || node.find("dc\\:date").first().text()) || null,
          author: cleanText(node.find("dc\\:creator").first().text() || node.find("author").first().text()) || null,
          category: categories || null,
          description: descText || null,
          url: link,
        },
      };
    });
    return {
      title: feedTitle,
      finalUrl: baseUrl,
      note: `Lấy ${rows.length} bài từ nguồn RSS Feed.`,
      columns: [
        { key: "title", label: "Tiêu đề", kind: "text" },
        { key: "pubDate", label: "Ngày đăng", kind: "text" },
        { key: "author", label: "Tác giả", kind: "text" },
        { key: "category", label: "Chuyên mục", kind: "text" },
        { key: "description", label: "Tóm tắt", kind: "text" },
        { key: "url", label: "Link", kind: "url" },
      ],
      rows,
    };
  }

  const entries = $("entry").toArray();
  if (entries.length > 0) {
    const feedTitle = cleanText($("feed > title").first().text()) || new URL(baseUrl).hostname;
    const rows: HarvestRow[] = entries.slice(0, maxRows).map((el, idx) => {
      const node = $(el);
      const href =
        node.find('link[rel="alternate"]').attr("href") ||
        node.find("link").first().attr("href") ||
        node.find("id").first().text();
      const link = absoluteUrl(href, baseUrl);
      const summaryRaw = node.find("summary").first().text() || node.find("content").first().text();
      const summary = cleanText(cheerio.load(summaryRaw).text()).slice(0, 500);
      return {
        id: link || `atom-${idx + 1}`,
        cells: {
          title: cleanText(node.find("title").first().text()) || `Mục ${idx + 1}`,
          pubDate: cleanText(node.find("updated").first().text() || node.find("published").first().text()) || null,
          author: cleanText(node.find("author > name").first().text()) || null,
          description: summary || null,
          url: link,
        },
      };
    });
    return {
      title: feedTitle,
      finalUrl: baseUrl,
      note: `Lấy ${rows.length} mục từ nguồn Atom Feed.`,
      columns: [
        { key: "title", label: "Tiêu đề", kind: "text" },
        { key: "pubDate", label: "Cập nhật", kind: "text" },
        { key: "author", label: "Tác giả", kind: "text" },
        { key: "description", label: "Tóm tắt", kind: "text" },
        { key: "url", label: "Link", kind: "url" },
      ],
      rows,
    };
  }

  const urls = $("urlset > url, url").toArray();
  if (urls.length > 0) {
    const rows: HarvestRow[] = urls.slice(0, maxRows).map((el, idx) => {
      const node = $(el);
      const loc = absoluteUrl(node.find("loc").first().text(), baseUrl);
      return {
        id: loc || `sitemap-${idx + 1}`,
        cells: {
          url: loc,
          lastmod: cleanText(node.find("lastmod").first().text()) || null,
          changefreq: cleanText(node.find("changefreq").first().text()) || null,
          priority: cleanText(node.find("priority").first().text()) || null,
        },
      };
    });
    return {
      title: `${new URL(baseUrl).hostname} (Sitemap)`,
      finalUrl: baseUrl,
      note: `Lấy ${rows.length} đường dẫn từ XML Sitemap.`,
      columns: [
        { key: "url", label: "Link", kind: "url" },
        { key: "lastmod", label: "Cập nhật cuối", kind: "text" },
        { key: "changefreq", label: "Tần suất", kind: "text" },
        { key: "priority", label: "Ưu tiên", kind: "text" },
      ],
      rows,
    };
  }

  return null;
}

function stableClassList(el: Element): string[] {
  const raw = el.attribs?.class ?? "";
  return raw
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(
      (c) =>
        c.length >= 2 &&
        c.length <= 36 &&
        /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(c) &&
        !/^(active|selected|first|last|odd|even|clearfix|flex|grid|block|hidden|relative|w-|h-|p-|m-|text-|bg-|border-|col-|row-)/.test(c),
    )
    .slice(0, 2);
}

function selectorForElement(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const classes = stableClassList(el);
  if (classes.length > 0) return `${tag}.${classes.join(".")}`;
  return tag;
}

function inferChildFields($: cheerio.CheerioAPI, items: Element[]): SuggestedField[] {
  const sample = items.slice(0, 6);
  const fields: SuggestedField[] = [];

  const titleCandidates = ["h1", "h2", "h3", "h4", "[class*='title']", "[class*='name']", "a[href]"];
  for (const sel of titleCandidates) {
    const hits = sample.filter((el) => cleanText($(el).find(sel).first().text()).length >= 3);
    if (hits.length >= Math.ceil(sample.length * 0.6)) {
      fields.push({ key: "title", label: "Tiêu đề", selector: sel, attr: "text", transform: "text" });
      break;
    }
  }

  const priceCandidates = ["[class*='price']", "[class*='gia']", "[data-price]", ".amount", "[class*='cost']"];
  for (const sel of priceCandidates) {
    const hits = sample.filter((el) => cleanText($(el).find(sel).first().text()).length >= 1);
    if (hits.length >= Math.ceil(sample.length * 0.4)) {
      fields.push({ key: "price", label: "Giá", selector: sel, attr: "text", transform: "price-vnd" });
      break;
    }
  }

  const imgHits = sample.filter((el) => $(el).find("img").length > 0);
  if (imgHits.length >= Math.ceil(sample.length * 0.5)) {
    fields.push({ key: "image", label: "Ảnh", selector: "img", attr: "src", transform: "url" });
  }

  const linkHits = sample.filter((el) => $(el).find("a[href]").addBack("a[href]").length > 0);
  if (linkHits.length >= Math.ceil(sample.length * 0.5)) {
    fields.push({ key: "url", label: "Link", selector: "a[href]", attr: "href", transform: "url" });
  }

  const metaCandidates = [
    { sel: "time", label: "Thời gian", key: "time" },
    { sel: "[class*='date']", label: "Ngày", key: "date" },
    { sel: "[class*='location'], [class*='address'], [class*='area']", label: "Khu vực", key: "location" },
    { sel: "[class*='author'], [class*='seller'], [class*='company']", label: "Nguồn / Tác giả", key: "author" },
    { sel: "p, [class*='desc'], [class*='summary'], [class*='excerpt']", label: "Mô tả", key: "description" },
  ];
  for (const cand of metaCandidates) {
    const hits = sample.filter((el) => cleanText($(el).find(cand.sel).first().text()).length >= 2);
    if (hits.length >= Math.ceil(sample.length * 0.5)) {
      fields.push({ key: cand.key, label: cand.label, selector: cand.sel, attr: "text", transform: "text" });
      if (fields.length >= 7) break;
    }
  }

  return fields;
}

type CardCandidate = {
  selector: string;
  elements: Element[];
  preview: string;
  suggestedFields: SuggestedField[];
};

function discoverCardGroups($: cheerio.CheerioAPI): CardCandidate[] {
  const candidates: CardCandidate[] = [];
  const seenSelectors = new Set<string>();

  $("ul, ol, section, main, div, tbody").each((_, container) => {
    const children = $(container)
      .children()
      .toArray()
      .filter((child): child is Element => child.type === "tag");
    if (children.length < 3 || children.length > 150) return;

    const bySignature = new Map<string, Element[]>();
    for (const child of children) {
      const text = cleanText($(child).text());
      if (text.length < 12 || text.length > 1200) continue;
      if ($(child).find("a[href]").addBack("a[href]").length === 0 && $(child).find("h2, h3, h4").length === 0) continue;
      const sig = selectorForElement(child);
      const list = bySignature.get(sig) ?? [];
      list.push(child);
      bySignature.set(sig, list);
    }

    for (const [childSel, group] of bySignature.entries()) {
      if (group.length < 3) continue;
      const parentId = container.attribs?.id?.trim();
      const parentSel =
        parentId && /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(parentId)
          ? `#${parentId}`
          : selectorForElement(container);
      const fullSelector = childSel.includes(".") ? childSel : `${parentSel} > ${childSel}`;
      if (seenSelectors.has(fullSelector)) continue;

      let matched: Element[] = [];
      try {
        matched = $(fullSelector)
          .toArray()
          .filter((node): node is Element => node.type === "tag");
      } catch {
        continue;
      }
      if (matched.length < 3 || matched.length > 300) continue;
      seenSelectors.add(fullSelector);

      const firstTitle =
        cleanText($(group[0]).find("h1, h2, h3, h4, a").first().text()) ||
        cleanText($(group[0]).text()).slice(0, 80);
      const suggestedFields = inferChildFields($, group);
      candidates.push({
        selector: fullSelector,
        elements: matched,
        preview: firstTitle.slice(0, 90),
        suggestedFields,
      });
    }
  });

  return candidates
    .sort((a, b) => b.suggestedFields.length * 10 + b.elements.length - (a.suggestedFields.length * 10 + a.elements.length))
    .slice(0, 5);
}

function extractTableAt($: cheerio.CheerioAPI, tableIndex: number, baseUrl: string, maxRows = MAX_DEFAULT_ROWS): PageHarvest | null {
  const tables = $("table").toArray();
  const table = tables[tableIndex];
  if (!table) return null;

  const trs = $(table).find("tr").toArray();
  if (trs.length < 2) return null;

  const headerCells = $(trs[0]).find("th, td").toArray();
  const headers = headerCells.map((cell, idx) => cleanText($(cell).text()) || `Cột ${idx + 1}`);
  const colCount = Math.min(Math.max(headers.length, 1), MAX_COLUMNS);
  const keys = Array.from({ length: colCount }, (_, i) => `c${i}`);
  const columns: Column[] = keys.map((key, idx) => ({
    key,
    label: (headers[idx] || `Cột ${idx + 1}`).slice(0, 44),
    kind: "text",
  }));

  let hasLink = false;
  const rows: HarvestRow[] = [];
  for (const tr of trs.slice(1)) {
    if (rows.length >= maxRows) break;
    const cells = $(tr).find("td, th").toArray();
    if (!cleanText($(tr).text())) continue;
    const record: Record<string, Cell> = {};
    keys.forEach((key, idx) => {
      const raw = cleanText($(cells[idx]).text());
      const parsedPrice = parseSmartPriceOrNumber(raw);
      record[key] = parsedPrice ?? (raw || null);
    });
    const href = absoluteUrl($(tr).find("a[href]").first().attr("href"), baseUrl);
    if (href) {
      record.link = href;
      hasLink = true;
    }
    rows.push({ id: href || `table-${tableIndex}-row-${rows.length + 1}`, cells: record });
  }
  if (rows.length === 0) return null;

  for (const col of columns) {
    const vals = rows.map((r) => r.cells[col.key]).filter((v) => v != null && v !== "");
    if (vals.length > 0 && vals.every((v) => typeof v === "number")) {
      col.kind = "number";
    }
  }
  if (hasLink) columns.push({ key: "link", label: "Link", kind: "url" });

  const caption =
    cleanText($(table).find("caption").first().text()) ||
    cleanText($(table).prevAll("h1, h2, h3, h4").first().text()) ||
    cleanText($("h1").first().text()) ||
    cleanText($("title").first().text()) ||
    new URL(baseUrl).hostname;

  return {
    title: caption,
    finalUrl: baseUrl,
    note: `Lấy ${rows.length} dòng từ bảng HTML #${tableIndex + 1}.`,
    columns,
    rows,
  };
}

function extractNodeImage($node: cheerio.Cheerio<AnyNode>, baseUrl: string): string | null {
  const img = $node.find("img").first();
  if (!img.length) return null;
  const raw =
    img.attr("src") ||
    img.attr("data-src") ||
    img.attr("data-lazy-src") ||
    img.attr("srcset")?.split(",")[0]?.trim().split(/\s+/)[0];
  return absoluteUrl(raw, baseUrl);
}

export function extractBySelector($: cheerio.CheerioAPI, selector: string, baseUrl: string, maxRows = MAX_DEFAULT_ROWS): PageHarvest {
  let nodes: cheerio.Cheerio<AnyNode>;
  try {
    nodes = $(selector);
  } catch {
    throw new Error("Bộ chọn CSS không hợp lệ.");
  }
  if (nodes.length === 0) {
    throw new Error("Bộ chọn CSS không khớp phần tử nào trên trang.");
  }

  const elements = nodes.toArray();
  const rows: HarvestRow[] = [];
  let hasPrice = false;
  let hasImage = false;
  let hasUrl = false;

  for (let i = 0; i < elements.length && rows.length < maxRows; i += 1) {
    const node = $(elements[i]);
    const link = absoluteUrl(node.find("a[href]").addBack("a[href]").first().attr("href"), baseUrl);
    const image = extractNodeImage(node, baseUrl);
    const title =
      cleanText(node.find("h1, h2, h3, h4, [class*='title'], [class*='name']").first().text()) ||
      cleanText(node.find("a").first().text()) ||
      cleanText(node.text()).slice(0, 180);
    if (!title) continue;

    const priceText =
      cleanText(node.find("[class*='price'], [class*='gia'], [data-price], .amount").first().text()) ||
      cleanText(node.text());
    const price = parseSmartPriceOrNumber(priceText);
    if (price != null) hasPrice = true;
    if (image) hasImage = true;
    if (link) hasUrl = true;

    rows.push({
      id: link || `sel-${i + 1}`,
      cells: {
        image,
        title: title.slice(0, 240),
        price,
        text: cleanText(node.text()).slice(0, 450) || null,
        url: link,
      },
    });
  }

  if (rows.length === 0) {
    throw new Error("Bộ chọn khớp phần tử nhưng không có nội dung văn bản để trích xuất.");
  }

  const columns: Column[] = [];
  if (hasImage) columns.push({ key: "image", label: "Ảnh", kind: "image" });
  columns.push({ key: "title", label: "Tiêu đề", kind: "text" });
  if (hasPrice) columns.push({ key: "price", label: "Giá", kind: "number" });
  columns.push({ key: "text", label: "Nội dung", kind: "text" });
  if (hasUrl) columns.push({ key: "url", label: "Link", kind: "url" });

  return {
    title: cleanText($("h1").first().text()) || cleanText($("title").first().text()) || new URL(baseUrl).hostname,
    finalUrl: baseUrl,
    note: `Lấy ${rows.length} khối theo bộ chọn "${selector}".`,
    columns,
    rows,
  };
}

export function extractPageLinks($: cheerio.CheerioAPI, baseUrl: string, maxRows = MAX_DEFAULT_ROWS): PageHarvest {
  const seen = new Set<string>();
  const rows: HarvestRow[] = [];
  const baseHost = new URL(baseUrl).hostname;

  $("a[href]").each((_, el) => {
    if (rows.length >= maxRows) return;
    const node = $(el);
    const url = absoluteUrl(node.attr("href"), baseUrl);
    if (!url || seen.has(url)) return;
    const label = cleanText(node.text()) || cleanText(node.attr("title")) || cleanText(node.attr("aria-label"));
    if (!label && !/\.(pdf|xlsx?|csv|docx?|zip)$/i.test(url)) return;
    seen.add(url);

    let host = "";
    let ext = "Trang web";
    try {
      const parsed = new URL(url);
      host = parsed.hostname;
      const fileMatch = parsed.pathname.match(/\.([a-z0-9]{2,5})$/i);
      if (fileMatch) ext = fileMatch[1].toUpperCase();
    } catch {
      /* ignore */
    }

    rows.push({
      id: url,
      cells: {
        title: (label || url).slice(0, 240),
        scope: host === baseHost ? "Nội bộ" : "Ngoài trang",
        fileType: ext,
        url,
      },
    });
  });

  if (rows.length === 0) {
    throw new Error("Không tìm thấy liên kết công khai nào trên trang.");
  }

  return {
    title: cleanText($("title").first().text()) || baseHost,
    finalUrl: baseUrl,
    note: `Trích xuất ${rows.length} liên kết / tài liệu trên trang.`,
    columns: [
      { key: "title", label: "Văn bản liên kết", kind: "text" },
      { key: "scope", label: "Phạm vi", kind: "text" },
      { key: "fileType", label: "Loại", kind: "text" },
      { key: "url", label: "Link", kind: "url" },
    ],
    rows,
  };
}

export function extractPageMetaRow($: cheerio.CheerioAPI, baseUrl: string): PageHarvest {
  const title =
    cleanText($('meta[property="og:title"]').attr("content")) ||
    cleanText($("title").first().text()) ||
    cleanText($("h1").first().text()) ||
    new URL(baseUrl).hostname;
  const h1 = cleanText($("h1").first().text());
  const description =
    cleanText($('meta[name="description"]').attr("content")) ||
    cleanText($('meta[property="og:description"]').attr("content"));
  const image = absoluteUrl($('meta[property="og:image"]').attr("content"), baseUrl);
  const priceMeta =
    cleanText($('meta[property="product:price:amount"]').attr("content")) ||
    cleanText($('meta[property="og:price:amount"]').attr("content"));
  const parsedMetaPrice = priceMeta ? Number(priceMeta.replace(/[^\d.]/g, "")) : null;
  const bodyPrice = parseSmartPriceOrNumber(cleanText($("[class*='price'], [data-price]").first().text()));
  const price = parsedMetaPrice && Number.isFinite(parsedMetaPrice) && parsedMetaPrice > 0 ? parsedMetaPrice : bodyPrice;
  const author =
    cleanText($('meta[name="author"]').attr("content")) ||
    cleanText($("[rel='author'], [class*='author']").first().text());
  const published =
    cleanText($('meta[property="article:published_time"]').attr("content")) ||
    cleanText($("time").first().attr("datetime")) ||
    cleanText($("time").first().text());

  return {
    title,
    finalUrl: baseUrl,
    note: "Trích xuất thông tin chi tiết trang đơn (Meta / OpenGraph / Nội dung chính).",
    columns: [
      { key: "image", label: "Ảnh", kind: "image" },
      { key: "title", label: "Tiêu đề", kind: "text" },
      { key: "h1", label: "H1", kind: "text" },
      { key: "price", label: "Giá", kind: "number" },
      { key: "author", label: "Tác giả / Nguồn", kind: "text" },
      { key: "published", label: "Thời gian", kind: "text" },
      { key: "description", label: "Mô tả", kind: "text" },
      { key: "url", label: "Link", kind: "url" },
    ],
    rows: [
      {
        id: baseUrl,
        cells: {
          image,
          title,
          h1: h1 || null,
          price: price ?? null,
          author: author || null,
          published: published || null,
          description: description || null,
          url: baseUrl,
        },
      },
    ],
  };
}

export function inspectPayload(text: string, finalUrl: string, contentType: string): PageInspection {
  const trimmed = text.trim();
  const sources: DiscoveredSource[] = [];
  const host = new URL(finalUrl).hostname;

  const looksJson =
    (contentType.includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[")) &&
    !contentType.includes("html");
  if (looksJson) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const arrays = findNamedObjectArrays(parsed);
      for (const arr of arrays.slice(0, 5)) {
        const sampleKeys = Object.keys(flattenRecord(arr.items[0] ?? {})).slice(0, 6);
        const firstVal = cleanText(String(arr.items[0]?.title ?? arr.items[0]?.name ?? sampleKeys.join(", ")));
        sources.push({
          id: `json:${arr.path}`,
          kind: "json-api",
          label: arr.path === "root" ? "Danh sách JSON gốc" : `Mảng JSON (${arr.path})`,
          description: `Phát hiện ${arr.items.length} bản ghi JSON có cấu trúc.`,
          itemCount: arr.items.length,
          sampleColumns: sampleKeys,
          samplePreview: firstVal.slice(0, 90),
        });
      }
      return { title: host, finalUrl, contentType, sources };
    } catch {
      /* fallback to XML/HTML */
    }
  }

  if (isXmlFeed(trimmed, contentType)) {
    const feed = parseXmlFeed(trimmed, finalUrl);
    if (feed && feed.rows.length > 0) {
      sources.push({
        id: "rss",
        kind: "rss-feed",
        label: "Nguồn cấp RSS / Atom / Sitemap",
        description: feed.note ?? `Phát hiện ${feed.rows.length} mục XML.`,
        itemCount: feed.rows.length,
        sampleColumns: feed.columns.map((c) => c.label),
        samplePreview: String(feed.rows[0]?.cells.title ?? feed.rows[0]?.cells.url ?? ""),
      });
      return { title: feed.title, finalUrl, contentType, sources };
    }
  }

  const $ = cheerio.load(text);
  const pageTitle = cleanText($("h1").first().text()) || cleanText($("title").first().text()) || host;

  const jsonLd = collectJsonLdRecords($);
  if (jsonLd.length > 0) {
    const built = buildTableFromRecords(jsonLd, finalUrl, 10);
    sources.push({
      id: "json-ld",
      kind: "json-ld",
      label: "Dữ liệu chuẩn Schema.org (JSON-LD)",
      description: `Dữ liệu sản phẩm/bài viết nhúng sẵn trên trang (${jsonLd.length} mục). Độ chính xác rất cao.`,
      itemCount: jsonLd.length,
      sampleColumns: built.columns.map((c) => c.label).slice(0, 6),
      samplePreview: String(built.rows[0]?.cells.name ?? built.rows[0]?.cells.title ?? ""),
    });
  }

  const nextArrays = collectNextDataArrays($);
  for (const arr of nextArrays) {
    const built = buildTableFromRecords(arr.items, finalUrl, 10);
    sources.push({
      id: `next-data:${arr.path}`,
      kind: "next-data",
      label: `Dữ liệu Next.js SSR (${arr.path})`,
      description: `Bóc trực tiếp từ state ứng dụng (${arr.items.length} bản ghi), lấy đủ cả trường ẩn.`,
      itemCount: arr.items.length,
      sampleColumns: built.columns.map((c) => c.label).slice(0, 6),
      samplePreview: String(built.rows[0]?.cells.title ?? built.rows[0]?.cells.name ?? ""),
    });
  }

  $("table").each((idx, tableEl) => {
    const rowCount = $(tableEl).find("tr").length;
    if (rowCount < 2) return;
    const parsed = extractTableAt($, idx, finalUrl, 5);
    if (!parsed || parsed.rows.length === 0) return;
    sources.push({
      id: `table:${idx}`,
      kind: "html-table",
      label: `Bảng dữ liệu HTML #${idx + 1}`,
      description: `${parsed.title} · khoảng ${rowCount - 1} dòng dữ liệu.`,
      itemCount: rowCount - 1,
      selector: `table:nth-of-type(${idx + 1}) tr`,
      sampleColumns: parsed.columns.map((c) => c.label).slice(0, 6),
      samplePreview: Object.values(parsed.rows[0]?.cells ?? {})
        .filter(Boolean)
        .slice(0, 3)
        .join(" · ")
        .slice(0, 90),
    });
  });

  const cardGroups = discoverCardGroups($);
  cardGroups.forEach((card, idx) => {
    sources.push({
      id: `cards:${idx}`,
      kind: "repeating-cards",
      label: `Danh sách thẻ lặp #${idx + 1} (${card.selector})`,
      description: `Phát hiện ${card.elements.length} khối lặp lại cùng cấu trúc.`,
      itemCount: card.elements.length,
      selector: card.selector,
      sampleColumns: card.suggestedFields.map((f) => f.label),
      samplePreview: card.preview,
      suggestedFields: card.suggestedFields,
    });
  });

  const linkCount = $("a[href]").length;
  if (linkCount > 0) {
    sources.push({
      id: "links",
      kind: "page-links",
      label: "Danh sách liên kết & tài liệu trên trang",
      description: `Quét toàn bộ đường dẫn bài viết, file PDF/Excel công khai trên trang.`,
      itemCount: Math.min(linkCount, MAX_DEFAULT_ROWS),
      sampleColumns: ["Văn bản liên kết", "Phạm vi", "Loại", "Link"],
      samplePreview: pageTitle,
    });
  }

  sources.push({
    id: "meta",
    kind: "page-meta",
    label: "Thông tin trang chi tiết (Meta / OpenGraph)",
    description: "Lấy 1 dòng tổng hợp: Tiêu đề, Giá, Tác giả, Mô tả — phù hợp khi quét danh sách URL sản phẩm.",
    itemCount: 1,
    sampleColumns: ["Tiêu đề", "Giá", "Tác giả / Nguồn", "Mô tả", "Link"],
    samplePreview: pageTitle,
  });

  return { title: pageTitle, finalUrl, contentType, sources };
}

export function extractPayload(
  text: string,
  finalUrl: string,
  contentType: string,
  options: ExtractTargetOptions = {},
): PageHarvest {
  const maxRows = options.maxRows ?? MAX_DEFAULT_ROWS;
  const targetId = options.targetId?.trim() || "auto";
  const rowSelector = options.rowSelector?.trim() || "";
  const trimmed = text.trim();
  const host = new URL(finalUrl).hostname;

  if (targetId.startsWith("json:")) {
    const parsed = JSON.parse(trimmed) as unknown;
    const path = targetId.slice("json:".length);
    const items = getByPath(parsed, path) ?? findNamedObjectArrays(parsed)[0]?.items;
    if (!items || items.length === 0) throw new Error("Không tìm thấy mảng dữ liệu tại đường dẫn JSON đã chọn.");
    const table = buildTableFromRecords(items, finalUrl, maxRows);
    return {
      title: host,
      finalUrl,
      note: `Lấy ${table.rows.length} dòng từ JSON (${path}).`,
      columns: table.columns,
      rows: table.rows,
    };
  }

  if (targetId === "rss" || (targetId === "auto" && isXmlFeed(trimmed, contentType))) {
    const feed = parseXmlFeed(trimmed, finalUrl, maxRows);
    if (feed) return feed;
    if (targetId === "rss") throw new Error("Không đọc được nguồn RSS / Atom / Sitemap từ địa chỉ này.");
  }

  const looksJson =
    (contentType.includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[")) &&
    !contentType.includes("html");
  if (targetId === "auto" && looksJson) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const best = findNamedObjectArrays(parsed)[0];
      if (!best) throw new Error("Không thấy danh sách bản ghi trong JSON.");
      const table = buildTableFromRecords(best.items, finalUrl, maxRows);
      return {
        title: host,
        finalUrl,
        note: `Lấy ${table.rows.length} dòng từ JSON công khai (${best.path}).`,
        columns: table.columns,
        rows: table.rows,
      };
    } catch (err) {
      if (!contentType.includes("html") && !trimmed.includes("<html")) throw err;
    }
  }

  const $ = cheerio.load(text);
  const pageTitle = cleanText($("h1").first().text()) || cleanText($("title").first().text()) || host;

  if (rowSelector) {
    return extractBySelector($, rowSelector, finalUrl, maxRows);
  }

  if (targetId === "json-ld") {
    const records = collectJsonLdRecords($);
    if (records.length === 0) throw new Error("Trang không có dữ liệu JSON-LD.");
    const table = buildTableFromRecords(records, finalUrl, maxRows);
    return {
      title: pageTitle,
      finalUrl,
      note: `Lấy ${table.rows.length} mục từ dữ liệu chuẩn Schema.org (JSON-LD).`,
      columns: table.columns,
      rows: table.rows,
    };
  }

  if (targetId.startsWith("next-data:")) {
    const path = targetId.slice("next-data:".length);
    const nextArrays = collectNextDataArrays($);
    const hit = nextArrays.find((a) => a.path === path) ?? nextArrays[0];
    if (!hit) throw new Error("Không tìm thấy dữ liệu Next.js tại đường dẫn này.");
    const table = buildTableFromRecords(hit.items, finalUrl, maxRows);
    return {
      title: pageTitle,
      finalUrl,
      note: `Lấy ${table.rows.length} bản ghi từ Next.js state (${hit.path}).`,
      columns: table.columns,
      rows: table.rows,
    };
  }

  if (targetId.startsWith("table:")) {
    const idx = Number(targetId.slice("table:".length));
    const parsed = Number.isInteger(idx) && idx >= 0 ? extractTableAt($, idx, finalUrl, maxRows) : null;
    if (!parsed) throw new Error("Không đọc được bảng HTML đã chọn.");
    return parsed;
  }

  if (targetId === "links") {
    return extractPageLinks($, finalUrl, maxRows);
  }

  if (targetId === "meta") {
    return extractPageMetaRow($, finalUrl);
  }

  // Auto fallback cascade: Best HTML Table -> JSON-LD (if >= 2 items) -> Next.js data -> Repeating Cards -> Single JSON-LD/Meta
  const tables = $("table").toArray();
  let bestTableIdx = -1;
  let bestTableRows = 0;
  tables.forEach((t, idx) => {
    const count = $(t).find("tr").length;
    if (count > bestTableRows) {
      bestTableRows = count;
      bestTableIdx = idx;
    }
  });
  if (bestTableIdx >= 0 && bestTableRows >= 3) {
    const table = extractTableAt($, bestTableIdx, finalUrl, maxRows);
    if (table && table.rows.length >= 2) return table;
  }

  const jsonLd = collectJsonLdRecords($);
  if (jsonLd.length >= 2) {
    const table = buildTableFromRecords(jsonLd, finalUrl, maxRows);
    return {
      title: pageTitle,
      finalUrl,
      note: `Tự động lấy ${table.rows.length} mục từ dữ liệu Schema.org (JSON-LD) trên trang.`,
      columns: table.columns,
      rows: table.rows,
    };
  }

  const nextArrays = collectNextDataArrays($);
  if (nextArrays.length > 0 && nextArrays[0].items.length >= 3) {
    const table = buildTableFromRecords(nextArrays[0].items, finalUrl, maxRows);
    return {
      title: pageTitle,
      finalUrl,
      note: `Tự động lấy ${table.rows.length} mục từ dữ liệu ứng dụng Next.js (${nextArrays[0].path}).`,
      columns: table.columns,
      rows: table.rows,
    };
  }

  const cardGroups = discoverCardGroups($);
  if (cardGroups.length > 0) {
    return extractBySelector($, cardGroups[0].selector, finalUrl, maxRows);
  }

  if (jsonLd.length === 1) {
    const table = buildTableFromRecords(jsonLd, finalUrl, maxRows);
    return {
      title: pageTitle,
      finalUrl,
      note: "Lấy thông tin đối tượng từ JSON-LD trên trang.",
      columns: table.columns,
      rows: table.rows,
    };
  }

  throw new Error(
    "Không tự nhận diện được danh sách lặp hay bảng dữ liệu. Hãy bấm 'Khám phá trang' để chọn nguồn dữ liệu hoặc nhập bộ chọn CSS.",
  );
}
