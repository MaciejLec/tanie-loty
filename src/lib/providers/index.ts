import type { FlightQuery, Offer } from "../types";
import { DemoProvider } from "./demo";
import { DuffelProvider } from "./duffel";
import { SkyProvider } from "./sky";

export interface ProviderResult {
  offers: Offer[];
  warnings: string[];
}

export type ProviderName = "demo" | "duffel" | "sky";

/** Źródło ofert lotniczych. Każda implementacja zwraca oferty już w PLN. */
export interface FlightProvider {
  readonly name: ProviderName;
  readonly isDemo: boolean;
  search(query: FlightQuery): Promise<ProviderResult>;
}

/**
 * Wybór źródła: FLIGHT_PROVIDER (sky | duffel | demo), a gdy brak – Sky Scrapper, jeśli jest RAPIDAPI_KEY,
 * potem Duffel, jeśli jest DUFFEL_API_KEY, w przeciwnym razie tryb demonstracyjny.
 */
export function selectedProvider(): ProviderName {
  const forced = process.env.FLIGHT_PROVIDER?.trim().toLowerCase();
  if (forced === "sky" && process.env.RAPIDAPI_KEY?.trim()) return "sky";
  if (forced === "duffel" && process.env.DUFFEL_API_KEY?.trim()) return "duffel";
  if (forced === "demo") return "demo";
  if (process.env.RAPIDAPI_KEY?.trim()) return "sky";
  if (process.env.DUFFEL_API_KEY?.trim()) return "duffel";
  return "demo";
}

export function getProvider(): FlightProvider {
  switch (selectedProvider()) {
    case "sky":
      return new SkyProvider(process.env.RAPIDAPI_KEY!.trim());
    case "duffel":
      return new DuffelProvider(process.env.DUFFEL_API_KEY!.trim());
    default:
      return new DemoProvider();
  }
}

export function isDemoMode(): boolean {
  return selectedProvider() === "demo";
}

export type DataMode = "demo" | "duffel-test" | "duffel-live" | "sky";

/** Tryb danych wyświetlany w banerze: demo, Sky Scrapper, albo Duffel (test lub live). */
export function dataMode(): DataMode {
  const provider = selectedProvider();
  if (provider === "sky") return "sky";
  if (provider === "duffel") {
    return process.env.DUFFEL_API_KEY!.trim().startsWith("duffel_test_") ? "duffel-test" : "duffel-live";
  }
  return "demo";
}
