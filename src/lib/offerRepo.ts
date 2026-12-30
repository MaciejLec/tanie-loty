import { getDb } from "./db";
import type { Fly4freeItem } from "./providers/fly4free";
import { parseKeywords } from "./offers";

// ---------- Oferty ----------

export interface StoredOffer {
  id: number;
  source: string;
  guid: string;
  title: string;
  link: string;
  publishedAt: string | null;
  price: number | null;
  currency: string | null;
  fetchedAt: string;
}

interface OfferRow {
  id: number;
  source: string;
  guid: string;
  title: string;
  link: string;
  published_at: string | null;
  price: number | null;
  currency: string | null;
  fetched_at: string;
}

function mapOffer(r: OfferRow): StoredOffer {
  return {
    id: r.id,
    source: r.source,
    guid: r.guid,
    title: r.title,
    link: r.link,
    publishedAt: r.published_at,
    price: r.price,
    currency: r.currency,
    fetchedAt: r.fetched_at,
  };
}

/** Zapisuje oferty; zwraca liczbę nowych (wcześniej nieznanych) wpisów. */
export function saveFeedItems(items: Fly4freeItem[], fetchedAt: string = new Date().toISOString()): number {
  const db = getDb();
  const insert = db.prepare(
    `INSERT OR IGNORE INTO offers (source, guid, title, link, published_at, price, currency, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  let added = 0;
  db.exec("BEGIN");
  try {
    for (const it of items) {
      const res = insert.run(it.source, it.guid, it.title, it.link, it.publishedAt, it.price, it.currency, fetchedAt);
      added += Number(res.changes);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return added;
}

export function listOffers(limit = 200): StoredOffer[] {
  const rows = getDb()
    .prepare("SELECT * FROM offers ORDER BY COALESCE(published_at, fetched_at) DESC, id DESC LIMIT ?")
    .all(limit) as unknown as OfferRow[];
  return rows.map(mapOffer);
}

// ---------- Profile wyszukiwania ----------

export interface SearchProfile {
  id: number;
  name: string;
  origins: string[];
  keywords: string[];
  maxPricePln: number | null;
  active: boolean;
  createdAt: string;
}

export interface ProfileInputData {
  name: string;
  origins: string; // np. "WAW, KRK"
  keywords: string; // np. "Japonia, Tokio"
  maxPricePln: number | null;
  active: boolean;
}

interface ProfileRow {
  id: number;
  name: string;
  origins: string;
  keywords: string;
  max_price_pln: number | null;
  active: number;
  created_at: string;
}

function mapProfile(r: ProfileRow): SearchProfile {
  return {
    id: r.id,
    name: r.name,
    origins: r.origins.split(",").map((s) => s.trim()).filter(Boolean),
    keywords: parseKeywords(r.keywords),
    maxPricePln: r.max_price_pln,
    active: r.active === 1,
    createdAt: r.created_at,
  };
}

export function listProfiles(): SearchProfile[] {
  const rows = getDb()
    .prepare("SELECT * FROM search_profiles ORDER BY id")
    .all() as unknown as ProfileRow[];
  return rows.map(mapProfile);
}

export function getProfile(id: number): SearchProfile | null {
  const row = getDb().prepare("SELECT * FROM search_profiles WHERE id = ?").get(id) as unknown as ProfileRow | undefined;
  return row ? mapProfile(row) : null;
}

function validateProfile(input: ProfileInputData): void {
  if (!input.name.trim()) throw new Error("Nazwa profilu jest wymagana.");
  if (input.maxPricePln !== null && !(input.maxPricePln > 0)) {
    throw new Error("Maksymalna cena musi być dodatnia.");
  }
}

export function createProfile(input: ProfileInputData): SearchProfile {
  validateProfile(input);
  const res = getDb()
    .prepare(
      `INSERT INTO search_profiles (name, origins, keywords, max_price_pln, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.name.trim(),
      input.origins.trim(),
      input.keywords.trim(),
      input.maxPricePln,
      input.active ? 1 : 0,
      new Date().toISOString(),
    );
  return getProfile(Number(res.lastInsertRowid))!;
}

export function updateProfile(id: number, input: ProfileInputData): SearchProfile | null {
  validateProfile(input);
  const res = getDb()
    .prepare(
      `UPDATE search_profiles SET name = ?, origins = ?, keywords = ?, max_price_pln = ?, active = ? WHERE id = ?`,
    )
    .run(
      input.name.trim(),
      input.origins.trim(),
      input.keywords.trim(),
      input.maxPricePln,
      input.active ? 1 : 0,
      id,
    );
  return Number(res.changes) > 0 ? getProfile(id) : null;
}

export function deleteProfile(id: number): boolean {
  return Number(getDb().prepare("DELETE FROM search_profiles WHERE id = ?").run(id).changes) > 0;
}

/** Kopiuje profil pod nową nazwą; kopia zaczyna jako aktywna. */
export function duplicateProfile(id: number): SearchProfile | null {
  const src = getProfile(id);
  if (!src) return null;
  return createProfile({
    name: `${src.name} (kopia)`,
    origins: src.origins.join(", "),
    keywords: src.keywords.join(", "),
    maxPricePln: src.maxPricePln,
    active: true,
  });
}
