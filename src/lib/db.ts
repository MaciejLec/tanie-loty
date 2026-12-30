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

    -- Oferty z zewnętrznych źródeł. guid jest unikalny, więc ponowny import nie duplikuje wpisów.
    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      guid TEXT NOT NULL,
      title TEXT NOT NULL,
      link TEXT NOT NULL,
      published_at TEXT,
      price REAL,
      currency TEXT,
      fetched_at TEXT NOT NULL,
      UNIQUE (source, guid)
    );

    -- Profile wyszukiwania: lotniska, słowa kluczowe kierunku i limit ceny.
    CREATE TABLE IF NOT EXISTS search_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      origins TEXT NOT NULL DEFAULT '',
      keywords TEXT NOT NULL DEFAULT '',
      max_price_pln REAL CHECK (max_price_pln IS NULL OR max_price_pln > 0),
      active INTEGER NOT NULL DEFAULT 1,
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
