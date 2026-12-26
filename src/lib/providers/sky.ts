import { buildOffer, sliceFromSegments } from "../offer";
import type { FlightQuery, Offer, Segment, Slice } from "../types";
import type { FlightProvider, ProviderResult } from "./index";

/**
 * Oferty z Sky Scrapper (Air Scraper) przez RapidAPI, endpoint searchFlights.
 * Nieoficjalne źródło (pośrednik Skyscanner). Klucz z RAPIDAPI_KEY, czytany tylko na serwerze.
 * Ceny przychodzą od razu w PLN (market pl-PL), więc nie są przeliczane.
 */

const HOST = "sky-scrapper.p.rapidapi.com";
const BASE_URL = `https://${HOST}`;
const MAX_OFFERS = 40;

// Minimalne typy odpowiedzi, tylko pola, których używamy.
interface SkyAirport {
  skyId: string;
  entityId: string;
}
interface SkyAirportResult {
  navigation?: {
    entityType?: string;
    relevantFlightParams?: { skyId?: string; entityId?: string };
  };
}
interface SkyPlace {
  flightPlaceId: string;
  displayCode: string;
}
interface SkySegment {
  origin: SkyPlace;
  destination: SkyPlace;
  departure: string;
  arrival: string;
  durationInMinutes: number;
  flightNumber: string;
  marketingCarrier: { name: string; alternateId: string };
}
interface SkyLeg {
  origin: SkyPlace;
  destination: SkyPlace;
  durationInMinutes: number;
  departure: string;
  arrival: string;
  segments: SkySegment[];
}
interface SkyItinerary {
  id: string;
  price: { raw: number };
  legs: SkyLeg[];
}
interface SkySearchData {
  context?: { status?: string };
  itineraries?: SkyItinerary[];
}

/** Wynik searchAirport ma kilka pozycji (miasto, lotniska). Bierzemy lotnisko o dokładnie tym kodzie IATA. */
export function pickAirport(results: SkyAirportResult[], iata: string): SkyAirport | null {
  for (const r of results) {
    const nav = r.navigation;
    const params = nav?.relevantFlightParams;
    if (nav?.entityType === "AIRPORT" && params?.skyId === iata && params.entityId) {
      return { skyId: params.skyId, entityId: params.entityId };
    }
  }
  return null;
}

function toLocalMinute(value: string): string {
  return value.slice(0, 16);
}

function mapSegment(seg: SkySegment): Segment {
  return {
    from: seg.origin.displayCode,
    to: seg.destination.displayCode,
    departAt: toLocalMinute(seg.departure),
    arriveAt: toLocalMinute(seg.arrival),
    carrierName: seg.marketingCarrier.name,
    carrierCode: seg.marketingCarrier.alternateId,
    flightNumber: `${seg.marketingCarrier.alternateId}${seg.flightNumber}`,
    durationMinutes: seg.durationInMinutes,
    // Sky Scrapper nie podaje informacji o bagażu, więc przyjmujemy brak (nieznane).
    checkedBagIncluded: false,
  };
}

function mapLeg(leg: SkyLeg): Slice {
  const segments = leg.segments.map(mapSegment);
  return sliceFromSegments(leg.origin.displayCode, leg.destination.displayCode, segments, leg.durationInMinutes);
}

async function skyGet<T>(path: string, params: Record<string, string>, apiKey: string): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "x-rapidapi-key": apiKey, "x-rapidapi-host": HOST, Accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    throw new Error("Nie udało się połączyć z API Sky Scrapper. Sprawdź połączenie z internetem.");
  }
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: unknown } | null;
  if (!res.ok || !json) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("Sky Scrapper odrzucił klucz RAPIDAPI_KEY (sprawdź klucz i subskrypcję planu).");
    }
    throw new Error(`API Sky Scrapper zwróciło błąd: kod ${res.status}`);
  }
  if (json.status === false) {
    throw new Error(`API Sky Scrapper zwróciło błąd: ${JSON.stringify(json.message)}`);
  }
  return json as T;
}

export class SkyProvider implements FlightProvider {
  readonly name = "sky" as const;
  readonly isDemo = false;
  private readonly airports = new Map<string, SkyAirport>();

  constructor(private readonly apiKey: string) {}

  /** Identyfikatory lotnisk są stabilne, więc zapamiętujemy je w procesie serwera. */
  private async resolveAirport(iata: string): Promise<SkyAirport> {
    const cached = this.airports.get(iata);
    if (cached) return cached;
    const data = await skyGet<{ data?: SkyAirportResult[] }>(
      "/api/v1/flights/searchAirport",
      { query: iata, locale: "en-US" },
      this.apiKey,
    );
    const found = pickAirport(data.data ?? [], iata);
    if (!found) throw new Error(`Sky Scrapper nie zna lotniska ${iata}.`);
    this.airports.set(iata, found);
    return found;
  }

  async search(query: FlightQuery): Promise<ProviderResult> {
    const [origin, destination] = await Promise.all([
      this.resolveAirport(query.origin),
      this.resolveAirport(query.destination),
    ]);

    const params: Record<string, string> = {
      originSkyId: origin.skyId,
      destinationSkyId: destination.skyId,
      originEntityId: origin.entityId,
      destinationEntityId: destination.entityId,
      date: query.departureDate,
      cabinClass: query.cabin,
      adults: String(query.adults),
      sortBy: "best",
      currency: "PLN",
      market: "pl-PL",
      countryCode: "PL",
    };
    if (query.returnDate) params.returnDate = query.returnDate;

    const data = await skyGet<{ data?: SkySearchData }>("/api/v2/flights/searchFlights", params, this.apiKey);
    const itineraries = data.data?.itineraries ?? [];
    const warnings = ["Sky Scrapper nie podaje informacji o bagażu, więc filtr „bagaż rejestrowany” nie działa dla tych ofert."];
    if (data.data?.context?.status === "incomplete") {
      warnings.push("Sky Scrapper zwrócił niepełne wyniki. Spróbuj ponownie za chwilę, żeby zobaczyć więcej ofert.");
    }

    const offers: Offer[] = [];
    for (const it of itineraries.slice(0, MAX_OFFERS)) {
      if (!it.legs?.length || !Number.isFinite(it.price?.raw)) continue;
      const slices = it.legs.map(mapLeg);
      offers.push(
        buildOffer({
          id: `sky-${it.id}`,
          provider: "sky",
          isDemo: false,
          query,
          slices,
          priceOriginal: it.price.raw,
          currencyOriginal: "PLN",
          pricePLN: it.price.raw,
        }),
      );
    }
    return { offers, warnings };
  }
}
