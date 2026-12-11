import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ChototPage, PageHarvest } from "@/lib/columns";

const chototSchema = z.object({
  q: z.string().max(80),
  category: z.string().regex(/^\d{0,6}$/),
  region: z.string().regex(/^\d{0,6}$/),
  priceFromVnd: z.number().int().min(0).max(100_000_000_000).nullable(),
  priceToVnd: z.number().int().min(0).max(100_000_000_000).nullable(),
  offset: z.number().int().min(0).max(2_000),
});

const pageSchema = z.object({
  url: z.string().min(4).max(2_000),
  rowSelector: z.string().max(120),
});

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new Error("Bộ lọc không hợp lệ.");
  return parsed.data;
}

export const fetchChototPage = createServerFn({ method: "POST" })
  .validator((input: unknown) => parseOrThrow(chototSchema, input))
  .handler(async ({ data }): Promise<ChototPage> => {
    const { readChototPage } = await import("./chotot.server");
    return readChototPage(data);
  });

export const scrapeWebPage = createServerFn({ method: "POST" })
  .validator((input: unknown) => parseOrThrow(pageSchema, input))
  .handler(async ({ data }): Promise<PageHarvest> => {
    const { readWebPage } = await import("./page.server");
    return readWebPage(data.url, data.rowSelector);
  });
