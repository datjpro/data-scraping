//#region node_modules/.nitro/vite/services/ssr/assets/chotot.server-BMUNxTn6.js
var EMPTY = {
	cpu: "",
	ram: "",
	vga: "",
	storage: "",
	psu: "",
	screen: ""
};
function clean(text) {
	return text.replace(/\s+/g, " ").trim();
}
function tidyCpu(raw) {
	let s = clean(raw);
	s = s.replace(/^intel\s+core\s+/i, "Intel Core ");
	s = s.replace(/^core\s+ultra/i, "Core Ultra");
	s = s.replace(/^ryzen/i, "Ryzen");
	s = s.replace(/^xeon/i, "Xeon");
	s = s.replace(/^apple\s+/i, "Apple ");
	s = s.replace(/^i([3579])\s*-?\s*/i, "i$1-");
	s = s.replace(/(\d)([a-z]{1,3})$/i, (_, digit, suffix) => digit + suffix.toUpperCase());
	return s;
}
function tidyGpu(raw) {
	return clean(raw).replace(/^rtx/i, "RTX").replace(/^gtx/i, "GTX").replace(/^rx/i, "RX").replace(/^arc/i, "Arc").replace(/^(RTX|GTX|RX|Arc)(?=\d)/, "$1 ").replace(/(\d)(Ti|Super|XTX|XT|GRE)\b/, "$1 $2").replace(/\bti\b/i, "Ti").replace(/\bsuper\b/i, "Super").replace(/\bxtx\b/i, "XTX").replace(/\bxt\b/i, "XT").replace(/\bgre\b/i, "GRE");
}
function extractCpu(text) {
	for (const pattern of [
		/ryzen\s*[3579]\s*\d{3,5}[a-z0-9]*/i,
		/intel\s*core\s*ultra\s*\d\s*\d{3}[a-z]*/i,
		/core\s*ultra\s*\d\s*\d{3}[a-z]*/i,
		/i[3579]\s*-?\s*\d{4,5}[a-z]{0,3}/i,
		/xeon\s*[a-z]?\d{3,5}[a-z0-9-]*/i,
		/apple\s*m[1-5]\s*(?:pro|max|ultra)?/i,
		/\bm[1-5]\s*(?:pro|max|ultra)\b/i
	]) {
		const hit = text.match(pattern);
		if (hit) return tidyCpu(hit[0]);
	}
	return "";
}
function extractGpu(text) {
	for (const pattern of [
		/rtx\s*\d{3,4}\s*(?:ti|super)?/i,
		/gtx\s*\d{3,4}\s*(?:ti|super)?/i,
		/rx\s*\d{3,4}\s*(?:xt|xtx|gre)?/i,
		/arc\s*a\d{3}/i,
		/iris\s*xe/i,
		/vega\s*\d{1,2}/i
	]) {
		const hit = text.match(pattern);
		if (hit) return tidyGpu(hit[0]);
	}
	return "";
}
function extractRam(text) {
	const labeled = text.match(/ram\s*[:\-]?\s*(\d{1,3})\s*gb/i) ?? text.match(/(\d{1,3})\s*gb\s*(?:ddr[345]|ram|bus)/i);
	if (labeled) return `${labeled[1]} GB`;
	const sticks = text.match(/(\d)\s*x\s*(\d{1,2})\s*gb/i);
	if (sticks) {
		const total = Number(sticks[1]) * Number(sticks[2]);
		if (total >= 4 && total <= 256) return `${total} GB`;
	}
	const sizes = [...text.matchAll(/(?<![.\d])(\d{1,3})\s*gb\b/gi)];
	for (const hit of sizes) {
		const n = Number(hit[1]);
		if (![
			4,
			6,
			8,
			12,
			16,
			24,
			32,
			48,
			64,
			96
		].includes(n)) continue;
		const around = text.slice(Math.max(0, hit.index ?? 0) - 12, (hit.index ?? 0) + hit[0].length + 8);
		if (/ssd|hdd|nvme|m\.?2/i.test(around)) continue;
		return `${n} GB`;
	}
	return "";
}
function extractStorage(text) {
	const hits = [];
	for (const hit of text.matchAll(/(nvme|ssd|hdd|m\.2|m2)?\s*(\d+(?:[.,]\d+)?)\s*(tb|gb)\b/gi)) {
		const kindRaw = (hit[1] ?? "").toLowerCase();
		const amount = Number(hit[2].replace(",", "."));
		const unit = hit[3].toUpperCase();
		if (!Number.isFinite(amount) || amount <= 0) continue;
		const gb = unit === "TB" ? amount * 1024 : amount;
		const kind = kindRaw === "m.2" || kindRaw === "m2" || kindRaw === "nvme" ? "NVMe" : kindRaw === "ssd" ? "SSD" : kindRaw === "hdd" ? "HDD" : "";
		if (!kind && gb <= 96) continue;
		const size = unit === "TB" ? `${String(amount).replace(".", ",")} TB` : `${Math.round(amount)} GB`;
		const label = kind ? `${kind} ${size}` : size;
		if (!hits.includes(label)) hits.push(label);
		if (hits.length === 3) break;
	}
	return hits.join(" + ");
}
function extractPsu(text) {
	const found = [];
	for (const hit of text.matchAll(/(nguồn|nguon|psu|công suất|cong suat)?[^.\n]{0,24}?(\d{3,4})\s*w\b/gi)) {
		const n = Number(hit[2]);
		if (n < 250 || n > 1600) continue;
		found.push({
			n,
			near: Boolean(hit[1])
		});
	}
	const pick = found.find((item) => item.near) ?? found[0];
	return pick ? `${pick.n}W` : "";
}
function extractScreen(text) {
	const hit = text.match(/màn(?:\s*hình)?\s*[:\-]?\s*(\d{2}(?:[.,]\d)?)\s*(?:inch|"|”|in\b)?/i) ?? text.match(/(\d{2}(?:[.,]\d)?)\s*(?:inch|"|”)/i);
	if (!hit) return "";
	const n = Number(hit[1].replace(",", "."));
	if (n < 13 || n > 49) return "";
	return `${String(n).replace(".", ",")} inch`;
}
function extractSpecs(title, body) {
	const text = clean(`${title}\n${body}`);
	if (!text) return EMPTY;
	return {
		cpu: extractCpu(text),
		ram: extractRam(text),
		vga: extractGpu(text),
		storage: extractStorage(text),
		psu: extractPsu(text),
		screen: extractScreen(text)
	};
}
var GATEWAY = "https://gateway.chotot.com/v1/public/ad-listing";
var PAGE_SIZE = 50;
function asString(value) {
	if (typeof value === "string") return value.trim();
	if (typeof value === "number" && Number.isFinite(value)) return String(value);
	return "";
}
function asNumber(value) {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function conditionLabel(value) {
	const code = typeof value === "number" ? value : Number(value);
	if (code === 1) return "Mới";
	if (code === 2) return "Đã qua sử dụng";
	return "";
}
function postedLabel(ad) {
	const ms = asNumber(ad.list_time);
	if (ms && ms > 0xe8d4a51000) return new Date(ms).toLocaleString("vi-VN", {
		timeZone: "Asia/Ho_Chi_Minh",
		hour12: false,
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
	return asString(ad.date);
}
function clip(text, max) {
	const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
	if (clean.length <= max) return clean;
	return `${clean.slice(0, max - 1).trimEnd()}…`;
}
function inPrice(price, query) {
	if (query.priceFromVnd == null && query.priceToVnd == null) return true;
	if (price == null || price <= 0) return false;
	if (query.priceFromVnd != null && price < query.priceFromVnd) return false;
	if (query.priceToVnd != null && price > query.priceToVnd) return false;
	return true;
}
function mapAd(ad, query) {
	const listId = asString(ad.list_id) || asString(ad.ad_id);
	if (!listId) return null;
	const rawPrice = asNumber(ad.price);
	const price = rawPrice != null && rawPrice > 0 ? rawPrice : null;
	if (!inPrice(price, query)) return null;
	const title = asString(ad.subject) || "Tin không tiêu đề";
	const body = asString(ad.body);
	const specs = extractSpecs(title, body);
	const rating = asNumber(ad.average_rating_for_seller) ?? asNumber(ad.average_rating);
	const ratingCount = asNumber(ad.total_rating_for_seller) ?? asNumber(ad.total_rating);
	const district = [asString(ad.ward_name), asString(ad.area_name)].filter(Boolean).join(", ");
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
			id: listId
		}
	};
}
function priceParam(query) {
	if (query.priceFromVnd == null && query.priceToVnd == null) return null;
	return `${query.priceFromVnd == null ? "*" : String(query.priceFromVnd)}-${query.priceToVnd == null ? "*" : String(query.priceToVnd)}`;
}
async function readChototPage(query) {
	const params = new URLSearchParams();
	params.set("limit", String(PAGE_SIZE));
	params.set("o", String(query.offset));
	params.set("st", "s");
	if (query.category) params.set("cg", query.category);
	if (query.region) params.set("region_v2", query.region);
	if (query.q.trim()) params.set("q", query.q.trim());
	const price = priceParam(query);
	if (price) params.set("price", price);
	let response;
	try {
		response = await fetch(`${GATEWAY}?${params.toString()}`, {
			headers: {
				Accept: "application/json",
				"Accept-Language": "vi-VN,vi;q=0.9",
				"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
			},
			signal: AbortSignal.timeout(15e3)
		});
	} catch {
		throw new Error("Không kết nối được Chợ Tốt. Thử lại sau ít giây.");
	}
	if (response.status === 429) throw new Error("Chợ Tốt đang giới hạn lượt đọc. Đợi một lát rồi gặt lại.");
	if (!response.ok) throw new Error(`Chợ Tốt trả về lỗi ${response.status}.`);
	let payload;
	try {
		payload = await response.json();
	} catch {
		throw new Error("Chợ Tốt không trả về danh sách đọc được.");
	}
	const record = payload && typeof payload === "object" ? payload : {};
	const ads = Array.isArray(record.ads) ? record.ads : [];
	const rows = [];
	for (const ad of ads) {
		if (!ad || typeof ad !== "object") continue;
		const row = mapAd(ad, query);
		if (row) rows.push(row);
	}
	return {
		total: asNumber(record.total),
		rawCount: ads.length,
		rows
	};
}
//#endregion
export { readChototPage };
