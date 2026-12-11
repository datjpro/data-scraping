import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { i as string, n as number, r as object } from "../_libs/zod.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/harvest.functions-B43DXr2e.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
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
var fetchChototPage_createServerFn_handler = createServerRpc({
	id: "7efb06f129682f96bd0f008939f614175ea6cfaeff59592cd0fa6fbe70dcfb5b",
	name: "fetchChototPage",
	filename: "src/lib/harvest.functions.ts"
}, (opts) => fetchChototPage.__executeServer(opts));
var fetchChototPage = createServerFn({ method: "POST" }).validator((input) => parseOrThrow(chototSchema, input)).handler(fetchChototPage_createServerFn_handler, async ({ data }) => {
	const { readChototPage } = await import("./chotot.server-BMUNxTn6.mjs");
	return readChototPage(data);
});
var scrapeWebPage_createServerFn_handler = createServerRpc({
	id: "9ff7744a0ed9114f50792e2fde43744f617d2377b3e3959db3e807c194180cab",
	name: "scrapeWebPage",
	filename: "src/lib/harvest.functions.ts"
}, (opts) => scrapeWebPage.__executeServer(opts));
var scrapeWebPage = createServerFn({ method: "POST" }).validator((input) => parseOrThrow(pageSchema, input)).handler(scrapeWebPage_createServerFn_handler, async ({ data }) => {
	const { readWebPage } = await import("./page.server-DncH-tmB.mjs");
	return readWebPage(data.url, data.rowSelector);
});
//#endregion
export { fetchChototPage_createServerFn_handler, scrapeWebPage_createServerFn_handler };
