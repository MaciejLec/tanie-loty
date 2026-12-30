import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeEntities, extractPrice, fetchFly4freeFeed, parseFly4freeFeed } from "./fly4free";

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
<title>Fly4free</title>
<item>
  <title>Madera z wyżywieniem za 2529 PLN 🇵🇹 Tydzień w Garajau</title>
  <link>https://www.fly4free.pl/wypoczynek-na-maderze-od-2529-pln/</link>
  <pubDate>Wed, 30 Dec 2026 12:59:00 +0000</pubDate>
  <guid isPermaLink="false">https://www.fly4free.pl/?p=1</guid>
</item>
<item>
  <title><![CDATA[Tokio – Warszawa od 1 890 zł tam i z powrotem]]></title>
  <description>Encje &amp; poza CDATA &#8211; zdekodowane</description>
  <link>https://www.fly4free.pl/tokio/</link>
  <pubDate>Tue, 29 Dec 2026 08:00:00 +0000</pubDate>
</item>
<item>
  <title>Bez ceny w tytule</title>
  <link>https://www.fly4free.pl/bez-ceny/</link>
  <pubDate>not a date</pubDate>
</item>
<item>
  <title>Duplikat</title>
  <link>https://www.fly4free.pl/bez-ceny/</link>
</item>
</channel></rss>`;

test("parsowanie feedu: pola, cena z tytułu, bez duplikatów", () => {
  const items = parseFly4freeFeed(SAMPLE);
  assert.equal(items.length, 3);
  assert.equal(items[0].source, "fly4free");
  assert.equal(items[0].price, 2529);
  assert.equal(items[0].currency, "PLN");
  assert.equal(items[0].publishedAt, "2026-12-30T12:59:00.000Z");
  assert.equal(items[0].guid, "https://www.fly4free.pl/?p=1");
});

test("CDATA i encje HTML są dekodowane", () => {
  const items = parseFly4freeFeed(SAMPLE);
  assert.equal(items[1].title, "Tokio – Warszawa od 1 890 zł tam i z powrotem");
  assert.equal(decodeEntities("Encje &amp; &#8211; &lt;b&gt;"), "Encje & – <b>");
  assert.equal(items[1].price, 1890);
  assert.equal(items[1].guid, "https://www.fly4free.pl/tokio/");
});

test("brak ceny w tytule daje null, a nie zgadniętą wartość", () => {
  const items = parseFly4freeFeed(SAMPLE);
  assert.equal(items[2].price, null);
  assert.equal(items[2].currency, null);
  assert.equal(items[2].publishedAt, null);
});

test("ceny: PLN, zł z separatorem tysięcy i EUR", () => {
  assert.deepEqual(extractPrice("za 2 529 PLN"), { price: 2529, currency: "PLN" });
  assert.deepEqual(extractPrice("od 1.890 zł"), { price: 1890, currency: "PLN" });
  assert.deepEqual(extractPrice("za 89,50 EUR"), { price: 89.5, currency: "EUR" });
  assert.deepEqual(extractPrice("€ 120 w obie strony"), { price: 120, currency: "EUR" });
  assert.equal(extractPrice("bez kwoty"), null);
});

test("pobieranie: błąd HTTP i wyjątek sieci nie rzucają wyjątku", async () => {
  const http500 = (async () => new Response("err", { status: 500 })) as typeof fetch;
  const r1 = await fetchFly4freeFeed("https://example.test/feed", http500);
  assert.equal(r1.ok, false);
  assert.match(r1.ok ? "" : r1.error, /500/);

  const down = (async () => {
    throw new Error("ENOTFOUND");
  }) as typeof fetch;
  const r2 = await fetchFly4freeFeed("https://example.test/feed", down);
  assert.equal(r2.ok, false);
  assert.match(r2.ok ? "" : r2.error, /ENOTFOUND/);
});

test("pobieranie: poprawny feed zwraca wpisy", async () => {
  const ok = (async () => new Response(SAMPLE, { status: 200 })) as typeof fetch;
  const r = await fetchFly4freeFeed("https://example.test/feed", ok);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.items.length, 3);
});

test("pobieranie: odpowiedź bez RSS jest odrzucana", async () => {
  const html = (async () => new Response("<html></html>", { status: 200 })) as typeof fetch;
  const r = await fetchFly4freeFeed("https://example.test/feed", html);
  assert.equal(r.ok, false);
});
