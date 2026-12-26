import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { SkyProvider, pickAirport } from "./sky";
import type { FlightQuery } from "../types";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.RAPIDAPI_KEY;
  delete process.env.DUFFEL_API_KEY;
  delete process.env.FLIGHT_PROVIDER;
});

const airportResponse = {
  status: true,
  data: [
    {
      navigation: {
        entityType: "CITY",
        relevantFlightParams: { skyId: "WARS", entityId: "27547454" },
      },
    },
    {
      navigation: {
        entityType: "AIRPORT",
        relevantFlightParams: { skyId: "WAW", entityId: "95673438" },
      },
    },
  ],
};

const barcelonaResponse = {
  status: true,
  data: [
    {
      navigation: {
        entityType: "AIRPORT",
        relevantFlightParams: { skyId: "BCN", entityId: "95565085" },
      },
    },
  ],
};

const searchResponse = {
  status: true,
  data: {
    context: { status: "complete" },
    itineraries: [
      {
        id: "it-1",
        price: { raw: 169 },
        legs: [
          {
            origin: { displayCode: "WAW", flightPlaceId: "WAW" },
            destination: { displayCode: "BCN", flightPlaceId: "BCN" },
            durationInMinutes: 190,
            departure: "2027-01-10T06:20:00",
            arrival: "2027-01-10T09:30:00",
            segments: [
              {
                origin: { displayCode: "WAW", flightPlaceId: "WAW" },
                destination: { displayCode: "BCN", flightPlaceId: "BCN" },
                departure: "2027-01-10T06:20:00",
                arrival: "2027-01-10T09:30:00",
                durationInMinutes: 190,
                flightNumber: "1234",
                marketingCarrier: { name: "Wizz Air", alternateId: "W6" },
              },
            ],
          },
        ],
      },
      {
        id: "it-2",
        price: { raw: 1000 },
        legs: [],
      },
    ],
  },
};

const oneWay: FlightQuery = {
  origin: "WAW",
  destination: "BCN",
  departureDate: "2027-01-10",
  returnDate: null,
  adults: 1,
  cabin: "economy",
};

/** Podmienia fetch: zwraca kolejne odpowiedzi i zapisuje wywołane adresy oraz nagłówki. */
function mockFetch(responses: { status?: number; body: unknown }[]) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, headers: init?.headers as Record<string, string> });
    // Ostatnia odpowiedź zostaje w kolejce, bo dwa wyszukiwania lotnisk idą równolegle.
    const next = responses.length > 1 ? responses.shift() : responses[0];
    if (!next) throw new Error("brak zaplanowanej odpowiedzi");
    return new Response(JSON.stringify(next.body), { status: next.status ?? 200 });
  }) as typeof fetch;
  return calls;
}

test("pickAirport wybiera lotnisko o dokładnym kodzie IATA, nie miasto", () => {
  assert.deepEqual(pickAirport(airportResponse.data, "WAW"), { skyId: "WAW", entityId: "95673438" });
  assert.equal(pickAirport(airportResponse.data, "KRK"), null);
});

test("search w jedną stronę: wysyła poprawne parametry i mapuje ofertę", async () => {
  const calls = mockFetch([{ body: airportResponse }, { body: barcelonaResponse }, { body: searchResponse }]);
  const result = await new SkyProvider("test-key").search(oneWay);

  const flightCall = calls[2];
  assert.equal(flightCall.url.pathname, "/api/v2/flights/searchFlights");
  assert.equal(flightCall.url.searchParams.get("originEntityId"), "95673438");
  assert.equal(flightCall.url.searchParams.get("destinationEntityId"), "95565085");
  assert.equal(flightCall.url.searchParams.get("date"), "2027-01-10");
  assert.equal(flightCall.url.searchParams.get("currency"), "PLN");
  assert.equal(flightCall.url.searchParams.get("returnDate"), null);
  assert.equal(flightCall.headers["x-rapidapi-key"], "test-key");
  assert.equal(flightCall.headers["x-rapidapi-host"], "sky-scrapper.p.rapidapi.com");

  // Oferta bez odcinków jest pomijana.
  assert.equal(result.offers.length, 1);
  const offer = result.offers[0];
  assert.equal(offer.provider, "sky");
  assert.equal(offer.isDemo, false);
  assert.equal(offer.pricePLN, 169);
  assert.equal(offer.currencyOriginal, "PLN");
  assert.equal(offer.tripType, "oneWay");
  assert.equal(offer.slices.length, 1);
  assert.equal(offer.slices[0].stops, 0);
  assert.equal(offer.slices[0].durationMinutes, 190);
  assert.equal(offer.slices[0].segments[0].flightNumber, "W61234");
  assert.deepEqual(offer.carriers, ["Wizz Air"]);
  assert.ok(result.warnings.some((w) => w.includes("bagaż")));
});

test("search w obie strony wysyła returnDate i zwraca dwa kierunki", async () => {
  const roundTripResponse = {
    status: true,
    data: {
      context: { status: "incomplete" },
      itineraries: [
        {
          id: "rt-1",
          price: { raw: 301.94 },
          legs: [
            searchResponse.data.itineraries[0].legs[0],
            {
              origin: { displayCode: "BCN", flightPlaceId: "BCN" },
              destination: { displayCode: "WAW", flightPlaceId: "WAW" },
              durationInMinutes: 200,
              departure: "2027-01-17T10:15:00",
              arrival: "2027-01-17T14:35:00",
              segments: [
                {
                  origin: { displayCode: "BCN", flightPlaceId: "BCN" },
                  destination: { displayCode: "WAW", flightPlaceId: "WAW" },
                  departure: "2027-01-17T10:15:00",
                  arrival: "2027-01-17T14:35:00",
                  durationInMinutes: 200,
                  flightNumber: "77",
                  marketingCarrier: { name: "Wizz Air", alternateId: "W6" },
                },
              ],
            },
          ],
        },
      ],
    },
  };
  const calls = mockFetch([{ body: airportResponse }, { body: barcelonaResponse }, { body: roundTripResponse }]);
  const result = await new SkyProvider("k").search({ ...oneWay, returnDate: "2027-01-17" });

  assert.equal(calls[2].url.searchParams.get("returnDate"), "2027-01-17");
  const offer = result.offers[0];
  assert.equal(offer.tripType, "roundTrip");
  assert.equal(offer.slices.length, 2);
  assert.equal(offer.slices[1].from, "BCN");
  assert.ok(result.warnings.some((w) => w.includes("niepełne")));
});

test("błąd API z status:false zgłasza czytelny komunikat", async () => {
  mockFetch([{ body: airportResponse }, { body: barcelonaResponse }, { body: { status: false, message: [{ date: "Invalid value" }] } }]);
  await assert.rejects(new SkyProvider("k").search(oneWay), /zwróciło błąd/);
});

test("odrzucony klucz (401) daje komunikat o kluczu", async () => {
  mockFetch([{ status: 401, body: { message: "Invalid API key" } }]);
  await assert.rejects(new SkyProvider("zly").search(oneWay), /odrzucił klucz/);
});

test("wybór providera: Sky, gdy jest RAPIDAPI_KEY; Duffel tylko z FLIGHT_PROVIDER=duffel", async () => {
  const { selectedProvider, dataMode } = await import("./index");
  assert.equal(selectedProvider(), "demo");

  process.env.DUFFEL_API_KEY = "duffel_test_1";
  assert.equal(selectedProvider(), "duffel");
  assert.equal(dataMode(), "duffel-test");

  process.env.RAPIDAPI_KEY = "rk";
  assert.equal(selectedProvider(), "sky");
  assert.equal(dataMode(), "sky");

  process.env.FLIGHT_PROVIDER = "duffel";
  assert.equal(selectedProvider(), "duffel");
});
