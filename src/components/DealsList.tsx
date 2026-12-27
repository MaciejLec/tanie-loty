"use client";

import Link from "next/link";
import { BASE_PATH } from "@/lib/basePath";
import { useEffect, useState } from "react";
import { airportLabel, findAirport } from "@/lib/airports";
import { formatDatePL, formatDayShortPL } from "@/lib/dates";
import { formatDuration, formatPLN, formatStops } from "@/lib/format";
import { toSearchQuery } from "@/lib/searchUrl";
import type { DealsResponse } from "@/lib/search";

export function DealsList({ origin }: { origin: string }) {
  const [data, setData] = useState<DealsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    fetch(`${BASE_PATH}/api/deals?origin=${encodeURIComponent(origin)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Nie udało się pobrać okazji.");
        return json as DealsResponse;
      })
      .then((json) => !cancelled && setData(json))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [origin]);

  return (
    <section aria-labelledby="deals-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="deals-heading" className="text-xl font-semibold text-slate-900">
            Okazje z {findAirport(origin)?.city ?? origin}
          </h2>
          <p className="text-sm text-slate-500">
            Najtańsze loty w jedną stronę za ok. 3 tygodnie od dziś.
          </p>
        </div>
        {data?.isDemo && <span className="badge-demo">PRZYKŁADOWE DANE</span>}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {!data && !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-slate-100" />
          ))}
        </div>
      )}

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((item) => {
            const offer = item.offer;
            const href = `/szukaj?${toSearchQuery({
              tripType: "oneWay",
              origin,
              destination: item.destination,
              departureDate: offer?.departureDate ?? data.departureDate,
              returnDate: "",
              adults: 1,
              cabin: "economy",
            }).toString()}`;
            return (
              <Link
                key={item.destination}
                href={href}
                className="card group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-slate-900 group-hover:text-brand-700">
                      {airportLabel(item.destination)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDatePL(data.departureDate)} · {formatDayShortPL(data.departureDate)}
                    </p>
                  </div>
                  {offer ? (
                    <p className="text-right text-xl font-bold text-brand-700">{formatPLN(offer.pricePLN)}</p>
                  ) : (
                    <p className="text-sm text-slate-400">brak ofert</p>
                  )}
                </div>
                {offer && (
                  <p className="mt-3 text-xs text-slate-500">
                    {formatDuration(offer.longestSliceMinutes)} · {formatStops(offer.maxStops)} · {offer.carriers.join(", ")}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
