"use client";

import type { CalendarDay } from "@/lib/types";
import { formatDayShortPL } from "@/lib/dates";
import { formatPLN } from "@/lib/format";

interface Props {
  days: CalendarDay[];
  selected: string;
  onPick: (date: string) => void;
}

/** Kalendarz cen: najtańsza oferta na każdy dzień w oknie ±3 dni. Kliknięcie zmienia datę wylotu. */
export function CalendarStrip({ days, selected, onPick }: Props) {
  const prices = days.map((d) => d.pricePLN).filter((p): p is number => p !== null);
  const min = prices.length ? Math.min(...prices) : null;

  return (
    <section aria-label="Kalendarz cen" className="card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Elastyczne daty · najtańsze ceny ±3 dni</h2>
        {min !== null && (
          <p className="text-xs text-slate-500">
            Najniżej: <span className="font-semibold text-emerald-700">{formatPLN(min)}</span>
          </p>
        )}
      </div>
      <div className="-mx-1 grid grid-cols-7 gap-1.5 overflow-x-auto px-1 sm:gap-2">
        {days.map((day) => {
          const isSelected = day.date === selected;
          const isCheapest = day.pricePLN !== null && day.pricePLN === min;
          return (
            <button
              key={day.date}
              type="button"
              disabled={day.pricePLN === null}
              onClick={() => onPick(day.date)}
              aria-pressed={isSelected}
              className={`flex min-w-0 flex-col items-center rounded-xl border px-1 py-2 text-center transition disabled:cursor-not-allowed disabled:opacity-40 ${
                isSelected
                  ? "border-brand-600 bg-brand-600 text-white shadow"
                  : isCheapest
                    ? "border-emerald-300 bg-emerald-50 text-slate-900 hover:border-emerald-500"
                    : "border-slate-200 bg-white text-slate-900 hover:border-brand-500"
              }`}
            >
              <span className={`text-[11px] font-medium ${isSelected ? "text-brand-100" : "text-slate-500"}`}>
                {formatDayShortPL(day.date)}
              </span>
              <span className="mt-1 text-xs font-semibold tabular-nums sm:text-sm">
                {day.pricePLN === null ? "—" : formatPLN(day.pricePLN)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
