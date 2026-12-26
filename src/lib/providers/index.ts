import type { FlightQuery, Offer } from "../types";
import { DemoProvider } from "./demo";
import { DuffelProvider } from "./duffel";

export interface ProviderResult {
  offers: Offer[];
  warnings: string[];
}

/** Źródło ofert lotniczych. Każda implementacja zwraca oferty już w PLN. */
export interface FlightProvider {
  readonly name: "demo" | "duffel";
  readonly isDemo: boolean;
  search(query: FlightQuery): Promise<ProviderResult>;
}

/**
 * Wybiera providera: Duffel, gdy ustawiono DUFFEL_API_KEY w .env.local,
 * w przeciwnym razie tryb demonstracyjny z oznaczonymi przykładowymi danymi.
 */
export function getProvider(): FlightProvider {
  const key = process.env.DUFFEL_API_KEY?.trim();
  if (key) return new DuffelProvider(key);
  return new DemoProvider();
}

export function isDemoMode(): boolean {
  return !process.env.DUFFEL_API_KEY?.trim();
}

export type DataMode = "demo" | "duffel-test" | "duffel-live";

/** Tryb danych: demo (bez klucza), klucz testowy Duffel (duffel_test_...) albo produkcyjny. */
export function dataMode(): DataMode {
  const key = process.env.DUFFEL_API_KEY?.trim();
  if (!key) return "demo";
  return key.startsWith("duffel_test_") ? "duffel-test" : "duffel-live";
}
