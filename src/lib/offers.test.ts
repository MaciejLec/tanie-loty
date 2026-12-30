import { test } from "node:test";
import assert from "node:assert/strict";
import { categorize, matchesProfile, parseKeywords, scoreOffer, normalizeText } from "./offers";

const NOW = new Date("2026-12-30T12:00:00Z");
const fresh = "2026-12-30T10:00:00Z";
const week = "2026-12-25T10:00:00Z";

test("kategorie według progów (domyślne 90/75/60)", () => {
  assert.equal(categorize(96), "SUPER OKAZJA");
  assert.equal(categorize(90), "SUPER OKAZJA");
  assert.equal(categorize(89), "BARDZO DOBRA OKAZJA");
  assert.equal(categorize(75), "BARDZO DOBRA OKAZJA");
  assert.equal(categorize(60), "DOBRA OKAZJA");
  assert.equal(categorize(59), "ZWYKŁA OFERTA");
});

test("progi są konfigurowalne", () => {
  assert.equal(categorize(80, { superDeal: 80, veryGood: 70, good: 60 }), "SUPER OKAZJA");
});

test("normalizacja: wielkość liter i polskie znaki", () => {
  assert.equal(normalizeText("Łódź TOKIO"), "lodz tokio");
  assert.deepEqual(parseKeywords("Japonia, Tokio , "), ["japonia", "tokio"]);
});

test("dopasowanie: limit ceny i słowo kluczowe", () => {
  const offer = { title: "Tokio za 1800 PLN", price: 1800, currency: "PLN", publishedAt: fresh };
  assert.equal(matchesProfile(offer, { maxPricePln: 2500, keywords: ["tokio"] }), true);
  assert.equal(matchesProfile(offer, { maxPricePln: 1500, keywords: ["tokio"] }), false);
  assert.equal(matchesProfile(offer, { maxPricePln: 2500, keywords: ["bangkok"] }), false);
  assert.equal(matchesProfile(offer, { maxPricePln: null, keywords: [] }), true);
});

test("oferta bez ceny nie spełnia limitu, bo nie da się go potwierdzić", () => {
  const offer = { title: "Bez ceny", price: null, currency: null, publishedAt: fresh };
  assert.equal(matchesProfile(offer, { maxPricePln: 2500, keywords: [] }), false);
  assert.equal(matchesProfile(offer, { maxPricePln: null, keywords: [] }), true);
});

test("ocena: tania oferta świeża z dopasowanym słowem dostaje wysoki wynik", () => {
  const offer = { title: "Tokio za 900 PLN", price: 900, currency: "PLN", publishedAt: fresh };
  const s = scoreOffer(offer, { maxPricePln: 2000, keywords: ["tokio"] }, NOW);
  // cena 45% limitu = 60, słowo = 25, świeżość ≤2 dni = 15
  assert.equal(s.score, 100);
  assert.equal(s.category, "SUPER OKAZJA");
  assert.equal(s.profileMatch, true);
  assert.equal(s.verification, "NIEZWERYFIKOWANA");
});

test("ocena: oferta droższa niż limit ma zero punktów za cenę i brak dopasowania", () => {
  const offer = { title: "Tokio za 2600 PLN", price: 2600, currency: "PLN", publishedAt: week };
  const s = scoreOffer(offer, { maxPricePln: 2500, keywords: ["tokio"] }, NOW);
  assert.equal(s.score, 25 + 8); // tylko słowo kluczowe i świeżość ≤7 dni
  assert.equal(s.profileMatch, false);
});

test("ocena: brak ceny jest jawnie oznaczony, bez zgadywania", () => {
  const offer = { title: "Tokio – zapytaj", price: null, currency: null, publishedAt: null };
  const s = scoreOffer(offer, { maxPricePln: 2500, keywords: ["tokio"] }, NOW);
  assert.equal(s.priceCertainty, "brak ceny");
  assert.ok(s.reasons.includes("brak ceny w źródle"));
  assert.equal(s.score, 25);
});

test("ocena: wynik nigdy nie przekracza 100", () => {
  const offer = { title: "Tokio", price: 1, currency: "PLN", publishedAt: fresh };
  assert.ok(scoreOffer(offer, { maxPricePln: 100, keywords: ["tokio"] }, NOW).score <= 100);
});
