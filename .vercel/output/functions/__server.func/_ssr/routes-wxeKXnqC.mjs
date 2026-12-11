import { o as __toESM } from "../_runtime.mjs";
import { U as isRedirect, b as require_jsx_runtime, q as require_react, y as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { i as string, n as number, r as object } from "../_libs/zod.mjs";
import { a as FileSpreadsheet, i as Link2, n as Square, o as Download, r as Search } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-wxeKXnqC.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useServerFn(serverFn) {
	const router = useRouter();
	return import_react.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
var DEFAULT_FORM = {
	source: "chotot",
	q: "",
	category: "5070",
	region: "13000",
	priceFrom: "10",
	priceTo: "18",
	pages: 2,
	pageUrl: "",
	rowSelector: ""
};
var PRESETS = [
	{
		id: "pc",
		label: "PC cũ 10–18 triệu",
		form: {
			q: "",
			category: "5070",
			region: "13000",
			priceFrom: "10",
			priceTo: "18",
			pages: 2
		}
	},
	{
		id: "laptop",
		label: "Laptop đến 15 triệu",
		form: {
			q: "",
			category: "5030",
			region: "13000",
			priceFrom: "",
			priceTo: "15",
			pages: 2
		}
	},
	{
		id: "phone",
		label: "Điện thoại 3–8 triệu",
		form: {
			q: "",
			category: "5010",
			region: "13000",
			priceFrom: "3",
			priceTo: "8",
			pages: 2
		}
	},
	{
		id: "bike",
		label: "Xe máy đến 20 triệu",
		form: {
			q: "",
			category: "2020",
			region: "13000",
			priceFrom: "",
			priceTo: "20",
			pages: 2
		}
	}
];
var CATEGORIES = [
	{
		id: "5070",
		name: "Máy tính để bàn"
	},
	{
		id: "5030",
		name: "Laptop"
	},
	{
		id: "5040",
		name: "Máy tính bảng"
	},
	{
		id: "5010",
		name: "Điện thoại"
	},
	{
		id: "5060",
		name: "Phụ kiện máy tính"
	},
	{
		id: "5020",
		name: "Tivi, âm thanh"
	},
	{
		id: "5050",
		name: "Máy ảnh, máy quay"
	},
	{
		id: "2020",
		name: "Xe máy"
	},
	{
		id: "2010",
		name: "Ô tô"
	},
	{
		id: "1010",
		name: "Căn hộ / chung cư"
	},
	{
		id: "1020",
		name: "Nhà ở"
	},
	{
		id: "",
		name: "Mọi danh mục"
	}
];
var POPULAR_REGION_IDS = [
	"13000",
	"12000",
	"3017",
	"5027",
	"4019",
	"2013",
	"2011",
	"9057"
];
var REGIONS = [
	{
		id: "5024",
		name: "An Giang"
	},
	{
		id: "2010",
		name: "Bà Rịa - Vũng Tàu"
	},
	{
		id: "2011",
		name: "Bình Dương"
	},
	{
		id: "2012",
		name: "Bình Phước"
	},
	{
		id: "7042",
		name: "Bình Thuận"
	},
	{
		id: "7043",
		name: "Bình Định"
	},
	{
		id: "5025",
		name: "Bạc Liêu"
	},
	{
		id: "10060",
		name: "Bắc Giang"
	},
	{
		id: "10059",
		name: "Bắc Kạn"
	},
	{
		id: "1001",
		name: "Bắc Ninh"
	},
	{
		id: "5026",
		name: "Bến Tre"
	},
	{
		id: "10061",
		name: "Cao Bằng"
	},
	{
		id: "5028",
		name: "Cà Mau"
	},
	{
		id: "5027",
		name: "Cần Thơ"
	},
	{
		id: "9056",
		name: "Gia Lai"
	},
	{
		id: "10062",
		name: "Hà Giang"
	},
	{
		id: "1003",
		name: "Hà Nam"
	},
	{
		id: "12000",
		name: "Hà Nội"
	},
	{
		id: "8049",
		name: "Hà Tĩnh"
	},
	{
		id: "1005",
		name: "Hòa Bình"
	},
	{
		id: "1006",
		name: "Hưng Yên"
	},
	{
		id: "1004",
		name: "Hải Dương"
	},
	{
		id: "4019",
		name: "Hải Phòng"
	},
	{
		id: "5030",
		name: "Hậu Giang"
	},
	{
		id: "7044",
		name: "Khánh Hòa"
	},
	{
		id: "5031",
		name: "Kiên Giang"
	},
	{
		id: "9055",
		name: "Kon Tum"
	},
	{
		id: "11068",
		name: "Lai Châu"
	},
	{
		id: "5032",
		name: "Long An"
	},
	{
		id: "11069",
		name: "Lào Cai"
	},
	{
		id: "9057",
		name: "Lâm Đồng"
	},
	{
		id: "10063",
		name: "Lạng Sơn"
	},
	{
		id: "4020",
		name: "Nam Định"
	},
	{
		id: "8050",
		name: "Nghệ An"
	},
	{
		id: "1007",
		name: "Ninh Bình"
	},
	{
		id: "7045",
		name: "Ninh Thuận"
	},
	{
		id: "1002",
		name: "Phú Thọ"
	},
	{
		id: "7046",
		name: "Phú Yên"
	},
	{
		id: "6038",
		name: "Quảng Bình"
	},
	{
		id: "3016",
		name: "Quảng Nam"
	},
	{
		id: "7047",
		name: "Quảng Ngãi"
	},
	{
		id: "10130",
		name: "Quảng Ninh"
	},
	{
		id: "6039",
		name: "Quảng Trị"
	},
	{
		id: "5033",
		name: "Sóc Trăng"
	},
	{
		id: "11070",
		name: "Sơn La"
	},
	{
		id: "8051",
		name: "Thanh Hóa"
	},
	{
		id: "4021",
		name: "Thái Bình"
	},
	{
		id: "10064",
		name: "Thái Nguyên"
	},
	{
		id: "6040",
		name: "Thừa Thiên Huế"
	},
	{
		id: "5034",
		name: "Tiền Giang"
	},
	{
		id: "13000",
		name: "Tp Hồ Chí Minh"
	},
	{
		id: "5035",
		name: "Trà Vinh"
	},
	{
		id: "10065",
		name: "Tuyên Quang"
	},
	{
		id: "2014",
		name: "Tây Ninh"
	},
	{
		id: "5036",
		name: "Vĩnh Long"
	},
	{
		id: "1008",
		name: "Vĩnh Phúc"
	},
	{
		id: "11071",
		name: "Yên Bái"
	},
	{
		id: "11067",
		name: "Điện Biên"
	},
	{
		id: "3017",
		name: "Đà Nẵng"
	},
	{
		id: "9053",
		name: "Đắk Lắk"
	},
	{
		id: "9054",
		name: "Đắk Nông"
	},
	{
		id: "2013",
		name: "Đồng Nai"
	},
	{
		id: "5029",
		name: "Đồng Tháp"
	}
];
function regionName(id) {
	if (!id) return "Toàn quốc";
	return REGIONS.find((region) => region.id === id)?.name ?? "Tỉnh đã chọn";
}
function categoryName(id) {
	return CATEGORIES.find((category) => category.id === id)?.name ?? "Mọi danh mục";
}
function showSpecColumns(category, q) {
	if (/^50/.test(category)) return true;
	return /pc|laptop|máy tính|may tinh|vga|rtx|ryzen|iphone|điện thoại/i.test(q);
}
var CHOTOT_COLUMNS = [
	{
		key: "image",
		label: "Ảnh",
		kind: "image"
	},
	{
		key: "title",
		label: "Tiêu đề",
		kind: "text"
	},
	{
		key: "price",
		label: "Giá (đ)",
		kind: "number"
	},
	{
		key: "cpu",
		label: "CPU",
		kind: "text"
	},
	{
		key: "ram",
		label: "RAM",
		kind: "text"
	},
	{
		key: "vga",
		label: "VGA",
		kind: "text"
	},
	{
		key: "storage",
		label: "Ổ cứng",
		kind: "text"
	},
	{
		key: "psu",
		label: "Nguồn",
		kind: "text"
	},
	{
		key: "screen",
		label: "Màn hình",
		kind: "text"
	},
	{
		key: "condition",
		label: "Tình trạng",
		kind: "text"
	},
	{
		key: "district",
		label: "Khu vực",
		kind: "text"
	},
	{
		key: "city",
		label: "Tỉnh/thành",
		kind: "text"
	},
	{
		key: "ward",
		label: "Phường/xã",
		kind: "text"
	},
	{
		key: "seller",
		label: "Người bán",
		kind: "text"
	},
	{
		key: "sellerType",
		label: "Loại bán",
		kind: "text"
	},
	{
		key: "rating",
		label: "Điểm",
		kind: "text"
	},
	{
		key: "posted",
		label: "Đăng lúc",
		kind: "text"
	},
	{
		key: "category",
		label: "Danh mục",
		kind: "text"
	},
	{
		key: "url",
		label: "Link",
		kind: "url"
	},
	{
		key: "body",
		label: "Mô tả",
		kind: "text"
	},
	{
		key: "id",
		label: "Mã tin",
		kind: "text"
	}
];
var EXTRA_HIDDEN = [
	"psu",
	"screen",
	"condition",
	"city",
	"ward",
	"sellerType",
	"rating",
	"category",
	"body",
	"id"
];
var SPEC_KEYS = [
	"cpu",
	"ram",
	"vga",
	"storage"
];
function defaultHiddenKeys(showSpecs) {
	return showSpecs ? EXTRA_HIDDEN : [...EXTRA_HIDDEN, ...SPEC_KEYS];
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var chototSchema = object({
	q: string().max(80),
	category: string().regex(/^\d{0,6}$/),
	region: string().regex(/^\d{0,6}$/),
	priceFromVnd: number().int().min(0).max(1e11).nullable(),
	priceToVnd: number().int().min(0).max(1e11).nullable(),
	offset: number().int().min(0).max(2e3)
});
var pageSchema = object({
	url: string().min(4).max(2e3),
	rowSelector: string().max(120)
});
function parseOrThrow(schema, input) {
	const parsed = schema.safeParse(input);
	if (!parsed.success) throw new Error("Bộ lọc không hợp lệ.");
	return parsed.data;
}
var fetchChototPage = createServerFn({ method: "POST" }).validator((input) => parseOrThrow(chototSchema, input)).handler(createSsrRpc("7efb06f129682f96bd0f008939f614175ea6cfaeff59592cd0fa6fbe70dcfb5b"));
var scrapeWebPage = createServerFn({ method: "POST" }).validator((input) => parseOrThrow(pageSchema, input)).handler(createSsrRpc("9ff7744a0ed9114f50792e2fde43744f617d2377b3e3959db3e807c194180cab"));
function downloadBlob(blob, filename) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}
function cellExport(column, row) {
	const value = row.cells[column.key];
	if (value == null) return "";
	return value;
}
function matrix(columns, rows) {
	return [columns.map((column) => column.label), ...rows.map((row) => columns.map((column) => cellExport(column, row)))];
}
function pricedValues(rows) {
	const values = [];
	for (const row of rows) {
		const price = row.cells.price;
		if (typeof price === "number" && price > 0) values.push(price);
	}
	return values;
}
function median(values) {
	if (values.length === 0) return null;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
function summaryRows(columns, rows, title) {
	const prices = pricedValues(rows);
	const mid = median(prices);
	const average = prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null;
	return [
		["Nguồn", title],
		["Số dòng", rows.length],
		["Số tin có giá", prices.length],
		["Giá thấp nhất", prices.length ? Math.min(...prices) : ""],
		["Trung vị", mid ?? ""],
		["Trung bình", average != null ? Math.round(average) : ""],
		["Giá cao nhất", prices.length ? Math.max(...prices) : ""],
		["Cột xuất", columns.map((column) => column.label).join(", ")]
	];
}
async function downloadXlsx(filename, title, columns, rows) {
	const XLSX = await import("../_libs/xlsx.mjs").then((n) => n.t);
	const book = XLSX.utils.book_new();
	const sheet = XLSX.utils.aoa_to_sheet(matrix(columns, rows));
	sheet["!cols"] = columns.map((column) => ({ wch: column.key === "title" || column.key === "text" ? 42 : column.key === "body" ? 64 : column.kind === "url" ? 36 : 18 }));
	XLSX.utils.book_append_sheet(book, sheet, "Tin rao");
	XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(summaryRows(columns, rows, title)), "Tom tat");
	const output = XLSX.write(book, {
		bookType: "xlsx",
		type: "array"
	});
	downloadBlob(new Blob([output], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${filename}.xlsx`);
}
function csvEscape(value) {
	const text = String(value);
	if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, "\"\"")}"`;
	return text;
}
function downloadCsv(filename, columns, rows) {
	const lines = matrix(columns, rows).map((line) => line.map(csvEscape).join(","));
	downloadBlob(new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
}
function downloadJson(filename, columns, rows) {
	const data = rows.map((row) => {
		const record = {};
		for (const column of columns) {
			const value = row.cells[column.key];
			record[column.label] = value ?? null;
		}
		return record;
	});
	downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `${filename}.json`);
}
async function copyTable(columns, rows) {
	const text = matrix(columns, rows).map((line) => line.map((value) => String(value).replace(/\t/g, " ")).join("	")).join("\n");
	await navigator.clipboard.writeText(text);
}
function formatVnd(value) {
	return `${new Intl.NumberFormat("vi-VN").format(Math.round(value))} đ`;
}
function formatTrieu(value) {
	const trieu = value / 1e6;
	const digits = trieu >= 100 ? 0 : 1;
	return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(trieu)} tr`;
}
function parseTrieu(raw) {
	const text = raw.trim().replace(/\s/g, "").replace(",", ".");
	if (!text) return null;
	if (!/^\d+(\.\d+)?$/.test(text)) throw new Error("Giá phải là số, tính bằng triệu. Ví dụ 10 hoặc 12,5.");
	const amount = Number(text);
	if (amount > 1e5) throw new Error("Giá tính bằng triệu. 18 nghĩa là 18 triệu, không phải 18 đồng.");
	return Math.round(amount * 1e6);
}
function fileStamp(label) {
	const day = /* @__PURE__ */ new Date();
	const y = day.getFullYear();
	const m = String(day.getMonth() + 1).padStart(2, "0");
	const d = String(day.getDate()).padStart(2, "0");
	return `gat-${label.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 42) || "tin"}-${y}-${m}-${d}`;
}
function errorText(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return "Không gặt được. Thử lại.";
}
var STORE = "gat.session.v1";
var control = "min-h-11 w-full rounded-md border border-line bg-sheet px-3 text-base text-ink outline-none focus-visible:border-stamp";
function describeForm(form) {
	if (form.source === "page") try {
		return new URL(form.pageUrl).hostname;
	} catch {
		return form.pageUrl.trim() || "Trang web";
	}
	const bits = [];
	if (form.q.trim()) bits.push(`“${form.q.trim()}”`);
	bits.push(categoryName(form.category));
	bits.push(regionName(form.region));
	const from = form.priceFrom.trim();
	const to = form.priceTo.trim();
	if (from && to) bits.push(`${from}–${to} triệu`);
	else if (from) bits.push(`từ ${from} triệu`);
	else if (to) bits.push(`đến ${to} triệu`);
	return bits.join(" · ");
}
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1.5 block text-xs font-medium tracking-wide text-muted uppercase",
			children: label
		}), children]
	});
}
function HarvestDesk() {
	const readChotot = useServerFn(fetchChototPage);
	const readPage = useServerFn(scrapeWebPage);
	const runRef = (0, import_react.useRef)(0);
	const [ready, setReady] = (0, import_react.useState)(false);
	const [form, setForm] = (0, import_react.useState)(DEFAULT_FORM);
	const [hidden, setHidden] = (0, import_react.useState)(() => defaultHiddenKeys(true));
	const [sheet, setSheet] = (0, import_react.useState)(null);
	const [history, setHistory] = (0, import_react.useState)([]);
	const [pending, setPending] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const [filter, setFilter] = (0, import_react.useState)("");
	const [sort, setSort] = (0, import_react.useState)("new");
	const [picked, setPicked] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => {
		try {
			const raw = localStorage.getItem(STORE);
			if (raw) {
				const saved = JSON.parse(raw);
				if (saved.form) setForm(saved.form);
				if (saved.hidden) setHidden(saved.hidden);
				if (saved.sheet) setSheet(saved.sheet);
				if (saved.history) setHistory(saved.history);
			}
		} catch {}
		setReady(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		try {
			localStorage.setItem(STORE, JSON.stringify({
				form,
				hidden,
				sheet,
				history
			}));
		} catch {}
	}, [
		ready,
		form,
		hidden,
		sheet,
		history
	]);
	const visible = (0, import_react.useMemo)(() => sheet ? sheet.columns.filter((column) => !hidden.includes(column.key)) : [], [sheet, hidden]);
	const view = (0, import_react.useMemo)(() => {
		const rows = sheet?.rows ?? [];
		const needle = filter.trim().toLowerCase();
		const sorted = [...needle ? rows.filter((row) => Object.values(row.cells).some((value) => String(value ?? "").toLowerCase().includes(needle))) : rows];
		if (sort === "price-asc" || sort === "price-desc") sorted.sort((a, b) => {
			const left = typeof a.cells.price === "number" ? a.cells.price : Number.POSITIVE_INFINITY;
			const right = typeof b.cells.price === "number" ? b.cells.price : Number.POSITIVE_INFINITY;
			return sort === "price-asc" ? left - right : right - left;
		});
		return sorted;
	}, [
		sheet,
		filter,
		sort
	]);
	const prices = (0, import_react.useMemo)(() => pricedValues(view), [view]);
	const mid = median(prices);
	const bars = (0, import_react.useMemo)(() => priceBars(prices), [prices]);
	const exportRows = picked.length ? view.filter((row) => picked.includes(row.id)) : view;
	const allPicked = view.length > 0 && view.every((row) => picked.includes(row.id));
	function patch(partial) {
		setForm((current) => ({
			...current,
			...partial
		}));
	}
	function stop() {
		runRef.current += 1;
		setPending(false);
		setProgress("");
	}
	async function harvest(event) {
		event.preventDefault();
		setError(null);
		setNotice(null);
		setFilter("");
		setPicked([]);
		setSort("new");
		if (form.source === "page") {
			const run = ++runRef.current;
			setPending(true);
			setProgress("Đang đọc trang…");
			setSheet(null);
			try {
				const result = await readPage({ data: {
					url: form.pageUrl.trim(),
					rowSelector: form.rowSelector.trim()
				} });
				if (run !== runRef.current) return;
				const title = result.title || describeForm(form);
				setSheet({
					source: "page",
					title,
					note: result.note,
					total: null,
					columns: result.columns,
					rows: result.rows
				});
				setHidden([]);
				setHistory((current) => [{
					id: crypto.randomUUID(),
					at: (/* @__PURE__ */ new Date()).toISOString(),
					label: title,
					form,
					count: result.rows.length
				}, ...current].slice(0, 8));
			} catch (caught) {
				if (run === runRef.current) setError(errorText(caught));
			} finally {
				if (run === runRef.current) {
					setPending(false);
					setProgress("");
				}
			}
			return;
		}
		let priceFromVnd;
		let priceToVnd;
		try {
			priceFromVnd = parseTrieu(form.priceFrom);
			priceToVnd = parseTrieu(form.priceTo);
		} catch (caught) {
			setError(errorText(caught));
			return;
		}
		if (priceFromVnd != null && priceToVnd != null && priceFromVnd > priceToVnd) {
			setError("Giá từ đang cao hơn giá đến.");
			return;
		}
		const run = ++runRef.current;
		const pages = form.pages;
		const title = describeForm(form);
		setPending(true);
		setSheet({
			source: "chotot",
			title,
			note: null,
			total: null,
			columns: CHOTOT_COLUMNS,
			rows: []
		});
		setHidden(defaultHiddenKeys(showSpecColumns(form.category, form.q)));
		const seen = /* @__PURE__ */ new Set();
		const gathered = [];
		try {
			for (let page = 0; page < pages; page += 1) {
				if (run !== runRef.current) return;
				setProgress(`Đang đọc trang ${page + 1}/${pages}`);
				const result = await readChotot({ data: {
					q: form.q.trim(),
					category: form.category,
					region: form.region,
					priceFromVnd,
					priceToVnd,
					offset: page * 50
				} });
				if (run !== runRef.current) return;
				for (const row of result.rows) {
					if (seen.has(row.id)) continue;
					seen.add(row.id);
					gathered.push(row);
				}
				const note = result.total != null && result.total >= 1e4 ? "Chợ Tốt chỉ báo tới 10.000 tin. Siết từ khóa hoặc danh mục nếu muốn mẻ sạch hơn." : null;
				setSheet({
					source: "chotot",
					title,
					note,
					total: result.total,
					columns: CHOTOT_COLUMNS,
					rows: [...gathered]
				});
				if (result.rawCount < 50) break;
				if (result.total != null && (page + 1) * 50 >= result.total) break;
			}
			if (run !== runRef.current) return;
			if (gathered.length === 0) setError("Không có tin nào trong khoảng này. Nới giá, đổi tỉnh, hoặc bỏ từ khóa.");
			else setHistory((current) => [{
				id: crypto.randomUUID(),
				at: (/* @__PURE__ */ new Date()).toISOString(),
				label: title,
				form,
				count: gathered.length
			}, ...current].slice(0, 8));
		} catch (caught) {
			if (run === runRef.current) setError(errorText(caught));
		} finally {
			if (run === runRef.current) {
				setPending(false);
				setProgress("");
			}
		}
	}
	async function exportAs(kind) {
		if (!sheet || exportRows.length === 0 || visible.length === 0) return;
		const filename = fileStamp(sheet.title);
		try {
			if (kind === "xlsx") await downloadXlsx(filename, sheet.title, visible, exportRows);
			if (kind === "csv") downloadCsv(filename, visible, exportRows);
			if (kind === "json") downloadJson(filename, visible, exportRows);
			if (kind === "copy") {
				await copyTable(visible, exportRows);
				setNotice("Đã chép bảng. Dán vào Excel hoặc Google Sheet.");
				return;
			}
			setNotice(`Đã xuất ${exportRows.length} dòng, ${visible.length} cột.`);
		} catch (caught) {
			setError(errorText(caught));
		}
	}
	const popular = POPULAR_REGION_IDS.map((id) => REGIONS.find((region) => region.id === id)).filter((region) => Boolean(region));
	const rest = REGIONS.filter((region) => !POPULAR_REGION_IDS.includes(region.id));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "border-b border-line",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 py-5 lg:px-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid size-11 shrink-0 place-items-center rounded-md bg-stamp font-display text-2xl text-sheet",
						children: "G"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium tracking-wide text-muted uppercase",
						children: "Sổ tin rao"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-4xl leading-none text-ink",
						children: "Gặt"
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "hidden max-w-xs text-right text-sm text-pretty text-muted sm:block",
					children: "Lọc tin theo giá, tách cấu hình, xuất đúng các cột đang bật."
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-12 lg:px-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: harvest,
				className: "flex flex-col gap-4 lg:col-span-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex rounded-md border border-line bg-sheet p-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SourceButton, {
							active: form.source === "chotot",
							onClick: () => patch({ source: "chotot" }),
							children: "Chợ Tốt"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SourceButton, {
							active: form.source === "page",
							onClick: () => patch({ source: "page" }),
							children: "Trang khác"
						})]
					}),
					form.source === "chotot" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: PRESETS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "min-h-11 rounded-full border border-line bg-sheet px-3 text-sm text-ink hover:border-ink",
								onClick: () => patch(preset.form),
								children: preset.label
							}, preset.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Từ khóa",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: control,
								value: form.q,
								placeholder: "pc cũ, i5, rtx 3060…",
								maxLength: 80,
								onChange: (event) => patch({ q: event.target.value })
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Danh mục",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								className: control,
								value: form.category,
								onChange: (event) => patch({ category: event.target.value }),
								children: CATEGORIES.map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: category.id,
									children: category.name
								}, category.id || "all"))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Tỉnh thành",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								className: control,
								value: form.region,
								onChange: (event) => patch({ region: event.target.value }),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Toàn quốc"
									}),
									popular.map((region) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: region.id,
										children: region.name
									}, region.id)),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										disabled: true,
										children: "────────"
									}),
									rest.map((region) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: region.id,
										children: region.name
									}, region.id))
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Giá từ (triệu)",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: control,
									inputMode: "decimal",
									value: form.priceFrom,
									placeholder: "10",
									onChange: (event) => patch({ priceFrom: event.target.value })
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Đến (triệu)",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: control,
									inputMode: "decimal",
									value: form.priceTo,
									placeholder: "18",
									onChange: (event) => patch({ priceTo: event.target.value })
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Độ sâu",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								className: control,
								value: String(form.pages),
								onChange: (event) => patch({ pages: Number(event.target.value) }),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "1",
										children: "1 trang · khoảng 50 tin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "2",
										children: "2 trang · khoảng 100 tin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "4",
										children: "4 trang · khoảng 200 tin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "6",
										children: "6 trang · khoảng 300 tin"
									})
								]
							})
						})
					] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Địa chỉ trang",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: control,
								type: "url",
								required: true,
								placeholder: "https://…",
								value: form.pageUrl,
								onChange: (event) => patch({ pageUrl: event.target.value })
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Bộ chọn CSS, nếu cần",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: control,
								placeholder: "article, .product, table tr",
								value: form.rowSelector,
								maxLength: 120,
								onChange: (event) => patch({ rowSelector: event.target.value })
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-pretty text-muted",
							children: "Đọc bảng, JSON hoặc các khối lặp trên trang công khai. Trang dựng hoàn toàn bằng JavaScript có thể trống."
						})
					] }),
					pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: stop,
						className: "min-h-11 rounded-md border border-ink bg-ink px-4 font-medium text-sheet",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center justify-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, {
								className: "size-4",
								"aria-hidden": "true"
							}), "Dừng"]
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "min-h-11 rounded-md bg-stamp px-4 font-medium text-sheet hover:bg-stamp/90",
						children: "Gặt tin"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "min-h-5 text-sm text-muted",
						"aria-live": "polite",
						children: progress || "Chỉ đọc tin công khai. Không lấy số điện thoại."
					}),
					history.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-line pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-medium tracking-wide text-muted uppercase",
							children: "Mẻ gần đây"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "flex flex-col gap-1",
							children: history.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "min-h-11 w-full rounded-md px-2 text-left hover:bg-ink/5",
								onClick: () => patch(item.form),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate text-sm text-ink",
									children: item.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "block text-xs text-muted tabular-nums",
									children: [item.count, " dòng"]
								})]
							}) }, item.id))
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "min-w-0 lg:col-span-8",
				children: [error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-4 rounded-md border border-stamp bg-sheet px-3 py-3 text-sm text-stamp",
					role: "alert",
					children: error
				}), !sheet || sheet.rows.length === 0 && !pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border border-dashed border-line bg-sheet px-6 py-16 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-3xl text-ink",
						children: "Chưa có mẻ nào"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-3 max-w-md text-pretty text-muted",
						children: "Phiếu đang để máy tính để bàn, 10–18 triệu, TP.HCM. Bấm Gặt tin để kéo tin thật, rồi xuất Excel theo CPU, RAM, VGA."
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-end justify-between gap-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "truncate font-display text-3xl text-ink",
									children: sheet.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm text-muted",
									children: [sheet.total != null ? `Khoảng ${sheet.total.toLocaleString("vi-VN")} tin khớp · đang giữ ${sheet.rows.length}` : `${sheet.rows.length} dòng`, picked.length > 0 ? ` · đã chọn ${picked.length}` : ""]
								})]
							})
						}),
						prices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-4 border border-line bg-sheet p-4 sm:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Có giá",
									value: String(prices.length)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Thấp nhất",
									value: formatTrieu(Math.min(...prices))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Trung vị",
									value: mid != null ? formatTrieu(mid) : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
									label: "Cao nhất",
									value: formatTrieu(Math.max(...prices))
								})
							]
						}),
						bars.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "flex flex-col gap-2",
							children: bars.map((bar) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-xs text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular-nums",
										children: bar.label
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "h-2 overflow-hidden rounded-full bg-line",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block h-full bg-stamp",
											style: { width: `${bar.pct}%` }
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-right tabular-nums text-ink",
										children: bar.count
									})
								]
							}, bar.label))
						}),
						sheet.note && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-pretty text-muted",
							children: sheet.note
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3 sm:flex-row",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "relative min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "sr-only",
										children: "Lọc trong mẻ"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
										className: "pointer-events-none absolute top-3 left-3 size-4 text-muted",
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: `${control} pl-9`,
										value: filter,
										placeholder: "Lọc trong mẻ: 3060, Thủ Đức, i5…",
										onChange: (event) => setFilter(event.target.value)
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "sm:w-44",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sr-only",
									children: "Sắp xếp"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: control,
									value: sort,
									onChange: (event) => setSort(event.target.value),
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "new",
											children: "Mới gặt"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "price-asc",
											children: "Giá tăng"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "price-desc",
											children: "Giá giảm"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-xs font-medium tracking-wide text-muted uppercase",
							children: "Cột đưa vào file"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: sheet.columns.map((column) => {
								const on = !hidden.includes(column.key);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": on,
									className: on ? "min-h-11 rounded-full border border-stamp bg-stamp px-3 text-sm text-sheet" : "min-h-11 rounded-full border border-line bg-sheet px-3 text-sm text-ink",
									onClick: () => setHidden((current) => current.includes(column.key) ? current.filter((key) => key !== column.key) : [...current, column.key]),
									children: column.label
								}, column.key);
							})
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ExportButton, {
									onClick: () => exportAs("xlsx"),
									disabled: exportRows.length === 0 || visible.length === 0,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, {
										className: "size-4",
										"aria-hidden": "true"
									}), "Excel"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ExportButton, {
									onClick: () => exportAs("csv"),
									disabled: exportRows.length === 0 || visible.length === 0,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
										className: "size-4",
										"aria-hidden": "true"
									}), "CSV"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExportButton, {
									onClick: () => exportAs("json"),
									disabled: exportRows.length === 0 || visible.length === 0,
									children: "JSON"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExportButton, {
									onClick: () => exportAs("copy"),
									disabled: exportRows.length === 0 || visible.length === 0,
									children: "Chép bảng"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							"aria-live": "polite",
							children: notice || (visible.length === 0 ? "Bật ít nhất một cột trước khi xuất." : picked.length ? `File sẽ có ${exportRows.length} dòng đã chọn.` : "Không chọn dòng thì file lấy mọi dòng đang hiện.")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto border border-line bg-sheet",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full border-collapse text-left text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("caption", {
										className: "sr-only",
										children: "Tin đã gặt"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-paper text-xs text-muted",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "w-12 px-3 py-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												className: "size-4",
												checked: allPicked,
												"aria-label": "Chọn mọi dòng đang hiện",
												onChange: () => setPicked(allPicked ? [] : view.map((row) => row.id))
											})
										}), visible.map((column) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-3 font-medium whitespace-nowrap",
											children: column.label
										}, column.key))] })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [view.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "border-t border-line align-top",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												className: "size-4",
												checked: picked.includes(row.id),
												"aria-label": "Chọn dòng",
												onChange: () => setPicked((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])
											})
										}), visible.map((column) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "max-w-xs px-3 py-3 text-ink",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CellView, {
												column,
												row
											})
										}, column.key))]
									}, row.id)), view.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										colSpan: Math.max(visible.length + 1, 1),
										className: "px-3 py-8 text-center text-muted",
										children: pending ? "Đang kéo tin…" : "Không còn dòng nào khớp ô lọc."
									}) })] })
								]
							})
						})
					]
				})]
			})]
		})]
	});
}
function SourceButton({ active, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-pressed": active,
		onClick,
		className: active ? "min-h-11 flex-1 rounded-sm bg-ink text-sm font-medium text-sheet" : "min-h-11 flex-1 rounded-sm text-sm text-muted",
		children
	});
}
function Stat({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-xs text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "truncate font-display text-2xl text-brass tabular-nums",
			children: value
		})]
	});
}
function ExportButton({ children, onClick, disabled }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		disabled,
		onClick,
		className: "inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-sheet px-3 text-sm text-ink hover:border-ink disabled:opacity-50",
		children
	});
}
function CellView({ column, row }) {
	const value = row.cells[column.key];
	if (value == null || value === "") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "text-muted",
		children: "—"
	});
	if (column.kind === "image" && typeof value === "string") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: value,
		alt: "",
		className: "size-11 rounded-sm object-cover",
		loading: "lazy",
		onError: (event) => {
			event.currentTarget.style.display = "none";
		}
	});
	if (column.kind === "url" && typeof value === "string") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		href: value,
		target: "_blank",
		rel: "noreferrer",
		className: "inline-flex min-h-11 items-center gap-1 text-stamp underline underline-offset-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link2, {
			className: "size-4",
			"aria-hidden": "true"
		}), "Mở"]
	});
	if (column.kind === "number" && typeof value === "number") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "whitespace-nowrap tabular-nums",
		children: column.key === "price" ? formatVnd(value) : value.toLocaleString("vi-VN")
	});
	if (column.key === "title" && typeof row.cells.url === "string") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
		href: row.cells.url,
		target: "_blank",
		rel: "noreferrer",
		className: "line-clamp-2 font-medium text-ink underline decoration-line underline-offset-2",
		children: String(value)
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: column.key === "body" || column.key === "text" ? "line-clamp-3" : "line-clamp-2",
		children: String(value)
	});
}
function priceBars(prices) {
	if (prices.length < 4) return [];
	const min = Math.min(...prices);
	const max = Math.max(...prices);
	if (min === max) return [{
		label: formatTrieu(min),
		count: prices.length,
		pct: 100
	}];
	const steps = 4;
	const span = (max - min) / steps;
	const buckets = Array.from({ length: steps }, (_, index) => ({
		from: min + span * index,
		to: index === 3 ? max : min + span * (index + 1),
		count: 0
	}));
	for (const price of prices) {
		let index = Math.floor((price - min) / span);
		if (index >= steps) index = 3;
		buckets[index].count += 1;
	}
	const peak = Math.max(...buckets.map((bucket) => bucket.count));
	return buckets.map((bucket) => ({
		label: `${formatTrieu(bucket.from)}–${formatTrieu(bucket.to).replace(" tr", "")}`,
		count: bucket.count,
		pct: peak ? Math.max(6, Math.round(bucket.count / peak * 100)) : 0
	}));
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HarvestDesk, {});
}
//#endregion
export { Home as component };
