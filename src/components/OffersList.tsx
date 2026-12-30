"use client";

import { useCallback, useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/basePath";

interface Best {
  score: number;
  category: string;
  reasons: string[];
  priceCertainty: string;
  profileMatch: boolean;
  profileName: string | null;
  verification: string;
}

interface Offer {
  id: number;
  title: string;
  link: string;
  publishedAt: string | null;
  price: number | null;
  currency: string | null;
  fetchedAt: string;
  best: Best;
}

type SortKey = "score" | "price" | "date";

const CATEGORY_STYLE: Record<string, string> = {
  "SUPER OKAZJA": "bg-amber-400 text-amber-950",
  "BARDZO DOBRA OKAZJA": "bg-emerald-600 text-white",
  "DOBRA OKAZJA": "bg-sky-600 text-white",
  "ZWYKŁA OFERTA": "bg-slate-200 text-slate-700",
};

function fmtDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("pl-PL") : "brak daty";
}

export function OffersList() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [activeProfiles, setActiveProfiles] = useState(0);
  const [sort, setSort] = useState<SortKey>("score");
  const [minScore, setMinScore] = useState(0);
  const [onlyMatching, setOnlyMatching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch(`${BASE_PATH}/api/offers?minScore=${minScore}`, { cache: "no-store" });
    const data = await res.json();
    setOffers(data.offers ?? []);
    setActiveProfiles(data.activeProfiles ?? 0);
    setLoading(false);
  }, [minScore]);

  useEffect(() => {
    load().catch(() => setMessage("Nie udało się wczytać ofert."));
  }, [load]);

  async function sync() {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await fetch(`${BASE_PATH}/api/fly4free/sync`, { method: "POST" });
      const data = await res.json();
      setMessage(
        res.ok
          ? `Fly4free: pobrano ${data.fetched}, nowych ofert: ${data.added}.`
          : `Błąd źródła Fly4free: ${data.error}`,
      );
      await load();
    } finally {
      setSyncing(false);
    }
  }

  const visible = offers
    .filter((o) => !onlyMatching || o.best.profileMatch)
    .sort((a, b) => {
      if (sort === "price") return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (sort === "date") return (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
      return b.best.score - a.best.score;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <label className="space-y-1">
          <span className="block font-medium">Sortowanie</span>
          <select className="rounded-lg border border-slate-300 px-2 py-1.5" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="score">Według oceny</option>
            <option value="price">Od najtańszych</option>
            <option value="date">Od najnowszych</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="block font-medium">Minimalna ocena</span>
          <select className="rounded-lg border border-slate-300 px-2 py-1.5" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))}>
            <option value={0}>Wszystkie</option>
            <option value={60}>60+ (dobra)</option>
            <option value={75}>75+ (bardzo dobra)</option>
            <option value={90}>90+ (super)</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pb-1.5">
          <input type="checkbox" checked={onlyMatching} onChange={(e) => setOnlyMatching(e.target.checked)} />
          Tylko zgodne z profilem
        </label>
        <button
          onClick={sync}
          disabled={syncing}
          className="ml-auto rounded-lg bg-brand-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
        >
          {syncing ? "Pobieranie…" : "Sprawdź teraz (Fly4free)"}
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Aktywnych profili: {activeProfiles}. Ocena opiera się na cenie i tytule z RSS. Status każdej oferty to NIEZWERYFIKOWANA:
        przed zakupem sprawdź cenę u przewoźnika. Wysoka ocena nie oznacza, że bilet jest nadal dostępny.
      </p>

      {message && <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{message}</p>}
      {loading && <p className="text-sm text-slate-500">Wczytywanie…</p>}
      {!loading && visible.length === 0 && (
        <p className="text-sm text-slate-600">Brak ofert. Kliknij „Sprawdź teraz”, aby pobrać najnowsze wpisy Fly4free.</p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {visible.map((o) => (
          <li key={o.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${CATEGORY_STYLE[o.best.category] ?? ""}`}>
                {o.best.category} · {o.best.score}/100
              </span>
              <span className="text-xs text-slate-500">Fly4free · {fmtDate(o.publishedAt)}</span>
            </div>
            <h3 className="text-sm font-semibold leading-snug text-slate-900">{o.title}</h3>
            <p className="text-lg font-bold text-slate-900">
              {o.price === null ? "cena nieznana" : `${o.price.toLocaleString("pl-PL")} ${o.currency === "EUR" ? "€" : "zł"}`}
            </p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              {o.best.reasons.map((r) => (
                <li key={r}>• {r}</li>
              ))}
              <li>
                • Zgodność z profilem:{" "}
                {o.best.profileMatch ? `tak${o.best.profileName ? ` (${o.best.profileName})` : ""}` : "nie"}
              </li>
              <li>• Pewność ceny: {o.best.priceCertainty}</li>
            </ul>
            <div className="mt-auto flex items-center justify-between gap-2 text-xs">
              <span className="rounded bg-slate-100 px-2 py-1 font-medium text-slate-700">Status: {o.best.verification}</span>
              <a href={o.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
                Sprawdź ofertę
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
