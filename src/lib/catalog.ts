import type { CrawlMode, CustomFieldRule } from "./custom-scraper.ts";

export type SourceId = "chotot" | "page";

export type FormState = {
  source: SourceId;
  q: string;
  category: string;
  region: string;
  priceFrom: string;
  priceTo: string;
  pages: number;
  pageUrl: string;
  rowSelector: string;
  targetId: string;
  userAgent: "desktop" | "mobile";
  crawlMode: CrawlMode;
  batchUrls: string;
  startPage: number;
  maxPages: number;
  nextSelector: string;
  useCustomSchema: boolean;
  customFields: CustomFieldRule[];
};

export type Preset = {
  id: string;
  label: string;
  form: Pick<FormState, "q" | "category" | "region" | "priceFrom" | "priceTo" | "pages">;
};

export const DEFAULT_FORM: FormState = {
  source: "chotot",
  q: "",
  category: "5070",
  region: "13000",
  priceFrom: "10",
  priceTo: "18",
  pages: 2,
  pageUrl: "",
  rowSelector: "",
  targetId: "auto",
  userAgent: "desktop",
  crawlMode: "single",
  batchUrls: "",
  startPage: 1,
  maxPages: 2,
  nextSelector: "",
  useCustomSchema: false,
  customFields: [
    { id: "default-title", key: "title", label: "Tiêu đề", selector: "h2, h3, a", attr: "text", transform: "text" },
    { id: "default-price", key: "price", label: "Giá", selector: ".price, [data-price]", attr: "text", transform: "price-vnd" },
    { id: "default-url", key: "url", label: "Link", selector: "a[href]", attr: "href", transform: "url" },
  ],
};

export type WebPreset = {
  id: string;
  label: string;
  url: string;
  targetId: string;
  rowSelector: string;
};

export const WEB_PRESETS: WebPreset[] = [
  {
    id: "hn-rss",
    label: "Hacker News (RSS)",
    url: "https://hnrss.org/frontpage",
    targetId: "rss",
    rowSelector: "",
  },
  {
    id: "wiki-provinces",
    label: "Bảng Tỉnh thành VN (Wiki)",
    url: "https://vi.wikipedia.org/wiki/T%E1%BB%89nh_th%C3%A0nh_Vi%E1%BB%87t_Nam",
    targetId: "auto",
    rowSelector: "",
  },
  {
    id: "npm-json",
    label: "Tìm gói Scraping (JSON API)",
    url: "https://registry.npmjs.org/-/v1/search?text=crawler&size=25",
    targetId: "auto",
    rowSelector: "",
  },
];

export const PRESETS: Preset[] = [
  {
    id: "pc",
    label: "PC cũ 10–18 triệu",
    form: { q: "", category: "5070", region: "13000", priceFrom: "10", priceTo: "18", pages: 2 },
  },
  {
    id: "laptop",
    label: "Laptop đến 15 triệu",
    form: { q: "", category: "5030", region: "13000", priceFrom: "", priceTo: "15", pages: 2 },
  },
  {
    id: "phone",
    label: "Điện thoại 3–8 triệu",
    form: { q: "", category: "5010", region: "13000", priceFrom: "3", priceTo: "8", pages: 2 },
  },
  {
    id: "bike",
    label: "Xe máy đến 20 triệu",
    form: { q: "", category: "2020", region: "13000", priceFrom: "", priceTo: "20", pages: 2 },
  },
];

export const CATEGORIES: { id: string; name: string }[] = [
  { id: "5070", name: "Máy tính để bàn" },
  { id: "5030", name: "Laptop" },
  { id: "5040", name: "Máy tính bảng" },
  { id: "5010", name: "Điện thoại" },
  { id: "5060", name: "Phụ kiện máy tính" },
  { id: "5020", name: "Tivi, âm thanh" },
  { id: "5050", name: "Máy ảnh, máy quay" },
  { id: "2020", name: "Xe máy" },
  { id: "2010", name: "Ô tô" },
  { id: "1010", name: "Căn hộ / chung cư" },
  { id: "1020", name: "Nhà ở" },
  { id: "", name: "Mọi danh mục" },
];

export const POPULAR_REGION_IDS = ["13000", "12000", "3017", "5027", "4019", "2013", "2011", "9057"];

export const REGIONS: { id: string; name: string }[] = [
  { id: "5024", name: "An Giang" },
  { id: "2010", name: "Bà Rịa - Vũng Tàu" },
  { id: "2011", name: "Bình Dương" },
  { id: "2012", name: "Bình Phước" },
  { id: "7042", name: "Bình Thuận" },
  { id: "7043", name: "Bình Định" },
  { id: "5025", name: "Bạc Liêu" },
  { id: "10060", name: "Bắc Giang" },
  { id: "10059", name: "Bắc Kạn" },
  { id: "1001", name: "Bắc Ninh" },
  { id: "5026", name: "Bến Tre" },
  { id: "10061", name: "Cao Bằng" },
  { id: "5028", name: "Cà Mau" },
  { id: "5027", name: "Cần Thơ" },
  { id: "9056", name: "Gia Lai" },
  { id: "10062", name: "Hà Giang" },
  { id: "1003", name: "Hà Nam" },
  { id: "12000", name: "Hà Nội" },
  { id: "8049", name: "Hà Tĩnh" },
  { id: "1005", name: "Hòa Bình" },
  { id: "1006", name: "Hưng Yên" },
  { id: "1004", name: "Hải Dương" },
  { id: "4019", name: "Hải Phòng" },
  { id: "5030", name: "Hậu Giang" },
  { id: "7044", name: "Khánh Hòa" },
  { id: "5031", name: "Kiên Giang" },
  { id: "9055", name: "Kon Tum" },
  { id: "11068", name: "Lai Châu" },
  { id: "5032", name: "Long An" },
  { id: "11069", name: "Lào Cai" },
  { id: "9057", name: "Lâm Đồng" },
  { id: "10063", name: "Lạng Sơn" },
  { id: "4020", name: "Nam Định" },
  { id: "8050", name: "Nghệ An" },
  { id: "1007", name: "Ninh Bình" },
  { id: "7045", name: "Ninh Thuận" },
  { id: "1002", name: "Phú Thọ" },
  { id: "7046", name: "Phú Yên" },
  { id: "6038", name: "Quảng Bình" },
  { id: "3016", name: "Quảng Nam" },
  { id: "7047", name: "Quảng Ngãi" },
  { id: "10130", name: "Quảng Ninh" },
  { id: "6039", name: "Quảng Trị" },
  { id: "5033", name: "Sóc Trăng" },
  { id: "11070", name: "Sơn La" },
  { id: "8051", name: "Thanh Hóa" },
  { id: "4021", name: "Thái Bình" },
  { id: "10064", name: "Thái Nguyên" },
  { id: "6040", name: "Thừa Thiên Huế" },
  { id: "5034", name: "Tiền Giang" },
  { id: "13000", name: "Tp Hồ Chí Minh" },
  { id: "5035", name: "Trà Vinh" },
  { id: "10065", name: "Tuyên Quang" },
  { id: "2014", name: "Tây Ninh" },
  { id: "5036", name: "Vĩnh Long" },
  { id: "1008", name: "Vĩnh Phúc" },
  { id: "11071", name: "Yên Bái" },
  { id: "11067", name: "Điện Biên" },
  { id: "3017", name: "Đà Nẵng" },
  { id: "9053", name: "Đắk Lắk" },
  { id: "9054", name: "Đắk Nông" },
  { id: "2013", name: "Đồng Nai" },
  { id: "5029", name: "Đồng Tháp" },
];

export function regionName(id: string): string {
  if (!id) return "Toàn quốc";
  return REGIONS.find((region) => region.id === id)?.name ?? "Tỉnh đã chọn";
}

export function categoryName(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.name ?? "Mọi danh mục";
}

export function showSpecColumns(category: string, q: string): boolean {
  if (/^50/.test(category)) return true;
  return /pc|laptop|máy tính|may tinh|vga|rtx|ryzen|iphone|điện thoại/i.test(q);
}
