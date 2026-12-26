import { buildOffer, sliceFromSegments } from "../offer";
import { parseIsoDuration } from "../format";
import type { FlightQuery, Offer, Segment, Slice } from "../types";
import { convertToPLN } from "./currency";
import type { FlightProvider, ProviderResult } from "./index";

/**
 * Prawdziwe oferty z API Duffel (https://duffel.com/docs/api).
 * Używa klucza z DUFFEL_API_KEY (testowy: duffel_test_...). Brak zależności zewnętrznych – zwykły fetch.
 */

const BASE_URL = "https://api.duffel.com";
const DUFFEL_VERSION = "v2";
const MAX_OFFERS = 40;

// Minimalne typy odpowiedzi Duffel, tylko pola, których używamy.
interface DuffelPlace {
  iata_code: string;
}
interface DuffelBaggage {
  type: string;
  quantity: number;
}
interface DuffelSegment {
  origin: DuffelPlace;
  destination: DuffelPlace;
  departing_at: string;
  arriving_at: string;
  duration?: string;
  marketing_carrier: { name: string; iata_code: string };
  marketing_carrier_flight_number: string;
  passengers?: { baggages?: DuffelBaggage[] }[];
}
interface DuffelSlice {
  origin: DuffelPlace;
  destination: DuffelPlace;
  duration?: string;
  segments: DuffelSegment[];
}
interface DuffelOffer {
  id: string;
  total_amount: string;
  total_currency: string;
  slices: DuffelSlice[];
}

function minutesBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}Z`) - Date.parse(`${a}Z`)) / 60000);
}

function mapSegment(seg: DuffelSegment): Segment {
  const bags = seg.passengers?.[0]?.baggages ?? [];
  const checked = bags.some((b) => b.type === "checked" && b.quantity >= 1);
  return {
    from: seg.origin.iata_code,
    to: seg.destination.iata_code,
    departAt: seg.departing_at.slice(0, 16),
    arriveAt: seg.arriving_at.slice(0, 16),
    carrierName: seg.marketing_carrier.name,
    carrierCode: seg.marketing_carrier.iata_code,
    flightNumber: `${seg.marketing_carrier.iata_code}${seg.marketing_carrier_flight_number}`,
    durationMinutes:
      (seg.duration && parseIsoDuration(seg.duration)) || minutesBetween(seg.departing_at, seg.arriving_at),
    checkedBagIncluded: checked,
  };
}

function mapSlice(slice: DuffelSlice): Slice {
  const segments = slice.segments.map(mapSegment);
  const duration =
    (slice.duration && parseIsoDuration(slice.duration)) ||
    (segments.length ? minutesBetween(segments[0].departAt, segments[segments.length - 1].arriveAt) : 0);
  return sliceFromSegments(slice.origin.iata_code, slice.destination.iata_code, segments, duration);
}

async function duffelRequest(path: string, apiKey: string, body: unknown): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Duffel-Version": DUFFEL_VERSION,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new Error("Nie udało się połączyć z API Duffel. Sprawdź połączenie z internetem.");
  }
  const json = (await res.json().catch(() => null)) as
    | { data?: unknown; errors?: { message?: string; title?: string }[] }
    | null;
  if (!res.ok) {
    const message = json?.errors?.[0]?.message ?? json?.errors?.[0]?.title ?? `kod ${res.status}`;
    throw new Error(`API Duffel zwróciło błąd: ${message}`);
  }
  return json?.data;
}

export class DuffelProvider implements FlightProvider {
  readonly name = "duffel" as const;
  readonly isDemo = false;

  constructor(private readonly apiKey: string) {}

  async search(query: FlightQuery): Promise<ProviderResult> {
    const slices = [
      { origin: query.origin, destination: query.destination, departure_date: query.departureDate },
    ];
    if (query.returnDate) {
      slices.push({ origin: query.destination, destination: query.origin, departure_date: query.returnDate });
    }

    const data = (await duffelRequest("/air/offer_requests?return_offers=true", this.apiKey, {
      data: {
        slices,
        passengers: Array.from({ length: query.adults }, () => ({ type: "adult" })),
        cabin_class: query.cabin,
      },
    })) as { offers?: DuffelOffer[] } | undefined;

    const raw = data?.offers ?? [];
    const warnings: string[] = [];
    let skippedCurrency = 0;
    const offers: Offer[] = [];

    for (const o of raw) {
      const total = Number(o.total_amount);
      const pricePLN = convertToPLN(total, o.total_currency);
      if (pricePLN === null || !Number.isFinite(total)) {
        skippedCurrency++;
        continue;
      }
      offers.push(
        buildOffer({
          id: `duffel-${o.id}`,
          provider: "duffel",
          isDemo: false,
          query,
          slices: o.slices.map(mapSlice),
          priceOriginal: total,
          currencyOriginal: o.total_currency,
          pricePLN,
        }),
      );
    }

    if (skippedCurrency > 0) {
      warnings.push(`Pominięto ${skippedCurrency} ofert w walutach bez kursu do PLN (obsługiwane: PLN, EUR).`);
    }
    if (this.apiKey.startsWith("duffel_test_")) {
      warnings.unshift(
        "Klucz testowy Duffel: oferty pochodzą z testowego przewoźnika (Duffel Airways) i nie są prawdziwymi cenami ani rozkładami.",
      );
    }
    if (raw.length === 0) {
      warnings.push("Brak ofert dla tej trasy i daty.");
    }

    offers.sort((a, b) => a.pricePLN - b.pricePLN);
    return { offers: offers.slice(0, MAX_OFFERS), warnings };
  }
}
