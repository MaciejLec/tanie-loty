"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AirportPicker } from "./AirportPicker";
import { ANYWHERE } from "@/lib/types";
import { CABIN_LABELS, toSearchQuery, type SearchFormValues } from "@/lib/searchUrl";
import { DEFAULT_ORIGIN } from "@/lib/airports";

interface Props {
  initial: Partial<SearchFormValues>;
  today: string;
  defaultDeparture: string;
  defaultReturn: string;
}

export function SearchForm({ initial, today, defaultDeparture, defaultReturn }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<SearchFormValues>({
    tripType: initial.tripType ?? "roundTrip",
    origin: initial.origin ?? DEFAULT_ORIGIN,
    destination: initial.destination ?? "BCN",
    departureDate: initial.departureDate ?? defaultDeparture,
    returnDate: initial.returnDate ?? defaultReturn,
    adults: initial.adults ?? 1,
    cabin: initial.cabin ?? "economy",
  });
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof SearchFormValues>(key: K, value: SearchFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const swapAirports = () => {
    if (values.destination === ANYWHERE) return;
    setValues((prev) => ({ ...prev, origin: prev.destination, destination: prev.origin }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (values.destination !== ANYWHERE && values.origin === values.destination) {
      setError("Lotnisko wylotu i celu muszą być różne.");
      return;
    }
    if (values.departureDate < today) {
      setError("Data wylotu nie może być w przeszłości.");
      return;
    }
    if (values.tripType === "roundTrip") {
      if (!values.returnDate || values.returnDate <= values.departureDate) {
        setError("Data powrotu musi być późniejsza niż data wylotu.");
        return;
      }
    }
    router.push(`/szukaj?${toSearchQuery(values).toString()}`);
  };

  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-6" aria-label="Wyszukiwarka lotów">
      <div role="radiogroup" aria-label="Rodzaj podróży" className="inline-flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
        {(
          [
            ["roundTrip", "W obie strony"],
            ["oneWay", "W jedną stronę"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={values.tripType === value}
            onClick={() => update("tripType", value)}
            className={`rounded-lg px-4 py-2 transition ${
              values.tripType === value ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <AirportPicker label="Skąd" value={values.origin} onChange={(code) => update("origin", code)} />
        <button
          type="button"
          onClick={swapAirports}
          disabled={values.destination === ANYWHERE}
          aria-label="Zamień miejscami wylot i cel"
          className="mx-auto hidden h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-40 md:flex"
        >
          ⇄
        </button>
        <AirportPicker
          label="Dokąd"
          value={values.destination}
          onChange={(code) => update("destination", code)}
          includeAnywhere
          placeholder="Miasto lub „Dokądkolwiek”"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="departureDate" className="field-label">
            Data wylotu
          </label>
          <input
            id="departureDate"
            type="date"
            className="input"
            min={today}
            value={values.departureDate}
            onChange={(e) => update("departureDate", e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="returnDate" className="field-label">
            Data powrotu
          </label>
          <input
            id="returnDate"
            type="date"
            className="input disabled:bg-slate-100"
            min={values.departureDate}
            value={values.tripType === "roundTrip" ? values.returnDate : ""}
            disabled={values.tripType !== "roundTrip"}
            onChange={(e) => update("returnDate", e.target.value)}
            required={values.tripType === "roundTrip"}
          />
        </div>
        <div>
          <label htmlFor="adults" className="field-label">
            Pasażerowie
          </label>
          <select id="adults" className="input" value={values.adults} onChange={(e) => update("adults", Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "1 dorosły" : `${n} dorosłych`}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cabin" className="field-label">
            Klasa
          </label>
          <select id="cabin" className="input" value={values.cabin} onChange={(e) => update("cabin", e.target.value as SearchFormValues["cabin"])}>
            {Object.entries(CABIN_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Ceny w PLN. Wybierz „Dokądkolwiek”, aby zobaczyć najtańsze kierunki z wybranego lotniska.
        </p>
        <button type="submit" className="btn-primary w-full sm:w-auto sm:min-w-44">
          Szukaj lotów
        </button>
      </div>
    </form>
  );
}
