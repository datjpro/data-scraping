import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ChototPage, PageHarvest } from "@/lib/columns";
import type { PageInspection } from "@/lib/web-inspector";

const chototSchema = z.object({
  q: z.string().max(80),
  category: z.string().regex(/^\d{0,6}$/),
  region: z.string().regex(/^\d{0,6}$/),
  priceFromVnd: z.number().int().min(0).max(100_000_000_000).nullable(),
  priceToVnd: z.number().int().min(0).max(100_000_000_000).nullable(),
  offset: z.number().int().min(0).max(2_000),
});

const customFieldRuleSchema = z.object({
  id: z.string().max(64),
  key: z.string().max(48),
  label: z.string().max(64),
  selector: z.string().max(160),
  attr: z.string().max(48),
  transform: z.enum(["text", "price-vnd", "number", "url", "regex"]),
  regex: z.string().max(160).optional(),
});

const pageSchema = z.object({
  url: z.string().min(4).max(2_000),
  rowSelector: z.string().max(160).optional().default(""),
  targetId: z.string().max(160).optional().default("auto"),
  userAgent: z.enum(["desktop", "mobile"]).optional().default("desktop"),
  useCustomSchema: z.boolean().optional().default(false),
  customFields: z.array(customFieldRuleSchema).max(16).optional().default([]),
  nextSelector: z.string().max(160).optional().default(""),
});

const inspectSchema = z.object({
  url: z.string().min(4).max(2_000),
  userAgent: z.enum(["desktop", "mobile"]).optional().default("desktop"),
});

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new Error("Bộ lọc hoặc thông số quét không hợp lệ.");
  return parsed.data;
}

export const fetchChototPage = createServerFn({ method: "POST" })
  .validator((input: unknown) => parseOrThrow(chototSchema, input))
  .handler(async ({ data }): Promise<ChototPage> => {
    const { readChototPage } = await import("./chotot.server");
    return readChototPage(data);
  });

export const inspectWebPage = createServerFn({ method: "POST" })
  .validator((input: unknown) => parseOrThrow(inspectSchema, input))
  .handler(async ({ data }): Promise<PageInspection> => {
    const { inspectPublicPage } = await import("./page.server");
    return inspectPublicPage(data.url, { userAgent: data.userAgent });
  });

export const scrapeWebPage = createServerFn({ method: "POST" })
  .validator((input: unknown) => parseOrThrow(pageSchema, input))
  .handler(async ({ data }): Promise<PageHarvest> => {
    const { readWebPage } = await import("./page.server");
    return readWebPage(data.url, data.rowSelector, {
      targetId: data.targetId,
      userAgent: data.userAgent,
      useCustomSchema: data.useCustomSchema,
      customFields: data.customFields,
      nextSelector: data.nextSelector,
    });
  });
