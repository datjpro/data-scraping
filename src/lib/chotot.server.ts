import { extractAllDomainSpecs } from "@/lib/domain-extractors";
import type { ChototPage, HarvestRow } from "@/lib/columns";

export type ChototQuery = {
  q: string;
  category: string;
  region: string;
  priceFromVnd: number | null;
  priceToVnd: number | null;
  offset: number;
};

const GATEWAY = "https://gateway.chotot.com/v1/public/ad-listing";
const PAGE_SIZE = 50;

function asString(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function conditionLabel(value: unknown): string {
  const code = typeof value === "number" ? value : Number(value);
  if (code === 1) return "Mới";
  if (code === 2) return "Đã qua sử dụng";
  return "";
}

function postedLabel(ad: Record<string, unknown>): string {
  const ms = asNumber(ad.list_time);
  if (ms && ms > 1_000_000_000_000) {
    const date = new Date(ms);
    const parts = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour12: false,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(date);
    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
    return `${part("day")}/${part("month")}/${part("year")} ${part("hour")}:${part("minute")}`;
  }
  return asString(ad.date);
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function inPrice(price: number | null, query: ChototQuery): boolean {
  if (query.priceFromVnd == null && query.priceToVnd == null) return true;
  if (price == null || price <= 0) return false;
  if (query.priceFromVnd != null && price < query.priceFromVnd) return false;
  if (query.priceToVnd != null && price > query.priceToVnd) return false;
  return true;
}

function mapAd(ad: Record<string, unknown>, query: ChototQuery): HarvestRow | null {
  const listId = asString(ad.list_id) || asString(ad.ad_id);
  if (!listId) return null;
  const rawPrice = asNumber(ad.price);
  const price = rawPrice != null && rawPrice > 0 ? rawPrice : null;
  if (!inPrice(price, query)) return null;

  const title = asString(ad.subject) || "Tin không tiêu đề";
  const body = asString(ad.body);
  const specs = extractAllDomainSpecs(title, body, price);
  const rating = asNumber(ad.average_rating_for_seller) ?? asNumber(ad.average_rating);
  const ratingCount = asNumber(ad.total_rating_for_seller) ?? asNumber(ad.total_rating);
  const district = asString(ad.area_name);

  return {
    id: listId,
    cells: {
      image: asString(ad.image) || asString(ad.thumbnail_image) || null,
      title,
      price,
      cpu: specs.cpu || null,
      ram: specs.ram || null,
      vga: specs.vga || null,
      storage: specs.storage || null,
      psu: specs.psu || null,
      screen: specs.screen || null,
      mobileCapacity: specs.mobileCapacity || null,
      battery: specs.battery || null,
      variant: specs.variant || null,
      warranty: specs.warranty || null,
      year: specs.year || null,
      odoKm: specs.odoKm,
      engineGear: specs.engineGear || null,
      areaM2: specs.areaM2,
      pricePerM2Trieu: specs.pricePerM2Trieu,
      rooms: specs.rooms || null,
      legal: specs.legal || null,
      condition: conditionLabel(ad.elt_condition) || null,
      district: district || null,
      city: asString(ad.region_name) || null,
      ward: asString(ad.ward_name) || null,
      seller: asString(ad.account_name) || asString(ad.full_name) || null,
      sellerType: ad.company_ad === true ? "Cửa hàng" : "Cá nhân",
      rating: rating != null ? `${rating}${ratingCount != null ? ` (${ratingCount})` : ""}` : null,
      posted: postedLabel(ad) || null,
      category: asString(ad.category_name) || null,
      url: `https://www.chotot.com/${listId}.htm`,
      body: body ? clip(body, 1500) : null,
      id: listId,
    },
  };
}

function priceParam(query: ChototQuery): string | null {
  if (query.priceFromVnd == null && query.priceToVnd == null) return null;
  const from = query.priceFromVnd == null ? "*" : String(query.priceFromVnd);
  const to = query.priceToVnd == null ? "*" : String(query.priceToVnd);
  return `${from}-${to}`;
}

export async function readChototPage(query: ChototQuery): Promise<ChototPage> {
  const params = new URLSearchParams();
  params.set("limit", String(PAGE_SIZE));
  params.set("o", String(query.offset));
  params.set("st", "s");
  if (query.category) params.set("cg", query.category);
  if (query.region) params.set("region_v2", query.region);
  if (query.q.trim()) params.set("q", query.q.trim());
  const price = priceParam(query);
  if (price) params.set("price", price);

  let response: Response;
  try {
    response = await fetch(`${GATEWAY}?${params.toString()}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": "vi-VN,vi;q=0.9",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("Không kết nối được Chợ Tốt. Thử lại sau ít giây.");
  }

  if (response.status === 429) {
    throw new Error("Chợ Tốt đang giới hạn lượt đọc. Đợi một lát rồi gặt lại.");
  }
  if (!response.ok) {
    throw new Error(`Chợ Tốt trả về lỗi ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Chợ Tốt không trả về danh sách đọc được.");
  }

  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const ads = Array.isArray(record.ads) ? record.ads : [];
  const rows: HarvestRow[] = [];
  for (const ad of ads) {
    if (!ad || typeof ad !== "object") continue;
    const row = mapAd(ad as Record<string, unknown>, query);
    if (row) rows.push(row);
  }

  const total = asNumber(record.total);
  return { total, rawCount: ads.length, rows };
}
