export type MachineSpecs = {
  cpu: string;
  ram: string;
  vga: string;
  storage: string;
  psu: string;
  screen: string;
};

const EMPTY: MachineSpecs = { cpu: "", ram: "", vga: "", storage: "", psu: "", screen: "" };

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function tidyCpu(raw: string): string {
  let s = clean(raw);
  s = s.replace(/^intel\s+core\s+/i, "Intel Core ");
  s = s.replace(/^core\s+ultra/i, "Core Ultra");
  s = s.replace(/^ryzen/i, "Ryzen");
  s = s.replace(/^xeon/i, "Xeon");
  s = s.replace(/^apple\s+/i, "Apple ");
  s = s.replace(/^i([3579])\s*-?\s*/i, "i$1-");
  s = s.replace(
    /(\d)([a-z]{1,3})$/i,
    (_, digit: string, suffix: string) => digit + suffix.toUpperCase(),
  );
  return s;
}

function tidyGpu(raw: string): string {
  return clean(raw)
    .replace(/^rtx/i, "RTX")
    .replace(/^gtx/i, "GTX")
    .replace(/^rx/i, "RX")
    .replace(/^arc/i, "Arc")
    .replace(/^(RTX|GTX|RX|Arc)(?=[a-z]?\d)/i, "$1 ")
    .replace(/\b([ab]\d{3})\b/i, (_, code: string) => code.toUpperCase())
    .replace(/(\d)(Ti\s*Super|Ti|Super|XTX|XT|GRE)\b/i, "$1 $2")
    .replace(/\bti\s+super\b/i, "Ti Super")
    .replace(/\bti\b/i, "Ti")
    .replace(/\bsuper\b/i, "Super")
    .replace(/\bxtx\b/i, "XTX")
    .replace(/\bxt\b/i, "XT")
    .replace(/\bgre\b/i, "GRE");
}

function extractCpu(text: string): string {
  const patterns = [
    /ryzen\s*[3579]\s*\d{3,5}[a-z0-9]*/i,
    /intel\s*core\s*ultra\s*\d\s*\d{3}[a-z]*/i,
    /core\s*ultra\s*\d\s*\d{3}[a-z]*/i,
    /i[3579]\s*-?\s*\d{4,5}[a-z]{0,3}/i,
    /xeon\s*[a-z]?-?\d{3,5}[a-z0-9-]*/i,
    /apple\s*m[1-5]\s*(?:pro|max|ultra)?/i,
    /\bm[1-5]\s*(?:pro|max|ultra)\b/i,
  ];
  for (const pattern of patterns) {
    const hit = text.match(pattern);
    if (hit) return tidyCpu(hit[0]);
  }
  return "";
}

function extractGpu(text: string): string {
  const patterns = [
    /rtx\s*\d{3,4}(?:\s*ti\s*super|\s*ti|\s*super)?/i,
    /gtx\s*\d{3,4}(?:\s*ti|\s*super)?/i,
    /rx\s*\d{3,4}(?:\s*(?:xtx|xt|gre))?/i,
    /arc\s*[ab]\d{3}/i,
    /iris\s*xe/i,
    /vega\s*\d{1,2}/i,
  ];
  for (const pattern of patterns) {
    const hit = text.match(pattern);
    if (hit) return tidyGpu(hit[0]);
  }
  return "";
}

function extractRam(text: string): string {
  const labeled =
    text.match(/ram\s*[:-]?\s*(\d{1,3})\s*g(?:b)?/i) ??
    text.match(/(\d{1,3})\s*gb\s*(?:ddr[345]|ram|bus)/i);
  if (labeled) return `${labeled[1]} GB`;
  const sticks = text.match(/(\d)\s*x\s*(\d{1,2})\s*g(?:b)?/i);
  if (sticks) {
    const total = Number(sticks[1]) * Number(sticks[2]);
    if (total >= 4 && total <= 256) return `${total} GB`;
  }
  const sizes = [...text.matchAll(/(?:^|[^\w])(\d{1,3})\s*g(?:b)?(?![\w])/gi)];
  const picked: number[] = [];
  for (const hit of sizes) {
    const n = Number(hit[1]);
    if (![4, 8, 12, 16, 24, 32, 48, 64, 96].includes(n)) continue;
    const around = text.slice(
      Math.max(0, (hit.index ?? 0) - 12),
      (hit.index ?? 0) + hit[0].length + 8,
    );
    if (/ssd|hdd|nvme|m\.?2/i.test(around)) continue;
    picked.push(n);
  }
  const ram =
    picked.find((n) => n >= 16) ??
    (picked.includes(8) && !/rtx|gtx|rx\s*\d/i.test(text) ? 8 : undefined);
  return ram ? `${ram} GB` : "";
}

function extractStorage(text: string): string {
  const hits: string[] = [];
  const re = /(nvme|ssd|hdd|m\.2|m2)?\s*(\d+(?:[.,]\d+)?)\s*(tb|gb|g)\b/gi;
  for (const hit of text.matchAll(re)) {
    const kindRaw = (hit[1] ?? "").toLowerCase();
    const amount = Number(hit[2].replace(",", "."));
    const unit = hit[3].toUpperCase() === "G" ? "GB" : hit[3].toUpperCase();
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const gb = unit === "TB" ? amount * 1024 : amount;
    const kind =
      kindRaw === "m.2" || kindRaw === "m2" || kindRaw === "nvme"
        ? "NVMe"
        : kindRaw === "ssd"
          ? "SSD"
          : kindRaw === "hdd"
            ? "HDD"
            : "";
    if (!kind && gb <= 96) continue;
    const size =
      unit === "TB" ? `${String(amount).replace(".", ",")} TB` : `${Math.round(amount)} GB`;
    const label = kind ? `${kind} ${size}` : size;
    if (!hits.includes(label)) hits.push(label);
    if (hits.length === 3) break;
  }
  const kindedSizes = new Set(
    hits
      .filter((label) => /^(SSD|HDD|NVMe) /.test(label))
      .map((label) => label.replace(/^(SSD|HDD|NVMe) /, "")),
  );
  return hits
    .filter((label) => /^(SSD|HDD|NVMe) /.test(label) || !kindedSizes.has(label))
    .join(" + ");
}

function extractPsu(text: string): string {
  const found: { n: number; near: boolean }[] = [];
  const re = /(nguồn|nguon|psu|công suất|cong suat)?[^.\n]{0,24}?(\d{3,4})\s*w\b/gi;
  for (const hit of text.matchAll(re)) {
    const n = Number(hit[2]);
    if (n < 250 || n > 1600) continue;
    found.push({ n, near: Boolean(hit[1]) });
  }
  const pick = found.find((item) => item.near) ?? found[0];
  return pick ? `${pick.n}W` : "";
}

function extractScreen(text: string): string {
  const hit =
    text.match(/màn(?:\s*hình)?\s*[:-]?\s*(\d{2}(?:[.,]\d)?)\s*(?:inch|"|”|in\b)?/i) ??
    text.match(/(\d{2}(?:[.,]\d)?)\s*(?:inch|"|”)/i);
  if (!hit) return "";
  const n = Number(hit[1].replace(",", "."));
  if (n < 13 || n > 49) return "";
  return `${String(n).replace(".", ",")} inch`;
}

export function extractSpecs(title: string, body: string): MachineSpecs {
  const text = clean(`${title}\n${body}`);
  if (!text) return EMPTY;
  return {
    cpu: extractCpu(text),
    ram: extractRam(text),
    vga: extractGpu(text),
    storage: extractStorage(text),
    psu: extractPsu(text),
    screen: extractScreen(text),
  };
}
