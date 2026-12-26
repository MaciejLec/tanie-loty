import { distanceKm, utcOffsetHours } from "../airports";
import { buildOffer, sliceFromSegments } from "../offer";
import { parseIsoDate } from "../dates";
import type { FlightQuery, Offer, Segment, Slice } from "../types";
import type { FlightProvider, ProviderResult } from "./index";

/**
 * Tryb demonstracyjny: deterministyczne, PRZYKŁADOWE oferty (nie są prawdziwymi cenami).
 * Ten sam zapytanie zawsze zwraca te same wyniki, więc kalendarz cen jest spójny.
 */

interface AirlineInfo {
  code: string;
  name: string;
  factor: number; // mnożnik ceny
  checkedBag: boolean;
}

const AIRLINES: AirlineInfo[] = [
  { code: "FR", name: "Ryanair", factor: 0.8, checkedBag: false },
  { code: "W6", name: "Wizz Air", factor: 0.75, checkedBag: false },
  { code: "U2", name: "easyJet", factor: 0.85, checkedBag: false },
  { code: "LO", name: "LOT", factor: 1.25, checkedBag: true },
  { code: "LH", name: "Lufthansa", factor: 1.35, checkedBag: true },
  { code: "KL", name: "KLM", factor: 1.3, checkedBag: true },
  { code: "BA", name: "British Airways", factor: 1.4, checkedBag: true },
  { code: "TK", name: "Turkish Airlines", factor: 1.1, checkedBag: true },
];

const HUBS = ["FRA", "AMS", "IST", "CDG", "MUC", "VIE", "ARN", "HEL", "CPH", "ZRH"];

const CABIN_FACTOR: Record<FlightQuery["cabin"], number> = {
  economy: 1,
  premium_economy: 1.6,
  business: 3.2,
  first: 5,
};

/** Hash tekstu (FNV-1a) jako ziarno generatora. */
function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Prosty deterministyczny generator liczb z przedziału [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Minuty od 1970 dla lokalnej daty i godziny (bez strefy – tylko do arytmetyki). */
function localMinutes(dateIso: string, hour: number, minute: number): number {
  return Math.round(parseIsoDate(dateIso).getTime() / 60000) + hour * 60 + minute;
}

function formatLocal(minutes: number): string {
  const d = new Date(minutes * 60000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** Różnica stref (w godzinach) między lotniskami, wg przesunięć krajów. */
function tzDiffHours(from: string, to: string): number {
  return utcOffsetHours(to) - utcOffsetHours(from);
}

/** Buduje jeden kierunek z przesiadkami (hubami) i czasami. */
function buildSlice(
  rng: () => number,
  from: string,
  to: string,
  dateIso: string,
  airline: AirlineInfo,
  stops: number,
): Slice {
  const dist = Math.max(distanceKm(from, to), 1);
  const totalFlight = (dist / 800) * 60 + 35; // minuty w powietrzu, z zapasem na rulowanie
  const hubPool = HUBS.filter((h) => h !== from && h !== to);
  const path: string[] = [from];
  for (let i = 0; i < stops; i++) {
    path.push(hubPool[Math.floor(rng() * hubPool.length)]);
  }
  path.push(to);

  let cursor = localMinutes(dateIso, 6 + Math.floor(rng() * 15), Math.floor(rng() * 12) * 5);
  let layoverTotal = 0;
  const segments: Segment[] = [];

  for (let i = 0; i < path.length - 1; i++) {
    const segFrom = path[i];
    const segTo = path[i + 1];
    const share = distanceKm(segFrom, segTo) / dist;
    const elapsed = Math.max(40, Math.round(totalFlight * share));
    const departMinutes = cursor;
    const arriveMinutes = departMinutes + elapsed + tzDiffHours(segFrom, segTo) * 60;
    segments.push({
      from: segFrom,
      to: segTo,
      departAt: formatLocal(departMinutes),
      arriveAt: formatLocal(arriveMinutes),
      carrierName: airline.name,
      carrierCode: airline.code,
      flightNumber: `${airline.code}${100 + Math.floor(rng() * 899)}`,
      durationMinutes: elapsed,
      checkedBagIncluded: airline.checkedBag,
    });
    // Przesiadka 60–150 min, liczona na czasie lokalnym lotniska przesiadkowego.
    const isLast = i === path.length - 2;
    const layover = isLast ? 0 : 60 + Math.floor(rng() * 90);
    layoverTotal += layover;
    cursor = arriveMinutes + layover;
  }

  // Czas całkowity: suma czasów lotów i przesiadek (czasy lokalne nie wpływają na wynik).
  const duration = segments.reduce((sum, seg) => sum + seg.durationMinutes, 0) + layoverTotal;

  return sliceFromSegments(from, to, segments, duration);
}

export class DemoProvider implements FlightProvider {
  readonly name = "demo" as const;
  readonly isDemo = true;

  async search(query: FlightQuery): Promise<ProviderResult> {
    const seed = hashString(
      `${query.origin}|${query.destination}|${query.departureDate}|${query.returnDate ?? ""}|${query.cabin}|${query.adults}`,
    );
    const rng = mulberry32(seed);
    const dist = distanceKm(query.origin, query.destination);

    // Dzień tygodnia wpływa na cenę: piątki i niedziele droższe, wtorki tańsze.
    const weekdayFactor = [1.1, 0.9, 0.85, 0.9, 1.0, 1.2, 1.15][parseIsoDate(query.departureDate).getUTCDay()];
    // Cena zmienia się od dnia do dnia (deterministycznie dla danej daty), więc kalendarz ma sens.
    const dateRng = mulberry32(hashString(`${query.origin}|${query.destination}|${query.departureDate}`));
    const dateFactor = 0.85 + dateRng() * 0.4;
    const basePLN = (120 + dist * 0.09) * weekdayFactor * dateFactor * CABIN_FACTOR[query.cabin];

    const count = 4 + Math.floor(rng() * 4);
    const offers: Offer[] = [];

    for (let i = 0; i < count; i++) {
      const airline = AIRLINES[Math.floor(rng() * AIRLINES.length)];
      const shortRoute = dist < 1800;
      const stops = rng() < (shortRoute ? 0.65 : 0.35) ? 0 : rng() < 0.7 ? 1 : 2;
      const stopsFactor = stops === 0 ? 1 : stops === 1 ? 0.88 : 0.78;
      const noise = 0.9 + rng() * 0.2;

      const outPrice = basePLN * airline.factor * stopsFactor * noise;
      const outSlice = buildSlice(rng, query.origin, query.destination, query.departureDate, airline, stops);
      const slices: Slice[] = [outSlice];
      let total = outPrice;

      if (query.returnDate) {
        const retStops = rng() < 0.6 ? 0 : 1;
        const retPrice = basePLN * airline.factor * (retStops === 0 ? 1 : 0.88) * (0.9 + rng() * 0.2);
        slices.push(buildSlice(rng, query.destination, query.origin, query.returnDate, airline, retStops));
        total = (outPrice + retPrice) * 0.94;
      }

      const pricePLN = total * query.adults;
      const id = `demo-${seed.toString(16)}-${i}`;
      offers.push(
        buildOffer({
          id,
          provider: "demo",
          isDemo: true,
          query,
          slices,
          priceOriginal: Math.round(pricePLN),
          currencyOriginal: "PLN",
          pricePLN,
        }),
      );
    }

    offers.sort((a, b) => a.pricePLN - b.pricePLN);
    return { offers, warnings: [] };
  }
}
