"use client";

import Link from "next/link";
import { BASE_PATH } from "@/lib/basePath";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CalendarStrip } from "./CalendarStrip";
import { FavoriteButton } from "./FavoriteButton";
import { FlightCard } from "./FlightCard";
import { Filters } from "./Filters";
import { airportLabel } from "@/lib/airports";
import { formatDatePL } from "@/lib/dates";
import { applyFilters, DEFAULT_FILTERS, filtersFromSearchParams, sortOffers, type FilterState } from "@/lib/filters";
import { formatPLN } from "@/lib/format";
import { CABIN_LABELS, fromSearchParams, toSearchQuery, type SearchFormValues } from "@/lib/searchUrl";
import { ANYWHERE, type CalendarResponse, type SearchResponse } from "@/lib/types";

const FILTER_KEYS = ["maxPrice", "stops", "maxLeg", "bag", "sort"];

interface Props {
  /** Surowe parametry z URL-a (core + filtry). */
  query: Record<string, string>;
}

export function ResultsView({ query }: Props) {
  const router = useRouter();
  const params = useMemo(() => new URLSearchParams(query), [query]);
  const values = useMemo(() => fromSearchParams(params), [params]);
  const coreKey = useMemo(() => {
    const core: SearchFormValues = {
      tripType: values.tripType ?? "oneWay",
      origin: values.origin ?? "",
      destination: values.destination ?? "",
      departureDate: values.departureDate ?? "",
      returnDate: values.returnDate ?? "",
      adults: values.adults ?? 1,
      cabin: values.cabin ?? "economy",
    };
    return toSearchQuery(core).toString();
  }, [values]);

  const [data, setData] = useState<SearchResponse | null>(null);
  const [calendar, setCalendar] = useState<CalendarResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>(() => filtersFromSearchParams(params));

  const isAnywhere = values.destination === ANYWHERE;
  const adults = values.adults ?? 1;

  // Pobieramy wyniki tylko, gdy zmieni się trasa/daty – filtry działają lokalnie.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);
    setCalendar(null);

    fetch(`${BASE_PATH}/api/search?${coreKey}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Nie udało się pobrać ofert.");
        return json as SearchResponse;
      })
      .then((json) => setData(json))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => setLoading(false));

    if (!isAnywhere) {
      fetch(`${BASE_PATH}/api/calendar?${coreKey}`, { signal: controller.signal })
        .then((res) => (res.ok ? (res.json() as Promise<CalendarResponse>) : null))
        .then((json) => json && setCalendar(json))
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [coreKey, isAnywhere]);

  const updateFilters = (next: FilterState) => {
    setFilters(next);
    // Aktualizujemy adres bez ponownego ładowania strony – żeby filtry przetrwały odświeżenie.
    const merged = new URLSearchParams(params);
    FILTER_KEYS.forEach((k) => merged.delete(k));
    if (next.maxPricePLN !== null) merged.set("maxPrice", String(next.maxPricePLN));
    if (next.maxStops !== null) merged.set("stops", String(next.maxStops));
    if (next.maxLegMinutes !== null) merged.set("maxLeg", String(next.maxLegMinutes));
    if (next.checkedBagOnly) merged.set("bag", "1");
    if (next.sort !== "price") merged.set("sort", next.sort);
    window.history.replaceState(null, "", `/szukaj?${merged.toString()}`);
  };

  const pickDate = (date: string) => {
    const shift = values.tripType === "roundTrip" && values.departureDate && values.returnDate
      ? (Date.parse(values.returnDate) - Date.parse(values.departureDate)) / 86_400_000
      : 0;
    let returnDate = "";
    if (shift > 0) {
      const d = new Date(Date.parse(date) + shift * 86_400_000);
      returnDate = d.toISOString().slice(0, 10);
    }
    const next: SearchFormValues = {
      tripType: values.tripType ?? "oneWay",
      origin: values.origin ?? "",
      destination: values.destination ?? "",
      departureDate: date,
      returnDate,
      adults,
      cabin: values.cabin ?? "economy",
    };
    router.push(`/szukaj?${toSearchQuery(next).toString()}`);
  };

  const visible = useMemo(() => {
    if (!data) return [];
    return sortOffers(applyFilters(data.offers, filters), filters.sort);
  }, [data, filters]);

  const cheapest = data?.offers.length ? Math.min(...data.offers.map((o) => o.pricePLN)) : null;
  const specificDestination = !isAnywhere && values.destination ? values.destination : null;
  const alertHref = specificDestination
    ? `/alerty?${new URLSearchParams({
        origin: values.origin ?? "",
        destination: specificDestination,
        tripType: values.tripType ?? "oneWay",
        departureDate: values.departureDate ?? "",
        ...(values.tripType === "roundTrip" && values.returnDate ? { returnDate: values.returnDate } : {}),
        ...(cheapest !== null ? { maxPrice: String(Math.round(cheapest * 0.9)) } : {}),
      }).toString()}`
    : null;

  const title = isAnywhere
    ? `${airportLabel(values.origin ?? "")} → dokądkolwiek`
    : `${airportLabel(values.origin ?? "")} → ${airportLabel(values.destination ?? "")}`;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            {values.tripType === "roundTrip" ? "W obie strony" : "W jedną stronę"} · {adults} os. ·{" "}
            {CABIN_LABELS[values.cabin ?? "economy"]}
          </p>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-600">
            {values.departureDate ? formatDatePL(values.departureDate) : ""}
            {values.tripType === "roundTrip" && values.returnDate ? ` – ${formatDatePL(values.returnDate)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/?${coreKey}`} className="btn-ghost">
            Zmień wyszukiwanie
          </Link>
          {specificDestination && (
            <>
              <FavoriteButton origin={values.origin ?? ""} destination={specificDestination} tripType={values.tripType ?? "oneWay"} />
              <Link href={alertHref!} className="btn-ghost">
                🔔 Ustaw alert cenowy
              </Link>
            </>
          )}
        </div>
      </header>

      {data?.isDemo && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Tryb demo:</strong> ceny i połączenia są przykładowe i nie odzwierciedlają prawdziwej dostępności.
        </div>
      )}

      {data?.warnings.map((w) => (
        <p key={w} className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm text-slate-700">
          {w}
        </p>
      ))}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Nie udało się pobrać ofert.</p>
          <p>{error}</p>
        </div>
      )}

      {loading && (
        <div className="space-y-4" aria-busy="true" aria-live="polite">
          <p className="text-sm text-slate-500">
            {isAnywhere ? "Sprawdzam najtańsze kierunki… to może chwilę potrwać." : "Szukam najtańszych lotów…"}
          </p>
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-40 animate-pulse bg-slate-100" />
          ))}
        </div>
      )}

      {!loading && data && (
        <>
          {calendar && specificDestination && (
            <CalendarStrip days={calendar.days} selected={values.departureDate ?? ""} onPick={pickDate} />
          )}

          <Filters value={filters} onChange={updateFilters} resultCount={visible.length} totalCount={data.offers.length} />

          {visible.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="font-semibold text-slate-900">Brak ofert spełniających filtry.</p>
              <p className="mt-1 text-sm text-slate-600">
                Spróbuj poluzować filtry
                {cheapest !== null ? ` (najtańsza oferta to ${formatPLN(cheapest)})` : ""}.
              </p>
              <button type="button" className="btn-ghost mt-4" onClick={() => updateFilters(DEFAULT_FILTERS)}>
                Pokaż wszystkie
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visible.map((offer) => (
                <FlightCard key={offer.id} offer={offer} adults={adults} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
