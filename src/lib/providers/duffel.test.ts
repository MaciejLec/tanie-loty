import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { DuffelProvider } from "./duffel";
import type { FlightQuery } from "../types";

const query: FlightQuery = {
  origin: "KRK",
  destination: "LIS",
  departureDate: "2027-04-01",
  returnDate: "2027-04-08",
  adults: 2,
  cabin: "economy",
};

const duffelOffer = {
  id: "off_123",
  total_amount: "320.50",
  total_currency: "EUR",
  slices: [
    {
      origin: { iata_code: "KRK" },
      destination: { iata_code: "LIS" },
      duration: "PT4H10M",
      segments: [
        {
          origin: { iata_code: "KRK" },
          destination: { iata_code: "FRA" },
          departing_at: "2027-04-01T06:00:00",
          arriving_at: "2027-04-01T07:50:00",
          duration: "PT1H50M",
          marketing_carrier: { name: "Lufthansa", iata_code: "LH" },
          marketing_carrier_flight_number: "1234",
          passengers: [{ baggages: [{ type: "checked", quantity: 1 }] }],
        },
        {
          origin: { iata_code: "FRA" },
          destination: { iata_code: "LIS" },
          departing_at: "2027-04-01T09:30:00",
          arriving_at: "2027-04-01T11:00:00",
          duration: "PT2H30M",
          marketing_carrier: { name: "Lufthansa", iata_code: "LH" },
          marketing_carrier_flight_number: "567",
          passengers: [{ baggages: [{ type: "checked", quantity: 1 }] }],
        },
      ],
    },
    {
      origin: { iata_code: "LIS" },
      destination: { iata_code: "KRK" },
      duration: "PT3H",
      segments: [
        {
          origin: { iata_code: "LIS" },
          destination: { iata_code: "KRK" },
          departing_at: "2027-04-08T10:00:00",
          arriving_at: "2027-04-08T15:00:00",
          duration: "PT3H",
          marketing_carrier: { name: "Ryanair", iata_code: "FR" },
          marketing_carrier_flight_number: "99",
          passengers: [{ baggages: [{ type: "carry_on", quantity: 1 }] }],
        },
      ],
    },
  ],
};

test("DuffelProvider wysyła poprawne zapytanie i mapuje odpowiedź", async () => {
  let sentBody: unknown = null;
  let sentHeaders: Record<string, string> = {};
  let sentUrl = "";
  const fetchMock = mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    sentUrl = String(url);
    sentBody = JSON.parse(String(init.body));
    sentHeaders = init.headers as Record<string, string>;
    return new Response(JSON.stringify({ data: { id: "orq", offers: [duffelOffer] } }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  });

  try {
    const prev = process.env.EUR_PLN_RATE;
    process.env.EUR_PLN_RATE = "4.25";
    const { offers, warnings } = await new DuffelProvider("duffel_test_abc").search(query);
    if (prev === undefined) delete process.env.EUR_PLN_RATE;
    else process.env.EUR_PLN_RATE = prev;

    assert.equal(sentUrl, "https://api.duffel.com/air/offer_requests?return_offers=true");
    assert.equal(sentHeaders.Authorization, "Bearer duffel_test_abc");
    assert.equal(sentHeaders["Duffel-Version"], "v2");
    assert.deepEqual(sentBody, {
      data: {
        slices: [
          { origin: "KRK", destination: "LIS", departure_date: "2027-04-01" },
          { origin: "LIS", destination: "KRK", departure_date: "2027-04-08" },
        ],
        passengers: [{ type: "adult" }, { type: "adult" }],
        cabin_class: "economy",
      },
    });

    // Klucz testowy: użytkownik dostaje ostrzeżenie, że oferty są testowe.
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /Duffel Airways/);
    assert.equal(offers.length, 1);
    const o = offers[0];
    assert.equal(o.id, "duffel-off_123");
    assert.equal(o.isDemo, false);
    assert.equal(o.currencyOriginal, "EUR");
    assert.equal(o.priceOriginal, 320.5);
    assert.equal(o.pricePLN, Math.round(320.5 * 4.25));
    assert.equal(o.tripType, "roundTrip");
    assert.equal(o.slices[0].stops, 1);
    assert.equal(o.slices[0].durationMinutes, 250);
    assert.equal(o.slices[0].segments[0].flightNumber, "LH1234");
    assert.equal(o.slices[0].departAt, "2027-04-01T06:00");
    assert.equal(o.maxStops, 1);
    assert.equal(o.longestSliceMinutes, 250);
    // Powrót ma bagaż podręczny, więc rejestrowany nie jest w cenie.
    assert.equal(o.checkedBagIncluded, false);
    assert.deepEqual(o.carriers, ["Lufthansa", "Ryanair"]);
  } finally {
    fetchMock.mock.restore();
  }
});

test("DuffelProvider zgłasza błąd API czytelnym komunikatem", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify({ errors: [{ message: "Invalid API key" }] }), { status: 401 }),
  );
  try {
    await assert.rejects(new DuffelProvider("zly").search(query), /Invalid API key/);
  } finally {
    fetchMock.mock.restore();
  }
});

test("oferty w nieobsługiwanej walucie są pomijane z ostrzeżeniem", async () => {
  const usd = { ...duffelOffer, id: "off_usd", total_currency: "USD" };
  const fetchMock = mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify({ data: { offers: [usd] } }), { status: 201 }),
  );
  try {
    const { offers, warnings } = await new DuffelProvider("k").search(query);
    assert.equal(offers.length, 0);
    assert.ok(warnings.some((w) => w.includes("Pominięto 1")));
  } finally {
    fetchMock.mock.restore();
  }
});
