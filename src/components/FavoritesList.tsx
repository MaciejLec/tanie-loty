"use client";

import Link from "next/link";
import { BASE_PATH } from "@/lib/basePath";
import { useEffect, useState } from "react";
import { airportLabel } from "@/lib/airports";
import { addDays, todayIso } from "@/lib/dates";
import { toSearchQuery } from "@/lib/searchUrl";
import type { Favorite } from "@/lib/types";

export function FavoritesList() {
  const [favorites, setFavorites] = useState<Favorite[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    fetch(`${BASE_PATH}/api/favorites`)
      .then((r) => r.json())
      .then((json: { favorites: Favorite[] }) => setFavorites(json.favorites))
      .catch(() => setError("Nie udało się wczytać ulubionych."));

  useEffect(() => {
    load();
  }, []);

  const remove = async (id: number) => {
    await fetch(`${BASE_PATH}/api/favorites?id=${id}`, { method: "DELETE" });
    await load();
  };

  if (error) return <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (!favorites) return <div className="card h-24 animate-pulse bg-slate-100" aria-busy="true" />;

  if (favorites.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="font-semibold text-slate-900">Nie masz jeszcze ulubionych tras.</p>
        <p className="mt-1 text-sm text-slate-600">
          Wyszukaj lot i kliknij „Dodaj do ulubionych”, albo zacznij od{" "}
          <Link href="/" className="font-medium text-brand-700 hover:underline">
            wyszukiwarki
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {favorites.map((f) => {
        const today = todayIso();
        const roundTrip = f.tripType === "roundTrip";
        const href = `/szukaj?${toSearchQuery({
          tripType: f.tripType,
          origin: f.origin,
          destination: f.destination,
          departureDate: addDays(today, 14),
          returnDate: roundTrip ? addDays(today, 21) : "",
          adults: 1,
          cabin: "economy",
        }).toString()}`;
        return (
          <li key={f.id} className="card flex flex-col gap-4 p-5">
            <div>
              <p className="text-lg font-semibold text-slate-900">
                {airportLabel(f.origin)} → {airportLabel(f.destination)}
              </p>
              <p className="text-sm text-slate-500">{roundTrip ? "W obie strony" : "W jedną stronę"} · wyszukiwanie za ok. 2 tyg.</p>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Link href={href} className="btn-primary !py-2">
                Sprawdź ceny
              </Link>
              <button type="button" onClick={() => remove(f.id)} className="btn-ghost">
                Usuń
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
