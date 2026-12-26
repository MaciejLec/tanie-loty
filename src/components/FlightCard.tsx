import { airportLabel, findAirport } from "@/lib/airports";
import { dayOffset, dateOf, timeOf, formatDayShortPL, formatDatePL } from "@/lib/dates";
import { formatDuration, formatPLN, formatStops } from "@/lib/format";
import type { Offer, Slice } from "@/lib/types";

function SliceRow({ slice, label }: { slice: Slice; label: string }) {
  const offset = dayOffset(slice.departAt, slice.arriveAt);
  const from = findAirport(slice.from);
  const to = findAirport(slice.to);
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-5">
      <span className="w-14 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:w-20">{label}</span>
      <div className="flex min-w-0 items-center gap-3">
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums text-slate-900">{timeOf(slice.departAt)}</p>
          <p className="font-mono text-xs text-slate-500">{slice.from}</p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <p className="text-xs text-slate-500">{formatDuration(slice.durationMinutes)}</p>
          <div className="relative h-px w-full bg-slate-300">
            <span className="absolute -top-1 left-0 h-2 w-2 rounded-full bg-slate-400" />
            <span className="absolute -top-1 right-0 h-2 w-2 rounded-full bg-brand-600" />
          </div>
          <p className="text-xs text-slate-500">{formatStops(slice.stops)}</p>
        </div>
        <div>
          <p className="text-lg font-semibold tabular-nums text-slate-900">
            {timeOf(slice.arriveAt)}
            {offset > 0 && <sup className="ml-0.5 text-xs text-brand-700">+{offset}</sup>}
          </p>
          <p className="font-mono text-xs text-slate-500">{slice.to}</p>
        </div>
      </div>
      <span className="hidden text-right text-xs text-slate-500 sm:block">
        {from?.city ?? slice.from} → {to?.city ?? slice.to}
      </span>
    </div>
  );
}

export function FlightCard({ offer, adults }: { offer: Offer; adults: number }) {
  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-stretch sm:gap-6">
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{offer.carriers.join(" · ")}</span>
            <span aria-hidden>•</span>
            <span>
              {formatDayShortPL(offer.departureDate)}
              {offer.returnDate ? ` – ${formatDayShortPL(offer.returnDate)}` : ""}
            </span>
            {offer.checkedBagIncluded ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">✓ Bagaż rejestrowany</span>
            ) : (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">Tylko bagaż podręczny</span>
            )}
            {offer.isDemo && <span className="badge-demo">PRZYKŁADOWA</span>}
          </div>

          {offer.slices.map((slice, i) => (
            <SliceRow key={`${offer.id}-${i}`} slice={slice} label={i === 0 ? "Tam" : "Powrót"} />
          ))}

          <details className="group text-sm text-slate-600">
            <summary className="cursor-pointer select-none font-medium text-brand-700 hover:underline">
              Szczegóły połączenia
            </summary>
            <div className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
              {offer.slices.map((slice, si) => (
                <div key={si} className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {si === 0 ? "Lot w tamtą stronę" : "Lot powrotny"} · {airportLabel(slice.from)} → {airportLabel(slice.to)}
                  </p>
                  {slice.segments.map((seg, idx) => (
                    <div key={idx} className="flex flex-wrap gap-x-3 gap-y-1">
                      <span className="font-mono text-slate-800">{seg.flightNumber}</span>
                      <span>{seg.carrierName}</span>
                      <span>
                        {seg.from} {timeOf(seg.departAt)} ({formatDatePL(dateOf(seg.departAt))}) → {seg.to} {timeOf(seg.arriveAt)}
                      </span>
                      <span className="text-slate-500">{formatDuration(seg.durationMinutes)}</span>
                      <span className={seg.checkedBagIncluded ? "text-emerald-700" : "text-slate-500"}>
                        {seg.checkedBagIncluded ? "bagaż rejestrowany w cenie" : "bez bagażu rejestrowanego"}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </details>
        </div>

        <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:w-56 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="text-2xl font-bold tabular-nums text-brand-700">{formatPLN(offer.pricePLN)}</p>
            <p className="text-xs text-slate-500">
              łącznie za {adults} os.
              {offer.currencyOriginal !== "PLN" && ` · ${offer.priceOriginal} ${offer.currencyOriginal}`}
            </p>
          </div>
          <a
            href={offer.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-auto whitespace-nowrap sm:w-full"
          >
            Zarezerwuj ↗
          </a>
          <p className="hidden text-[11px] leading-tight text-slate-400 sm:block">
            Otworzy wyszukiwarkę trasy i daty; wybór i płatność u przewoźnika.
          </p>
        </div>
      </div>
    </article>
  );
}
