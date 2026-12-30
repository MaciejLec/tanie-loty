// Moduł źródła: oficjalny RSS Fly4free (https://www.fly4free.pl/feed/).
// Nie wymyśla danych: cena jest brana wyłącznie z tytułu wpisu, a jeśli jej
// tam nie ma, pole `price` zostaje null.

export const FLY4FREE_FEED_URL = "https://www.fly4free.pl/feed/";

export type Fly4freeItem = {
  source: "fly4free";
  guid: string;
  title: string;
  link: string;
  publishedAt: string | null; // ISO 8601
  price: number | null;
  currency: string | null;
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  "#8211": "–",
  "#8217": "’",
  "#8220": "“",
  "#8221": "”",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, name: string) => {
    if (name in ENTITIES) return ENTITIES[name];
    if (name.startsWith("#x")) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith("#")) return String.fromCodePoint(parseInt(name.slice(1), 10));
    return whole;
  });
}

function fieldText(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`);
  const m = re.exec(block);
  if (!m) return "";
  const raw = m[1].trim();
  const cdata = /^<!\[CDATA\[([\s\S]*?)\]\]>$/.exec(raw);
  return cdata ? cdata[1].trim() : decodeEntities(raw);
}

// Wyciąga cenę i walutę z tytułu, np. "Madera z wyżywieniem za 2529 PLN ...".
// Obsługuje PLN, EUR, zł i € w formie "2 529 zł", "2529 PLN", "€ 89" lub "89 EUR".
export function extractPrice(title: string): { price: number; currency: string } | null {
  const after = /\b(?:za|od|tylko|już\s+za|from|for)\s*(\d[\d\s.,]*)\s*(PLN|zł|EUR|€)/i.exec(title);
  const before = /(€|EUR)\s*(\d[\d\s.,]*)/i.exec(title);
  const m = after ?? null;
  if (m) return { price: parseAmount(m[1]), currency: normalizeCurrency(m[2]) };
  if (before) return { price: parseAmount(before[2]), currency: "EUR" };
  return null;
}

function parseAmount(raw: string): number {
  // Usuwa spacje (również twarde), a separator tysięcy to kropka lub przecinek
  // przed trzema cyframi. Przecinek przed 1–2 cyframi traktujemy jako dziesiętny.
  const cleaned = raw.replace(/[\s\u00a0]/g, "");
  const normalized = /,\d{1,2}$/.test(cleaned) ? cleaned.replace(/\./g, "").replace(",", ".") : cleaned.replace(/[,.](?=\d{3}(\D|$))/g, "");
  return Number(normalized);
}

function normalizeCurrency(c: string): string {
  if (c === "zł" || c.toUpperCase() === "PLN") return "PLN";
  return "EUR";
}

export function parseRfcDate(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Parsuje dokument RSS 2.0 i zwraca wpisy bez duplikatów (po linku).
export function parseFly4freeFeed(xml: string): Fly4freeItem[] {
  const items: Fly4freeItem[] = [];
  const seen = new Set<string>();
  const itemRe = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const title = fieldText(block, "title");
    const link = fieldText(block, "link");
    if (!title || !link || seen.has(link)) continue;
    seen.add(link);
    const guid = fieldText(block, "guid") || link;
    const found = extractPrice(title);
    items.push({
      source: "fly4free",
      guid,
      title,
      link,
      publishedAt: parseRfcDate(fieldText(block, "pubDate")),
      price: found?.price ?? null,
      currency: found?.currency ?? null,
    });
  }
  return items;
}

export type FeedResult =
  | { ok: true; items: Fly4freeItem[]; fetchedAt: string }
  | { ok: false; error: string; fetchedAt: string };

// Pobiera feed z limitem czasu. Błąd nie przerywa pracy innych źródeł.
export async function fetchFly4freeFeed(
  url: string = FLY4FREE_FEED_URL,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 15000,
): Promise<FeedResult> {
  const fetchedAt = new Date().toISOString();
  try {
    const res = await fetchImpl(url, {
      headers: { "User-Agent": "tanie-loty/0.1 (RSS reader)", Accept: "application/rss+xml, application/xml" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return { ok: false, error: `Fly4free odpowiedział kodem HTTP ${res.status}`, fetchedAt };
    const xml = await res.text();
    if (!xml.includes("<rss")) return { ok: false, error: "Odpowiedź nie jest feedem RSS", fetchedAt };
    return { ok: true, items: parseFly4freeFeed(xml), fetchedAt };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Nie udało się pobrać Fly4free: ${message}`, fetchedAt };
  }
}
