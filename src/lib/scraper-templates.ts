import type { CrawlMode, CustomFieldRule } from "./custom-scraper.ts";

export type ScraperTemplate = {
  id: string;
  name: string;
  builtIn?: boolean;
  crawlMode: CrawlMode;
  pageUrl: string;
  batchUrls: string;
  startPage: number;
  maxPages: number;
  nextSelector: string;
  targetId: string;
  rowSelector: string;
  useCustomSchema: boolean;
  customFields: CustomFieldRule[];
  userAgent: "desktop" | "mobile";
};

export const BUILT_IN_TEMPLATES: ScraperTemplate[] = [
  {
    id: "tpl-books-catalog",
    name: "Cửa hàng Sách mẫu (Tách Giá + Ảnh + Tự sang trang)",
    builtIn: true,
    crawlMode: "pagination",
    pageUrl: "https://books.toscrape.com/catalogue/page-1.html",
    batchUrls: "",
    startPage: 1,
    maxPages: 2,
    nextSelector: "li.next > a",
    targetId: "auto",
    rowSelector: "article.product_pod",
    useCustomSchema: true,
    userAgent: "desktop",
    customFields: [
      { id: "f1", key: "image", label: "Ảnh bìa", selector: "img", attr: "src", transform: "url" },
      { id: "f2", key: "title", label: "Tên sách", selector: "h3 a", attr: "title", transform: "text" },
      { id: "f3", key: "price", label: "Giá (£)", selector: ".price_color", attr: "text", transform: "number" },
      { id: "f4", key: "stock", label: "Tồn kho", selector: ".availability", attr: "text", transform: "text" },
      { id: "f5", key: "url", label: "Link sách", selector: "h3 a", attr: "href", transform: "url" },
    ],
  },
  {
    id: "tpl-hn-multipage",
    name: "Hacker News (Quét 2 trang qua ?p={page})",
    builtIn: true,
    crawlMode: "pagination",
    pageUrl: "https://news.ycombinator.com/?p={page}",
    batchUrls: "",
    startPage: 1,
    maxPages: 2,
    nextSelector: "",
    targetId: "auto",
    rowSelector: "tr.athing",
    useCustomSchema: true,
    userAgent: "desktop",
    customFields: [
      { id: "h1", key: "rank", label: "Hạng", selector: ".rank", attr: "text", transform: "number" },
      { id: "h2", key: "title", label: "Tiêu đề bài", selector: ".titleline > a", attr: "text", transform: "text" },
      { id: "h3", key: "domain", label: "Tên miền", selector: ".sitestr", attr: "text", transform: "text" },
      { id: "h4", key: "url", label: "Link", selector: ".titleline > a", attr: "href", transform: "url" },
    ],
  },
  {
    id: "tpl-quotes-tags",
    name: "Quotes & Tác giả (Custom CSS + Regex)",
    builtIn: true,
    crawlMode: "pagination",
    pageUrl: "https://quotes.toscrape.com/page/{page}/",
    batchUrls: "",
    startPage: 1,
    maxPages: 2,
    nextSelector: "",
    targetId: "auto",
    rowSelector: "div.quote",
    useCustomSchema: true,
    userAgent: "desktop",
    customFields: [
      { id: "q1", key: "quote", label: "Trích dẫn", selector: "span.text", attr: "text", transform: "text" },
      { id: "q2", key: "author", label: "Tác giả", selector: "small.author", attr: "text", transform: "text" },
      { id: "q3", key: "tags", label: "Chủ đề", selector: "meta.keywords", attr: "content", transform: "text" },
    ],
  },
];
