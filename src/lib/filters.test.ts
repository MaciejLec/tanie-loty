import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilters, DEFAULT_FILTERS, filtersFromSearchParams, sortOffers, type FilterState } from "./filters";
import { buildOffer, sliceFromSegments } from "./offer";
import type { FlightQuery, Offer, Segment } from "./types";

const query: FlightQuery = {
  origin: "WAW",
  destination: "BCN",
  departureDate: "2027-03-10",
  returnDate: null,
  adults: 1,
  cabin: "economy",
};

function seg(bag: boolean, minutes = 120): Segment {
  return {
    from: "WAW",
    to: "BCN",
    departAt: "2027-03-10T08:00",
    arriveAt: "2027-03-10T10:00",
    carrierName: "LOT",
    carrierCode: "LO",
    flightNumber: "LO123",
    durationMinutes: minutes,
    checkedBagIncluded: bag,
  };
}

/** Oferta z jednym kierunkiem: `stops` przesiadek, `minutes` czasu, cena `price`. */
function offer(id: string, price: number, stops: number, minutes: number, bag: boolean): Offer {
  const segments = Array.from({ length: stops + 1 }, () => seg(bag, Math.round(minutes / (stops + 1))));
  const slice = sliceFromSegments("WAW", "BCN", segments, minutes);
  return buildOffer({
    id,
    provider: "demo",
    isDemo: true,
    query,
    slices: [slice],
    priceOriginal: price,
    currencyOriginal: "PLN",
    pricePLN: price,
  });
}

const offers = [
  offer("a", 500, 0, 180, true),
  offer("b", 300, 2, 600, false),
  offer("c", 400, 1, 300, true),
  offer("d", 250, 1, 900, false),
];

test("sortuje po cenie rosnąco, nie zmieniając oryginału", () => {
  const sorted = sortOffers(offers, "price");
  assert.deepEqual(sorted.map((o) => o.id), ["d", "b", "c", "a"]);
  assert.deepEqual(offers.map((o) => o.id), ["a", "b", "c", "d"]);
});

test("sortowanie po czasie i przesiadkach", () => {
  assert.deepEqual(sortOffers(offers, "duration").map((o) => o.id), ["a", "c", "b", "d"]);
  assert.deepEqual(sortOffers(offers, "stops").map((o) => o.id), ["a", "d", "c", "b"]);
});

test("filtr ceny maksymalnej", () => {
  const f: FilterState = { ...DEFAULT_FILTERS, maxPricePLN: 400 };
  assert.deepEqual(applyFilters(offers, f).map((o) => o.id), ["b", "c", "d"]);
});

test("filtr przesiadek ogranicza maksymalną liczbę przesiadek w kierunku", () => {
  const direct = applyFilters(offers, { ...DEFAULT_FILTERS, maxStops: 0 });
  assert.deepEqual(direct.map((o) => o.id), ["a"]);
  const upToOne = applyFilters(offers, { ...DEFAULT_FILTERS, maxStops: 1 });
  assert.deepEqual(upToOne.map((o) => o.id), ["a", "c", "d"]);
});

test("filtr czasu podróży dotyczy najdłuższego kierunku", () => {
  const f = applyFilters(offers, { ...DEFAULT_FILTERS, maxLegMinutes: 300 });
  assert.deepEqual(f.map((o) => o.id), ["a", "c"]);
});

test("filtr bagażu rejestrowanego", () => {
  const f = applyFilters(offers, { ...DEFAULT_FILTERS, checkedBagOnly: true });
  assert.deepEqual(f.map((o) => o.id), ["a", "c"]);
});

test("filtry odczytywane z URL-a", () => {
  const params = new URLSearchParams("maxPrice=800&stops=1&maxLeg=480&bag=1&sort=duration");
  assert.deepEqual(filtersFromSearchParams(params), {
    maxPricePLN: 800,
    maxStops: 1,
    maxLegMinutes: 480,
    checkedBagOnly: true,
    sort: "duration",
  });
  const junk = filtersFromSearchParams(new URLSearchParams("stops=7&sort=xyz&maxPrice=-5"));
  assert.deepEqual(junk, { ...DEFAULT_FILTERS, maxStops: null, maxPricePLN: null });
});
