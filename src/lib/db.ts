import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * SQLite przez wbudowany moduł node:sqlite (Node 22.13+), więc bez kompilacji natywnej.
 * Jedna instancja na proces; w trybie dev trzymana w globalThis, żeby przetrwać przeładowania.
 */

const globalForDb = globalThis as unknown as { __tanieLotyDb?: DatabaseSync };

function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) return path.resolve(configured);
  return path.join(process.cwd(), "data", "tanie-loty.db");
}

function migrate(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      trip_type TEXT NOT NULL CHECK (trip_type IN ('oneWay', 'roundTrip')),
      created_at TEXT NOT NULL,
      UNIQUE (origin, destination, trip_type)
    );

    CREATE TABLE IF NOT EXISTS price_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      trip_type TEXT NOT NULL CHECK (trip_type IN ('oneWay', 'roundTrip')),
      departure_date TEXT NOT NULL,
      return_date TEXT,
      max_price_pln REAL NOT NULL CHECK (max_price_pln > 0),
      active INTEGER NOT NULL DEFAULT 1,
      last_price_pln REAL,
      last_checked_at TEXT,
      triggered_at TEXT,
      created_at TEXT NOT NULL
    );
  `);
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__tanieLotyDb) {
    const file = resolveDbPath();
    mkdirSync(path.dirname(file), { recursive: true });
    const db = new DatabaseSync(file);
    migrate(db);
    globalForDb.__tanieLotyDb = db;
  }
  return globalForDb.__tanieLotyDb;
}
