/** Kwota w złotych, np. „1 234 zł”. Spacja jest twarda (nbsp), dzięki temu wynik jest deterministyczny. */
export function formatPLN(amount: number): string {
  const rounded = Math.round(amount).toString();
  return `${rounded.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0zł`;
}

/** Czas trwania, np. „2 h 35 min”. */
export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/** Liczba przesiadek po polsku. */
export function formatStops(stops: number): string {
  if (stops === 0) return "bez przesiadek";
  if (stops === 1) return "1 przesiadka";
  return `${stops} przesiadki`;
}

/**
 * Parsuje czas trwania w formacie ISO 8601 („PT2H35M”, „PT45M”, „PT12H”).
 * Zwraca liczbę minut albo null, gdy format jest nieznany.
 */
export function parseIsoDuration(value: string): number | null {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(value);
  if (!match) return null;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  return days * 24 * 60 + hours * 60 + minutes;
}

/** Link do wyszukiwania lotu na Google Flights (punkt wyjścia do rezerwacji). */
export function googleFlightsUrl(origin: string, destination: string, departureDate: string, returnDate: string | null): string {
  const base = `Flights to ${destination} from ${origin} on ${departureDate}`;
  const query = returnDate ? `${base} through ${returnDate}` : base;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(query)}&hl=pl&curr=PLN`;
}
