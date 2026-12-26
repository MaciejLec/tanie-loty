import type { Offer } from "./types";

export type SortKey = "price" | "duration" | "stops";

export interface FilterState {
  maxPricePLN: number | null;
  maxStops: number | null; // null = bez ograniczeń; 0, 1, 2 = maks. liczba przesiadek w kierunku
  maxLegMinutes: number | null; // null = bez ograniczeń; maks. czas jednego kierunku
  checkedBagOnly: boolean;
  sort: SortKey;
}

export const DEFAULT_FILTERS: FilterState = {
  maxPricePLN: null,
  maxStops: null,
  maxLegMinutes: null,
  checkedBagOnly: false,
  sort: "price",
};

/** Zwraca oferty spełniające filtry (bez zmiany oryginalnej tablicy). */
export function applyFilters(offers: Offer[], filters: FilterState): Offer[] {
  return offers.filter((offer) => {
    if (filters.maxPricePLN !== null && offer.pricePLN > filters.maxPricePLN) return false;
    if (filters.maxStops !== null && offer.maxStops > filters.maxStops) return false;
    if (filters.maxLegMinutes !== null && offer.longestSliceMinutes > filters.maxLegMinutes) return false;
    if (filters.checkedBagOnly && !offer.checkedBagIncluded) return false;
    return true;
  });
}

/** Sortuje kopię tablicy ofert. Przy remisie zawsze najpierw tańsza oferta. */
export function sortOffers(offers: Offer[], sort: SortKey): Offer[] {
  const byPrice = (a: Offer, b: Offer) => a.pricePLN - b.pricePLN;
  const sorter: Record<SortKey, (a: Offer, b: Offer) => number> = {
    price: byPrice,
    duration: (a, b) => a.longestSliceMinutes - b.longestSliceMinutes || byPrice(a, b),
    stops: (a, b) => a.maxStops - b.maxStops || byPrice(a, b),
  };
  return [...offers].sort(sorter[sort]);
}

export function filtersFromSearchParams(params: URLSearchParams): FilterState {
  const num = (key: string): number | null => {
    const raw = params.get(key);
    if (raw === null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const stops = num("stops");
  const sort = params.get("sort");
  return {
    maxPricePLN: num("maxPrice"),
    maxStops: stops !== null && stops <= 2 ? stops : null,
    maxLegMinutes: num("maxLeg"),
    checkedBagOnly: params.get("bag") === "1",
    sort: sort === "duration" || sort === "stops" ? sort : "price",
  };
}
