import { googleFlightsUrl } from "./format";
import type { FlightQuery, Offer, Slice } from "./types";

interface BuildOfferInput {
  id: string;
  provider: Offer["provider"];
  isDemo: boolean;
  query: FlightQuery;
  slices: Slice[];
  priceOriginal: number;
  currencyOriginal: string;
  pricePLN: number;
}

/** Składa ofertę z odcinków i wylicza pola pochodne (przesiadki, czas, bagaż). */
export function buildOffer(input: BuildOfferInput): Offer {
  const { query, slices } = input;
  const segments = slices.flatMap((s) => s.segments);
  const carriers = [...new Set(segments.map((s) => s.carrierName))];
  const returnDate = query.returnDate;
  return {
    id: input.id,
    provider: input.provider,
    isDemo: input.isDemo,
    origin: query.origin,
    destination: query.destination,
    departureDate: query.departureDate,
    returnDate,
    tripType: returnDate ? "roundTrip" : "oneWay",
    cabin: query.cabin,
    priceOriginal: input.priceOriginal,
    currencyOriginal: input.currencyOriginal,
    pricePLN: Math.round(input.pricePLN),
    slices,
    maxStops: Math.max(0, ...slices.map((s) => s.stops)),
    longestSliceMinutes: Math.max(0, ...slices.map((s) => s.durationMinutes)),
    checkedBagIncluded: segments.length > 0 && segments.every((s) => s.checkedBagIncluded),
    carriers,
    bookingUrl: googleFlightsUrl(query.origin, query.destination, query.departureDate, returnDate),
  };
}

/** Oferta to wszystkie odcinki w jedną stronę; liczy przesiadki jako liczbę odcinków minus jeden. */
export function sliceFromSegments(
  from: string,
  to: string,
  segments: Slice["segments"],
  durationMinutes: number,
): Slice {
  return {
    from,
    to,
    departAt: segments[0]?.departAt ?? "",
    arriveAt: segments[segments.length - 1]?.arriveAt ?? "",
    durationMinutes,
    stops: Math.max(0, segments.length - 1),
    segments,
  };
}
