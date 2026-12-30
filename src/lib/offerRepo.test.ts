import { before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Osobna baza tymczasowa dla tego pliku testowego (node --test uruchamia każdy plik osobno).
// Ustawiamy ją przed pierwszym użyciem getDb(), czyli w before, a import robimy dynamicznie.
let repo: typeof import("./offerRepo");

before(async () => {
  process.env.DATABASE_PATH = path.join(mkdtempSync(path.join(tmpdir(), "tl-test-")), "test.db");
  repo = await import("./offerRepo");
});

const item = (guid: string, price: number | null, title = `Oferta ${guid}`) => ({
  source: "fly4free" as const,
  guid,
  title,
  link: `https://www.fly4free.pl/${guid}/`,
  publishedAt: "2026-12-30T10:00:00.000Z",
  price,
  currency: price === null ? null : "PLN",
});

test("zapis ofert: ponowny import nie duplikuje wpisów", () => {
  assert.equal(repo.saveFeedItems([item("a", 100), item("b", 200)]), 2);
  assert.equal(repo.saveFeedItems([item("a", 100), item("c", 300)]), 1);
  assert.equal(repo.listOffers().length, 3);
});

test("profil: utworzenie, edycja, kopia i usunięcie", () => {
  const p = repo.createProfile({
    name: "Egzotyka",
    origins: "WAW, KRK",
    keywords: "Tokio, Bangkok",
    maxPricePln: 2500,
    active: true,
  });
  assert.equal(p.origins.length, 2);
  assert.deepEqual(p.keywords, ["tokio", "bangkok"]);

  const edited = repo.updateProfile(p.id, {
    name: "Egzotyka 2027",
    origins: "WAW",
    keywords: "Tokio",
    maxPricePln: 2000,
    active: false,
  });
  assert.equal(edited?.name, "Egzotyka 2027");
  assert.equal(edited?.active, false);
  assert.equal(edited?.maxPricePln, 2000);

  const copy = repo.duplicateProfile(p.id);
  assert.equal(copy?.name, "Egzotyka 2027 (kopia)");
  assert.equal(copy?.active, true);

  assert.equal(repo.deleteProfile(p.id), true);
  assert.equal(repo.getProfile(p.id), null);
  assert.equal(repo.listProfiles().length, 1);
});

test("profil: walidacja odrzuca pustą nazwę i niedodatni limit", () => {
  assert.throws(() => repo.createProfile({ name: " ", origins: "", keywords: "", maxPricePln: null, active: true }), /Nazwa/);
  assert.throws(() => repo.createProfile({ name: "X", origins: "", keywords: "", maxPricePln: 0, active: true }), /dodatnia/);
});

test("profil: edycja nieistniejącego id zwraca null", () => {
  assert.equal(repo.updateProfile(9999, { name: "X", origins: "", keywords: "", maxPricePln: null, active: true }), null);
});
