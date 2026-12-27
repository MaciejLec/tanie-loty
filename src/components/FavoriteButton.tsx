"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/basePath";
import type { Favorite, TripType } from "@/lib/types";

interface Props {
  origin: string;
  destination: string;
  tripType: TripType;
}

/** Zapisuje lub usuwa trasę z ulubionych. Stan odczytywany z /api/favorites. */
export function FavoriteButton({ origin, destination, tripType }: Props) {
  const [favorite, setFavorite] = useState<Favorite | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${BASE_PATH}/api/favorites`)
      .then((r) => r.json())
      .then((json: { favorites: Favorite[] }) => {
        if (cancelled) return;
        setFavorite(json.favorites.find((f) => f.origin === origin && f.destination === destination && f.tripType === tripType) ?? null);
        setReady(true);
      })
      .catch(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [origin, destination, tripType]);

  const toggle = async () => {
    setBusy(true);
    try {
      if (favorite) {
        await fetch(`${BASE_PATH}/api/favorites?id=${favorite.id}`, { method: "DELETE" });
        setFavorite(null);
      } else {
        const res = await fetch(`${BASE_PATH}/api/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origin, destination, tripType }),
        });
        const json = (await res.json()) as { favorite?: Favorite };
        if (json.favorite) setFavorite(json.favorite);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!ready || busy}
      aria-pressed={!!favorite}
      className={`btn-ghost gap-2 ${favorite ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100" : ""}`}
    >
      <span aria-hidden>{favorite ? "★" : "☆"}</span>
      {favorite ? "W ulubionych" : "Dodaj do ulubionych"}
    </button>
  );
}
