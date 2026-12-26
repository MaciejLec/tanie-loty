import type { CabinClass, TripType } from "./types";

/** Wartości formularza wyszukiwania (używane w przeglądarce i w URL-ach). */
export interface SearchFormValues {
  tripType: TripType;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  adults: number;
  cabin: CabinClass;
}

export const CABIN_LABELS: Record<CabinClass, string> = {
  economy: "Ekonomiczna",
  premium_economy: "Premium economy",
  business: "Biznes",
  first: "Pierwsza klasa",
};

/** Buduje parametry URL dla strony wyników. Pola puste są pomijane. */
export function toSearchQuery(values: SearchFormValues): URLSearchParams {
  const params = new URLSearchParams();
  params.set("tripType", values.tripType);
  params.set("origin", values.origin);
  params.set("destination", values.destination);
  params.set("departureDate", values.departureDate);
  if (values.tripType === "roundTrip" && values.returnDate) {
    params.set("returnDate", values.returnDate);
  }
  params.set("adults", String(values.adults));
  params.set("cabin", values.cabin);
  return params;
}

/** Odczytuje wartości formularza z parametrów URL (brakujące pola zostają puste). */
export function fromSearchParams(params: Record<string, string | undefined> | URLSearchParams): Partial<SearchFormValues> {
  const get = (key: string): string | undefined =>
    params instanceof URLSearchParams ? params.get(key) ?? undefined : params[key];
  const adults = Number(get("adults"));
  const cabin = get("cabin") as CabinClass | undefined;
  return {
    tripType: get("tripType") === "roundTrip" || get("tripType") === "oneWay" ? (get("tripType") as TripType) : undefined,
    origin: get("origin")?.toUpperCase(),
    destination: get("destination")?.toUpperCase(),
    departureDate: get("departureDate"),
    returnDate: get("returnDate"),
    adults: Number.isInteger(adults) && adults >= 1 && adults <= 6 ? adults : undefined,
    cabin: cabin && cabin in CABIN_LABELS ? cabin : undefined,
  };
}
