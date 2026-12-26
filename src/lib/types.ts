export type TripType = "oneWay" | "roundTrip";

export type CabinClass = "economy" | "premium_economy" | "business" | "first";

/** Specjalny kod kierunku oznaczający „dokądkolwiek”. */
export const ANYWHERE = "ANY";

/** Zapytanie o jeden konkretny kierunek (bez „dokądkolwiek”). */
export interface FlightQuery {
  origin: string;
  destination: string;
  departureDate: string; // YYYY-MM-DD
  returnDate: string | null; // YYYY-MM-DD, tylko dla roundTrip
  adults: number;
  cabin: CabinClass;
}

/** Parametry wyszukiwania z formularza (kierunek może być „ANY”). */
export interface SearchParams {
  origin: string;
  destination: string; // IATA albo ANYWHERE
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  adults: number;
  cabin: CabinClass;
}

export interface Segment {
  from: string;
  to: string;
  departAt: string; // "YYYY-MM-DDTHH:MM" czas lokalny wylotu
  arriveAt: string; // "YYYY-MM-DDTHH:MM" czas lokalny przylotu
  carrierName: string;
  carrierCode: string;
  flightNumber: string;
  durationMinutes: number;
  checkedBagIncluded: boolean;
}

export interface Slice {
  from: string;
  to: string;
  departAt: string;
  arriveAt: string;
  durationMinutes: number;
  stops: number;
  segments: Segment[];
}

export interface Offer {
  id: string;
  provider: "demo" | "duffel" | "sky";
  isDemo: boolean;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  cabin: CabinClass;
  priceOriginal: number;
  currencyOriginal: string;
  pricePLN: number;
  slices: Slice[];
  /** Maksymalna liczba przesiadek w jednym kierunku. */
  maxStops: number;
  /** Najdłuższy kierunek w minutach (dla filtra „maks. czas podróży”). */
  longestSliceMinutes: number;
  /** Czy bagaż rejestrowany jest w cenie na wszystkich odcinkach. */
  checkedBagIncluded: boolean;
  carriers: string[];
  bookingUrl: string;
}

export interface SearchResponse {
  params: SearchParams;
  offers: Offer[];
  isDemo: boolean;
  provider: "demo" | "duffel" | "sky";
  warnings: string[];
  searchedAt: string;
}

export interface CalendarDay {
  date: string;
  pricePLN: number | null;
}

export interface CalendarResponse {
  origin: string;
  destination: string;
  tripType: TripType;
  days: CalendarDay[];
  isDemo: boolean;
}

export interface Favorite {
  id: number;
  origin: string;
  destination: string;
  tripType: TripType;
  createdAt: string;
}

export interface PriceAlert {
  id: number;
  origin: string;
  destination: string;
  tripType: TripType;
  departureDate: string;
  returnDate: string | null;
  maxPricePLN: number;
  active: boolean;
  lastPricePLN: number | null;
  lastCheckedAt: string | null;
  triggeredAt: string | null;
  createdAt: string;
}
