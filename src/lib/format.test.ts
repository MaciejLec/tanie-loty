import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDuration, formatPLN, formatStops, googleFlightsUrl, parseIsoDuration } from "./format";
import { addDays, diffDays, formatDatePL, isIsoDate, dayOffset } from "./dates";
import { distanceKm, findAirport, isKnownAirport } from "./airports";
import { convertToPLN } from "./providers/currency";

test("formatowanie kwot w PLN", () => {
  assert.equal(formatPLN(1234.4), "1\u00a0234\u00a0zł");
  assert.equal(formatPLN(99.6), "100\u00a0zł");
  assert.equal(formatPLN(1234567), "1\u00a0234\u00a0567\u00a0zł");
});

test("formatowanie czasu i przesiadek", () => {
  assert.equal(formatDuration(45), "45 min");
  assert.equal(formatDuration(120), "2 h");
  assert.equal(formatDuration(155), "2 h 35 min");
  assert.equal(formatStops(0), "bez przesiadek");
  assert.equal(formatStops(1), "1 przesiadka");
  assert.equal(formatStops(2), "2 przesiadki");
});

test("parsowanie czasu ISO 8601 z API", () => {
  assert.equal(parseIsoDuration("PT2H35M"), 155);
  assert.equal(parseIsoDuration("PT45M"), 45);
  assert.equal(parseIsoDuration("PT12H"), 720);
  assert.equal(parseIsoDuration("P1DT1H"), 25 * 60);
  assert.equal(parseIsoDuration("nonsense"), null);
});

test("link do Google Flights zawiera trasę i daty", () => {
  const url = googleFlightsUrl("WAW", "BCN", "2027-03-10", null);
  assert.match(url, /^https:\/\/www\.google\.com\/travel\/flights\?q=/);
  assert.ok(decodeURIComponent(url).includes("Flights to BCN from WAW on 2027-03-10"));
  const rt = decodeURIComponent(googleFlightsUrl("WAW", "BCN", "2027-03-10", "2027-03-17"));
  assert.ok(rt.includes("through 2027-03-17"));
});

test("daty: walidacja, dodawanie i różnica", () => {
  assert.equal(isIsoDate("2027-02-29"), false); // 2027 nie jest przestępny
  assert.equal(isIsoDate("2028-02-29"), true);
  assert.equal(addDays("2027-12-31", 1), "2028-01-01");
  assert.equal(diffDays("2027-03-01", "2027-03-10"), 9);
  assert.equal(formatDatePL("2027-01-12"), "12 sty 2027");
  assert.equal(dayOffset("2027-03-10T23:30", "2027-03-11T01:15"), 1);
});

test("lotniska: znajdowanie i odległości", () => {
  assert.ok(isKnownAirport("krk"));
  assert.equal(isKnownAirport("XXX"), false);
  assert.equal(findAirport("WAW")?.city, "Warszawa");
  const d = distanceKm("WAW", "KRK");
  assert.ok(d > 240 && d < 320, `odległość WAW–KRK ${d} km`);
});

test("przeliczanie walut na PLN", () => {
  const prev = process.env.EUR_PLN_RATE;
  process.env.EUR_PLN_RATE = "4.5";
  assert.equal(convertToPLN(100, "EUR"), 450);
  assert.equal(convertToPLN(100, "PLN"), 100);
  assert.equal(convertToPLN(100, "USD"), null);
  if (prev === undefined) delete process.env.EUR_PLN_RATE;
  else process.env.EUR_PLN_RATE = prev;
});
