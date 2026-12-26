import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSearchParams, runCalendar, runSearch, ValidationError } from "./search";
import { DemoProvider } from "./providers/demo";
import { addDays, todayIso } from "./dates";

const today = todayIso();
const in10 = addDays(today, 10);
const in17 = addDays(today, 17);

test("walidacja: poprawne parametry w jedną stronę", () => {
  const p = parseSearchParams(new URLSearchParams({ origin: "waw", destination: "bcn", departureDate: in10 }));
  assert.equal(p.origin, "WAW");
  assert.equal(p.destination, "BCN");
  assert.equal(p.tripType, "oneWay");
  assert.equal(p.returnDate, null);
  assert.equal(p.adults, 1);
  assert.equal(p.cabin, "economy");
});

test("walidacja: „Dokądkolwiek” i powrót", () => {
  const p = parseSearchParams(
    new URLSearchParams({ origin: "KRK", destination: "ANY", departureDate: in10, returnDate: in17, tripType: "roundTrip" }),
  );
  assert.equal(p.destination, "ANY");
  assert.equal(p.returnDate, in17);
});

test("walidacja odrzuca błędne dane z komunikatem po polsku", () => {
  const cases: [Record<string, string>, RegExp][] = [
    [{ origin: "XXX", destination: "BCN", departureDate: in10 }, /wylot/],
    [{ origin: "WAW", destination: "WAW", departureDate: in10 }, /różne/],
    [{ origin: "WAW", destination: "BCN", departureDate: "2020-01-01" }, /przeszłości/],
    [{ origin: "WAW", destination: "BCN", departureDate: "nie-data" }, /poprawną datę/],
    [{ origin: "WAW", destination: "BCN", departureDate: in10, tripType: "roundTrip", returnDate: in10 }, /późniejsza/],
    [{ origin: "WAW", destination: "BCN", departureDate: "2099-01-01" }, /dni do przodu/],
  ];
  for (const [input, pattern] of cases) {
    assert.throws(() => parseSearchParams(new URLSearchParams(input)), (err: unknown) => {
      assert.ok(err instanceof ValidationError, `oczekiwano ValidationError dla ${JSON.stringify(input)}`);
      assert.match((err as Error).message, pattern);
      return true;
    });
  }
});

test("runSearch zwraca oferty posortowane po cenie", async () => {
  const params = parseSearchParams(new URLSearchParams({ origin: "WAW", destination: "LIS", departureDate: in10 }));
  const res = await runSearch(params, new DemoProvider());
  assert.equal(res.isDemo, true);
  const prices = res.offers.map((o) => o.pricePLN);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
});

test("„Dokądkolwiek” zwraca najtańszą ofertę dla każdego kierunku", async () => {
  process.env.ANYWHERE_MAX_DESTINATIONS = "5";
  try {
    const params = parseSearchParams(new URLSearchParams({ origin: "WAW", destination: "ANY", departureDate: in10 }));
    const res = await runSearch(params, new DemoProvider());
    const dests = res.offers.map((o) => o.destination);
    assert.equal(new Set(dests).size, dests.length, "jeden wynik na kierunek");
    assert.ok(dests.length <= 5);
    assert.ok(!dests.includes("WAW"));
    assert.ok(res.warnings[0].includes("najtańszą ofertę"));
  } finally {
    delete process.env.ANYWHERE_MAX_DESTINATIONS;
  }
});

test("kalendarz cen ma 7 dni i nie zawiera dat z przeszłości", async () => {
  const params = parseSearchParams(new URLSearchParams({ origin: "WAW", destination: "BCN", departureDate: in10 }));
  const cal = await runCalendar({ ...params, departureDate: addDays(today, 1) }, new DemoProvider());
  assert.equal(cal.days.length, 7);
  const past = cal.days.filter((d) => d.date < today);
  assert.ok(past.every((d) => d.pricePLN === null));
  assert.ok(cal.days.some((d) => d.pricePLN !== null));
});
