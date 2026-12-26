import { ANYWHERE_CANDIDATES, DEAL_DESTINATIONS, DEFAULT_ORIGIN, isKnownAirport } from "./airports";
import { addDays, diffDays, isIsoDate, todayIso } from "./dates";
import { getProvider, type FlightProvider } from "./providers";
import {
  ANYWHERE,
  type CabinClass,
  type CalendarDay,
  type CalendarResponse,
  type FlightQuery,
  type Offer,
  type SearchParams,
  type SearchResponse,
  type TripType,
} from "./types";

const MAX_DAYS_AHEAD = 330;
const CABINS: CabinClass[] = ["economy", "premium_economy", "business", "first"];
const CALENDAR_RADIUS = 3;

export class ValidationError extends Error {}

function anywhereLimit(): number {
  const n = Number(process.env.ANYWHERE_MAX_DESTINATIONS);
  return Number.isInteger(n) && n > 0 ? Math.min(n, ANYWHERE_CANDIDATES.length) : 12;
}

function validateDate(value: string | null, label: string): string {
  if (!value || !isIsoDate(value)) throw new ValidationError(`Podaj poprawną datę (${label}).`);
  const today = todayIso();
  if (value < today) throw new ValidationError("Data nie może być w przeszłości.");
  if (diffDays(today, value) > MAX_DAYS_AHEAD) {
    throw new ValidationError(`Można szukać lotów najwyżej ${MAX_DAYS_AHEAD} dni do przodu.`);
  }
  return value;
}

function validateAirport(value: string | null, label: string): string {
  const code = (value ?? "").trim().toUpperCase();
  if (!isKnownAirport(code)) throw new ValidationError(`Wybierz lotnisko: ${label}.`);
  return code;
}

/** Waliduje parametry z URL-a lub formularza. Rzuca ValidationError z komunikatem po polsku. */
export function parseSearchParams(input: URLSearchParams): SearchParams {
  const origin = validateAirport(input.get("origin") ?? DEFAULT_ORIGIN, "wylot");
  const rawDestination = (input.get("destination") ?? "").trim().toUpperCase();
  let destination: string;
  if (rawDestination === ANYWHERE) {
    destination = ANYWHERE;
  } else {
    destination = validateAirport(rawDestination, "cel podróży");
  }
  if (destination === origin) throw new ValidationError("Lotnisko wylotu i celu muszą być różne.");

  const tripType: TripType = input.get("tripType") === "roundTrip" ? "roundTrip" : "oneWay";
  const departureDate = validateDate(input.get("departureDate"), "wylot");
  let returnDate: string | null = null;
  if (tripType === "roundTrip") {
    returnDate = validateDate(input.get("returnDate"), "powrót");
    if (returnDate <= departureDate) {
      throw new ValidationError("Data powrotu musi być późniejsza niż data wylotu.");
    }
  }

  const adultsRaw = Number(input.get("adults") ?? 1);
  const adults = Number.isInteger(adultsRaw) && adultsRaw >= 1 && adultsRaw <= 6 ? adultsRaw : 1;
  const cabinRaw = input.get("cabin") as CabinClass | null;
  const cabin: CabinClass = cabinRaw && CABINS.includes(cabinRaw) ? cabinRaw : "economy";

  return { origin, destination, departureDate, returnDate, tripType, adults, cabin };
}

/** Uruchamia zapytania z ograniczoną równoległością. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

function toQuery(params: SearchParams, destination: string): FlightQuery {
  return {
    origin: params.origin,
    destination,
    departureDate: params.departureDate,
    returnDate: params.tripType === "roundTrip" ? params.returnDate : null,
    adults: params.adults,
    cabin: params.cabin,
  };
}

function sortByPrice(offers: Offer[]): Offer[] {
  return [...offers].sort((a, b) => a.pricePLN - b.pricePLN);
}

/** Główne wyszukiwanie: konkretny kierunek albo „Dokądkolwiek”. */
export async function runSearch(params: SearchParams, provider: FlightProvider = getProvider()): Promise<SearchResponse> {
  const warnings: string[] = [];
  let offers: Offer[];

  if (params.destination === ANYWHERE) {
    const destinations = ANYWHERE_CANDIDATES.filter((c) => c !== params.origin).slice(0, anywhereLimit());
    const results = await mapLimit(destinations, 4, async (dest) => {
      try {
        return { dest, result: await provider.search(toQuery(params, dest)) };
      } catch (error) {
        return { dest, error: error instanceof Error ? error.message : "nieznany błąd" };
      }
    });
    const cheapestPerDestination: Offer[] = [];
    let failures = 0;
    for (const r of results) {
      if ("error" in r) {
        failures++;
        continue;
      }
      warnings.push(...r.result.warnings);
      const best = sortByPrice(r.result.offers)[0];
      if (best) cheapestPerDestination.push(best);
    }
    if (failures > 0) warnings.push(`Nie udało się sprawdzić ${failures} z ${destinations.length} kierunków.`);
    if (failures === destinations.length) {
      const first = results[0];
      throw new Error("error" in first ? first.error : "Wyszukiwanie nie powiodło się.");
    }
    offers = sortByPrice(cheapestPerDestination);
    warnings.unshift(`Pokazano najtańszą ofertę z każdego z ${destinations.length} sprawdzonych kierunków.`);
  } else {
    const result = await provider.search(toQuery(params, params.destination));
    offers = sortByPrice(result.offers);
    warnings.push(...result.warnings);
  }

  return {
    params,
    offers,
    isDemo: provider.isDemo,
    provider: provider.name,
    warnings,
    searchedAt: new Date().toISOString(),
  };
}

/** Kalendarz cen: najtańsza oferta dla każdego dnia w oknie ±3 dni wokół wybranej daty. */
export async function runCalendar(
  params: SearchParams,
  provider: FlightProvider = getProvider(),
): Promise<CalendarResponse> {
  const today = todayIso();
  const offsets = Array.from({ length: CALENDAR_RADIUS * 2 + 1 }, (_, i) => i - CALENDAR_RADIUS);
  const days: CalendarDay[] = await mapLimit(offsets, 4, async (offset) => {
    const date = addDays(params.departureDate, offset);
    if (date < today) return { date, pricePLN: null };
    const returnDate =
      params.tripType === "roundTrip" && params.returnDate ? addDays(params.returnDate, offset) : null;
    try {
      const result = await provider.search({
        origin: params.origin,
        destination: params.destination,
        departureDate: date,
        returnDate,
        adults: params.adults,
        cabin: params.cabin,
      });
      const best = sortByPrice(result.offers)[0];
      return { date, pricePLN: best ? best.pricePLN : null };
    } catch {
      return { date, pricePLN: null };
    }
  });

  return {
    origin: params.origin,
    destination: params.destination,
    tripType: params.tripType,
    days,
    isDemo: provider.isDemo,
  };
}

export interface DealItem {
  destination: string;
  offer: Offer | null;
}

export interface DealsResponse {
  origin: string;
  departureDate: string;
  isDemo: boolean;
  items: DealItem[];
  cachedAt: string;
}

const DEALS_TTL_MS = 30 * 60 * 1000;
const dealsCache = new Map<string, { at: number; value: DealsResponse }>();

/** Okazje z wybranego lotniska: najtańsze loty w jedną stronę za ok. 3 tygodnie. Cache 30 min. */
export async function getDeals(origin: string, provider: FlightProvider = getProvider()): Promise<DealsResponse> {
  const cached = dealsCache.get(origin);
  if (cached && Date.now() - cached.at < DEALS_TTL_MS && cached.value.isDemo === provider.isDemo) {
    return cached.value;
  }
  const departureDate = addDays(todayIso(), 21);
  const destinations = DEAL_DESTINATIONS.filter((d) => d !== origin);
  const items = await mapLimit(destinations, 4, async (destination): Promise<DealItem> => {
    try {
      const result = await provider.search({
        origin,
        destination,
        departureDate,
        returnDate: null,
        adults: 1,
        cabin: "economy",
      });
      return { destination, offer: sortByPrice(result.offers)[0] ?? null };
    } catch {
      return { destination, offer: null };
    }
  });
  items.sort((a, b) => (a.offer?.pricePLN ?? Infinity) - (b.offer?.pricePLN ?? Infinity));
  const value: DealsResponse = {
    origin,
    departureDate,
    isDemo: provider.isDemo,
    items,
    cachedAt: new Date().toISOString(),
  };
  dealsCache.set(origin, { at: Date.now(), value });
  return value;
}
