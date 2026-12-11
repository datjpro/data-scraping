import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { PageHarvest } from "@/lib/columns";
import {
  detectNextPageUrl,
  extractWithCustomRules,
  type CustomFieldRule,
} from "@/lib/custom-scraper";
import {
  extractPayload,
  inspectPayload,
  type ExtractTargetOptions,
  type PageInspection,
} from "@/lib/web-inspector";

const MAX_BYTES = 2_500_000;

function fail(message: string): never {
  throw new Error(message);
}

export function isBlockedAddress(host: string): boolean {
  const value = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    value === "localhost" ||
    value.endsWith(".localhost") ||
    value.endsWith(".local") ||
    value.endsWith(".internal") ||
    value === "metadata.google.internal" ||
    value === "0.0.0.0" ||
    value === "::1" ||
    value === "::"
  ) {
    return true;
  }
  const match = value.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (match) {
    const parts = match.slice(1).map(Number);
    if (parts.some((part) => part > 255)) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (value.includes(":")) {
    return value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80");
  }
  return false;
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    fail("Địa chỉ không hợp lệ. Dán đầy đủ, ví dụ https://...");
  }
  if (url.username || url.password) fail("Không nhận địa chỉ có mật khẩu.");
  if (url.protocol !== "http:" && url.protocol !== "https:") fail("Chỉ nhận liên kết http hoặc https.");
  const host = url.hostname.toLowerCase();
  if (host === "chotot.com" || host.endsWith(".chotot.com")) {
    fail("Link Chợ Tốt hãy gặt bằng nguồn Chợ Tốt. Trang này dựng bằng JavaScript nên đọc HTML sẽ trống.");
  }
  if (isBlockedAddress(host)) fail("Không quét địa chỉ mạng nội bộ.");
  if (isIP(host)) return url;
  try {
    const records = await lookup(host, { all: true });
    if (records.length === 0 || records.some((record) => isBlockedAddress(record.address))) {
      fail("Không quét địa chỉ mạng nội bộ.");
    }
  } catch {
    fail("Không phân giải được tên miền.");
  }
  return url;
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      fail("Trang quá lớn (> 2.5MB) để quét trong một lượt.");
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(buffer);
}

export type FetchOptions = {
  userAgent?: "desktop" | "mobile";
  acceptLanguage?: string;
};

const USER_AGENTS: Record<"desktop" | "mobile", string> = {
  desktop:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  mobile:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
};

export async function fetchPublic(
  raw: string,
  options: FetchOptions = {},
): Promise<{ url: string; type: string; text: string }> {
  let current = await assertPublicUrl(raw);
  const ua = USER_AGENTS[options.userAgent ?? "desktop"];
  const lang = options.acceptLanguage?.trim() || "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.6";

  for (let hop = 0; hop < 5; hop += 1) {
    let response: Response;
    try {
      response = await fetch(current, {
        redirect: "manual",
        headers: {
          Accept: "text/html,application/xhtml+xml,application/xml,application/rss+xml,application/json;q=0.9,*/*;q=0.5",
          "Accept-Language": lang,
          "User-Agent": ua,
        },
        signal: AbortSignal.timeout(14_000),
      });
    } catch {
      fail("Không tải được trang. Trang có thể chặn kết nối hoặc phản hồi quá chậm.");
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) fail("Trang chuyển hướng không rõ đích.");
      current = await assertPublicUrl(new URL(location, current).href);
      continue;
    }
    if (!response.ok) fail(`Trang trả về mã lỗi HTTP ${response.status}.`);
    const type = (response.headers.get("content-type") ?? "").toLowerCase();
    if (
      type &&
      !type.includes("html") &&
      !type.includes("json") &&
      !type.includes("xml") &&
      !type.includes("rss") &&
      !type.includes("atom") &&
      !type.includes("text")
    ) {
      fail(`Định dạng "${type}" không phải trang web, XML hay JSON.`);
    }
    const text = await readLimited(response);
    return { url: current.href, type, text };
  }
  fail("Trang chuyển hướng quá nhiều lần.");
}

export async function inspectPublicPage(rawUrl: string, fetchOpts?: FetchOptions): Promise<PageInspection> {
  const loaded = await fetchPublic(rawUrl, fetchOpts);
  return inspectPayload(loaded.text, loaded.url, loaded.type);
}

export async function readWebPage(
  rawUrl: string,
  rowSelector: string,
  extra: ExtractTargetOptions &
    FetchOptions & {
      useCustomSchema?: boolean;
      customFields?: CustomFieldRule[];
      nextSelector?: string;
    } = {},
): Promise<PageHarvest> {
  const loaded = await fetchPublic(rawUrl, {
    userAgent: extra.userAgent,
    acceptLanguage: extra.acceptLanguage,
  });

  const isHtml = loaded.type.includes("html") || loaded.text.includes("<html") || loaded.text.includes("<body");
  const nextPageUrl = isHtml ? detectNextPageUrl(loaded.text, loaded.url, extra.nextSelector) : null;

  if (extra.useCustomSchema && extra.customFields && extra.customFields.length > 0) {
    const customHarvest = extractWithCustomRules(
      loaded.text,
      loaded.url,
      rowSelector || extra.rowSelector || "",
      extra.customFields,
      extra.maxRows,
    );
    return { ...customHarvest, nextPageUrl };
  }

  const harvest = extractPayload(loaded.text, loaded.url, loaded.type, {
    targetId: extra.targetId,
    rowSelector: rowSelector || extra.rowSelector,
    maxRows: extra.maxRows,
  });
  return { ...harvest, nextPageUrl };
}
