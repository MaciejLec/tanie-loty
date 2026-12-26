import { isKnownAirport } from "./airports";
import { isIsoDate, todayIso } from "./dates";
import { getProvider, type FlightProvider } from "./providers";
import { getAlert, listAlerts, recordAlertCheck, type NewAlert } from "./repo";
import type { PriceAlert } from "./types";

export class AlertValidationError extends Error {}

/** Sprawdza dane alertu z formularza. Alert dotyczy jednego kierunku i konkretnych dat. */
export function validateAlertInput(body: unknown): NewAlert {
  if (!body || typeof body !== "object") throw new AlertValidationError("Nieprawidłowe dane alertu.");
  const b = body as Record<string, unknown>;
  const origin = String(b.origin ?? "").trim().toUpperCase();
  const destination = String(b.destination ?? "").trim().toUpperCase();
  const tripType = b.tripType === "roundTrip" ? "roundTrip" : "oneWay";
  const departureDate = String(b.departureDate ?? "");
  const returnDate = b.returnDate ? String(b.returnDate) : null;
  const maxPricePLN = Number(b.maxPricePLN);

  if (!isKnownAirport(origin)) throw new AlertValidationError("Wybierz lotnisko wylotu.");
  if (!isKnownAirport(destination) || destination === "ANY") {
    throw new AlertValidationError("Alert wymaga konkretnego kierunku (nie „Dokądkolwiek”).");
  }
  if (origin === destination) throw new AlertValidationError("Lotnisko wylotu i celu muszą być różne.");
  if (!isIsoDate(departureDate) || departureDate < todayIso()) {
    throw new AlertValidationError("Podaj przyszłą datę wylotu.");
  }
  if (tripType === "roundTrip") {
    if (!returnDate || !isIsoDate(returnDate) || returnDate <= departureDate) {
      throw new AlertValidationError("Data powrotu musi być późniejsza niż data wylotu.");
    }
  }
  if (!Number.isFinite(maxPricePLN) || maxPricePLN <= 0 || maxPricePLN > 100000) {
    throw new AlertValidationError("Podaj limit ceny w PLN (od 1 do 100 000).");
  }
  return {
    origin,
    destination,
    tripType,
    departureDate,
    returnDate: tripType === "roundTrip" ? returnDate : null,
    maxPricePLN: Math.round(maxPricePLN),
  };
}

export interface AlertCheckResult {
  alert: PriceAlert;
  pricePLN: number | null;
  triggered: boolean;
  warning: string | null;
}

/** Sprawdza jeden alert: najtańsza oferta dla trasy i dat, porównana z limitem. Zapisuje wynik w bazie. */
export async function checkAlert(alert: PriceAlert, provider: FlightProvider = getProvider()): Promise<AlertCheckResult> {
  let pricePLN: number | null = null;
  let warning: string | null = null;
  try {
    const result = await provider.search({
      origin: alert.origin,
      destination: alert.destination,
      departureDate: alert.departureDate,
      returnDate: alert.tripType === "roundTrip" ? alert.returnDate : null,
      adults: 1,
      cabin: "economy",
    });
    warning = result.warnings.length ? result.warnings.join(" ") : null;
    const cheapest = result.offers.reduce<number | null>(
      (min, o) => (min === null || o.pricePLN < min ? o.pricePLN : min),
      null,
    );
    pricePLN = cheapest;
  } catch (error) {
    warning = error instanceof Error ? error.message : "Nie udało się sprawdzić ceny.";
  }
  const triggered = pricePLN !== null && pricePLN <= alert.maxPricePLN;
  if (pricePLN !== null || warning === null) {
    recordAlertCheck(alert.id, pricePLN, triggered);
  }
  const updated = getAlert(alert.id) ?? alert;
  return { alert: updated, pricePLN, triggered, warning };
}

/** Sprawdza wszystkie aktywne alerty po kolei (żeby nie przeciążać API). */
export async function checkAllActiveAlerts(provider: FlightProvider = getProvider()): Promise<AlertCheckResult[]> {
  const active = listAlerts().filter((a) => a.active && a.departureDate >= todayIso());
  const results: AlertCheckResult[] = [];
  for (const alert of active) {
    results.push(await checkAlert(alert, provider));
  }
  return results;
}
