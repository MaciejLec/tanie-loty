const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const MONTHS_SHORT = [
  "sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru",
];
const WEEKDAYS_SHORT = ["niedz.", "pon.", "wt.", "śr.", "czw.", "pt.", "sob."];

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = parseIsoDate(value);
  return !Number.isNaN(d.getTime()) && formatIsoDate(d) === value;
}

/** Parsuje YYYY-MM-DD jako datę UTC (bez przesunięć strefy czasowej). */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return formatIsoDate(d);
}

export function diffDays(fromIso: string, toIso: string): number {
  return Math.round((parseIsoDate(toIso).getTime() - parseIsoDate(fromIso).getTime()) / 86_400_000);
}

/** Dzisiejsza data w strefie Europe/Warsaw (YYYY-MM-DD). */
export function todayIso(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts;
}

/** Np. „12 sty 2027”. Ręczne nazwy miesięcy, żeby wynik był taki sam na serwerze i w przeglądarce. */
export function formatDatePL(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Np. „wt., 12 sty”. */
export function formatDayShortPL(iso: string): string {
  const d = parseIsoDate(iso);
  return `${WEEKDAYS_SHORT[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

export function weekdayIndex(iso: string): number {
  return parseIsoDate(iso).getUTCDay();
}

/** Godzina z lokalnego znacznika „YYYY-MM-DDTHH:MM” (bez przeliczania strefy). */
export function timeOf(localDateTime: string): string {
  return localDateTime.slice(11, 16);
}

/** Data z lokalnego znacznika „YYYY-MM-DDTHH:MM”. */
export function dateOf(localDateTime: string): string {
  return localDateTime.slice(0, 10);
}

/** Liczba dni, o które przesunięto przylot względem wylotu (dla „+1”). */
export function dayOffset(departLocal: string, arriveLocal: string): number {
  return diffDays(dateOf(departLocal), dateOf(arriveLocal));
}
