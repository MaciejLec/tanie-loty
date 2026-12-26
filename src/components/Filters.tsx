"use client";

import type { FilterState, SortKey } from "@/lib/filters";

interface Props {
  value: FilterState;
  onChange: (next: FilterState) => void;
  resultCount: number;
  totalCount: number;
}

const SORTS: { value: SortKey; label: string }[] = [
  { value: "price", label: "Najtańsze" },
  { value: "duration", label: "Najkrótszy czas" },
  { value: "stops", label: "Najmniej przesiadek" },
];

export function Filters({ value, onChange, resultCount, totalCount }: Props) {
  const set = <K extends keyof FilterState>(key: K, v: FilterState[K]) => onChange({ ...value, [key]: v });
  const active =
    value.maxPricePLN !== null || value.maxStops !== null || value.maxLegMinutes !== null || value.checkedBagOnly;

  return (
    <section aria-label="Filtry i sortowanie" className="card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Pokazano <strong className="text-slate-900">{resultCount}</strong> z {totalCount} ofert
        </p>
        <div className="flex items-center gap-2">
          {active && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onChange({ ...value, maxPricePLN: null, maxStops: null, maxLegMinutes: null, checkedBagOnly: false })}
            >
              Wyczyść filtry
            </button>
          )}
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Sortuj
            <select className="input !w-auto !py-2" value={value.sort} onChange={(e) => set("sort", e.target.value as SortKey)}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="f-price" className="field-label">
            Cena maks. (zł)
          </label>
          <input
            id="f-price"
            type="number"
            inputMode="numeric"
            min={0}
            step={50}
            className="input"
            placeholder="bez limitu"
            value={value.maxPricePLN ?? ""}
            onChange={(e) => set("maxPricePLN", e.target.value === "" ? null : Math.max(0, Number(e.target.value)))}
          />
        </div>
        <div>
          <label htmlFor="f-stops" className="field-label">
            Przesiadki
          </label>
          <select
            id="f-stops"
            className="input"
            value={value.maxStops === null ? "any" : String(value.maxStops)}
            onChange={(e) => set("maxStops", e.target.value === "any" ? null : Number(e.target.value))}
          >
            <option value="any">dowolna liczba</option>
            <option value="0">bez przesiadek</option>
            <option value="1">maks. 1</option>
            <option value="2">maks. 2</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-leg" className="field-label">
            Czas podróży (w jedną stronę)
          </label>
          <select
            id="f-leg"
            className="input"
            value={value.maxLegMinutes === null ? "any" : String(value.maxLegMinutes)}
            onChange={(e) => set("maxLegMinutes", e.target.value === "any" ? null : Number(e.target.value))}
          >
            <option value="any">bez limitu</option>
            <option value="180">maks. 3 h</option>
            <option value="300">maks. 5 h</option>
            <option value="480">maks. 8 h</option>
            <option value="720">maks. 12 h</option>
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={value.checkedBagOnly}
              onChange={(e) => set("checkedBagOnly", e.target.checked)}
            />
            Bagaż rejestrowany w cenie
          </label>
        </div>
      </div>
    </section>
  );
}
