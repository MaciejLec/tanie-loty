import { test } from "node:test";
import assert from "node:assert/strict";
import { DemoProvider } from "./demo";
import type { FlightQuery } from "../types";

const base: FlightQuery = {
  origin: "WAW",
  destination: "BCN",
  departureDate: "2027-03-10",
  returnDate: null,
  adults: 1,
  cabin: "economy",
};

test("tryb demo zwraca oznaczone, posortowane oferty", async () => {
  const { offers, warnings } = await new DemoProvider().search(base);
  assert.ok(offers.length >= 4, "powinno być co najmniej 4 ofert");
  assert.deepEqual(warnings, []);
  for (const o of offers) {
    assert.equal(o.isDemo, true);
    assert.equal(o.provider, "demo");
    assert.ok(o.pricePLN > 0);
    assert.equal(o.tripType, "oneWay");
    assert.equal(o.slices.length, 1);
    assert.equal(o.slices[0].from, "WAW");
    assert.equal(o.slices[0].to, "BCN");
  }
  const prices = offers.map((o) => o.pricePLN);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
});

test("wynik jest deterministyczny dla tego samego zapytania", async () => {
  const a = await new DemoProvider().search(base);
  const b = await new DemoProvider().search(base);
  assert.deepEqual(a.offers, b.offers);
});

test("przesiadki w ofercie zgadzają się z liczbą odcinków", async () => {
  const { offers } = await new DemoProvider().search({ ...base, destination: "NCE" });
  for (const o of offers) {
    for (const s of o.slices) {
      assert.equal(s.stops, s.segments.length - 1);
      assert.equal(s.segments[0].from, s.from);
      assert.equal(s.segments[s.segments.length - 1].to, s.to);
    }
    assert.equal(o.maxStops, Math.max(...o.slices.map((s) => s.stops)));
  }
});

test("czas trwania kierunku to suma odcinków i przesiadek", async () => {
  const { offers } = await new DemoProvider().search({ ...base, destination: "IST" });
  for (const o of offers) {
    for (const s of o.slices) {
      const flights = s.segments.reduce((sum, seg) => sum + seg.durationMinutes, 0);
      assert.ok(s.durationMinutes >= flights, "czas kierunku nie może być krótszy niż loty");
    }
  }
});

test("oferta w obie strony ma dwa kierunki i cena rośnie z liczbą pasażerów", async () => {
  const provider = new DemoProvider();
  const one = await provider.search({ ...base, returnDate: "2027-03-17" });
  assert.ok(one.offers.every((o) => o.slices.length === 2 && o.tripType === "roundTrip"));
  assert.equal(one.offers[0].returnDate, "2027-03-17");
  assert.equal(one.offers[0].slices[1].from, "BCN");
  assert.equal(one.offers[0].slices[1].to, "WAW");

  const two = await provider.search({ ...base, adults: 2 });
  const single = await provider.search(base);
  assert.equal(two.offers.length, single.offers.length);
  assert.ok(two.offers[0].pricePLN > single.offers[0].pricePLN);
});

test("tryb danych zależy od rodzaju klucza Duffel", async () => {
  const { dataMode } = await import("./index");
  const prev = process.env.DUFFEL_API_KEY;
  try {
    delete process.env.DUFFEL_API_KEY;
    assert.equal(dataMode(), "demo");
    process.env.DUFFEL_API_KEY = "duffel_test_123";
    assert.equal(dataMode(), "duffel-test");
    process.env.DUFFEL_API_KEY = "duffel_live_123";
    assert.equal(dataMode(), "duffel-live");
  } finally {
    if (prev === undefined) delete process.env.DUFFEL_API_KEY;
    else process.env.DUFFEL_API_KEY = prev;
  }
});
