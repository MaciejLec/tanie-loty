import { getDb } from "./db";
import type { Favorite, PriceAlert, TripType } from "./types";

// ---------- Ulubione trasy ----------

interface FavoriteRow {
  id: number;
  origin: string;
  destination: string;
  trip_type: TripType;
  created_at: string;
}

function mapFavorite(row: FavoriteRow): Favorite {
  return {
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    tripType: row.trip_type,
    createdAt: row.created_at,
  };
}

export function listFavorites(): Favorite[] {
  const rows = getDb()
    .prepare("SELECT * FROM favorites ORDER BY created_at DESC, id DESC")
    .all() as unknown as FavoriteRow[];
  return rows.map(mapFavorite);
}

/** Dodaje trasę; jeśli już istnieje, zwraca istniejący wpis (bez duplikatu). */
export function addFavorite(origin: string, destination: string, tripType: TripType): Favorite {
  const db = getDb();
  db.prepare(
    "INSERT OR IGNORE INTO favorites (origin, destination, trip_type, created_at) VALUES (?, ?, ?, ?)",
  ).run(origin, destination, tripType, new Date().toISOString());
  const row = db
    .prepare("SELECT * FROM favorites WHERE origin = ? AND destination = ? AND trip_type = ?")
    .get(origin, destination, tripType) as unknown as FavoriteRow;
  return mapFavorite(row);
}

export function removeFavorite(id: number): boolean {
  const result = getDb().prepare("DELETE FROM favorites WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

// ---------- Alerty cenowe ----------

interface AlertRow {
  id: number;
  origin: string;
  destination: string;
  trip_type: TripType;
  departure_date: string;
  return_date: string | null;
  max_price_pln: number;
  active: number;
  last_price_pln: number | null;
  last_checked_at: string | null;
  triggered_at: string | null;
  created_at: string;
}

function mapAlert(row: AlertRow): PriceAlert {
  return {
    id: row.id,
    origin: row.origin,
    destination: row.destination,
    tripType: row.trip_type,
    departureDate: row.departure_date,
    returnDate: row.return_date,
    maxPricePLN: row.max_price_pln,
    active: row.active === 1,
    lastPricePLN: row.last_price_pln,
    lastCheckedAt: row.last_checked_at,
    triggeredAt: row.triggered_at,
    createdAt: row.created_at,
  };
}

export interface NewAlert {
  origin: string;
  destination: string;
  tripType: TripType;
  departureDate: string;
  returnDate: string | null;
  maxPricePLN: number;
}

export function listAlerts(): PriceAlert[] {
  const rows = getDb()
    .prepare("SELECT * FROM price_alerts ORDER BY created_at DESC, id DESC")
    .all() as unknown as AlertRow[];
  return rows.map(mapAlert);
}

export function getAlert(id: number): PriceAlert | null {
  const row = getDb().prepare("SELECT * FROM price_alerts WHERE id = ?").get(id) as unknown as AlertRow | undefined;
  return row ? mapAlert(row) : null;
}

export function createAlert(input: NewAlert): PriceAlert {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO price_alerts
        (origin, destination, trip_type, departure_date, return_date, max_price_pln, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    )
    .run(
      input.origin,
      input.destination,
      input.tripType,
      input.departureDate,
      input.returnDate,
      input.maxPricePLN,
      new Date().toISOString(),
    );
  const created = getAlert(Number(result.lastInsertRowid));
  if (!created) throw new Error("Nie udało się zapisać alertu.");
  return created;
}

export function deleteAlert(id: number): boolean {
  const result = getDb().prepare("DELETE FROM price_alerts WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export function setAlertActive(id: number, active: boolean): void {
  getDb().prepare("UPDATE price_alerts SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
}

/** Zapisuje wynik sprawdzenia alertu. triggeredAt ustawiane tylko, gdy cena jest poniżej limitu. */
export function recordAlertCheck(id: number, pricePLN: number | null, triggered: boolean): void {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE price_alerts
         SET last_price_pln = ?,
             last_checked_at = ?,
             triggered_at = CASE WHEN ? THEN ? ELSE triggered_at END
       WHERE id = ?`,
    )
    .run(pricePLN, now, triggered ? 1 : 0, now, id);
}
