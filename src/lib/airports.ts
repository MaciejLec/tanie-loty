export interface Airport {
  code: string; // IATA
  city: string; // nazwa po polsku
  name: string;
  country: string;
  lat: number;
  lon: number;
}

/**
 * Lista lotnisk (przybliżone współrzędne służą tylko do szacowania czasu lotu w trybie demo).
 */
export const AIRPORTS: Airport[] = [
  // Polska
  { code: "WAW", city: "Warszawa", name: "Warszawa Chopina", country: "Polska", lat: 52.17, lon: 20.97 },
  { code: "KRK", city: "Kraków", name: "Kraków John Paul II", country: "Polska", lat: 50.08, lon: 19.78 },
  { code: "GDN", city: "Gdańsk", name: "Gdańsk Lech Wałęsa", country: "Polska", lat: 54.38, lon: 18.47 },
  { code: "WRO", city: "Wrocław", name: "Wrocław Strachowice", country: "Polska", lat: 51.10, lon: 16.89 },
  { code: "POZ", city: "Poznań", name: "Poznań Ławica", country: "Polska", lat: 52.42, lon: 16.83 },
  { code: "KTW", city: "Katowice", name: "Katowice Pyrzowice", country: "Polska", lat: 50.47, lon: 19.08 },
  { code: "RZE", city: "Rzeszów", name: "Rzeszów-Jasionka", country: "Polska", lat: 50.11, lon: 22.02 },
  { code: "LUZ", city: "Lublin", name: "Lublin Świdnik", country: "Polska", lat: 51.24, lon: 22.71 },
  { code: "SZZ", city: "Szczecin", name: "Szczecin-Goleniów", country: "Polska", lat: 53.58, lon: 14.90 },
  { code: "BZG", city: "Bydgoszcz", name: "Bydgoszcz Szwederowo", country: "Polska", lat: 53.10, lon: 17.98 },
  // Europa
  { code: "BCN", city: "Barcelona", name: "Barcelona El Prat", country: "Hiszpania", lat: 41.30, lon: 2.08 },
  { code: "MAD", city: "Madryt", name: "Madryt Barajas", country: "Hiszpania", lat: 40.47, lon: -3.56 },
  { code: "AGP", city: "Malaga", name: "Malaga-Costa del Sol", country: "Hiszpania", lat: 36.67, lon: -4.50 },
  { code: "PMI", city: "Palma de Mallorca", name: "Palma de Mallorca", country: "Hiszpania", lat: 39.55, lon: 2.74 },
  { code: "LPA", city: "Gran Canaria", name: "Gran Canaria", country: "Hiszpania", lat: 27.93, lon: -15.39 },
  { code: "LIS", city: "Lizbona", name: "Lizbona Portela", country: "Portugalia", lat: 38.77, lon: -9.13 },
  { code: "LHR", city: "Londyn", name: "Londyn Heathrow", country: "Wielka Brytania", lat: 51.47, lon: -0.45 },
  { code: "STN", city: "Londyn", name: "Londyn Stansted", country: "Wielka Brytania", lat: 51.89, lon: 0.24 },
  { code: "LTN", city: "Londyn", name: "Londyn Luton", country: "Wielka Brytania", lat: 51.87, lon: -0.37 },
  { code: "MAN", city: "Manchester", name: "Manchester", country: "Wielka Brytania", lat: 53.35, lon: -2.27 },
  { code: "DUB", city: "Dublin", name: "Dublin", country: "Irlandia", lat: 53.42, lon: -6.27 },
  { code: "BER", city: "Berlin", name: "Berlin Brandenburg", country: "Niemcy", lat: 52.36, lon: 13.50 },
  { code: "FRA", city: "Frankfurt", name: "Frankfurt nad Menem", country: "Niemcy", lat: 50.03, lon: 8.57 },
  { code: "MUC", city: "Monachium", name: "Monachium", country: "Niemcy", lat: 48.35, lon: 11.79 },
  { code: "AMS", city: "Amsterdam", name: "Amsterdam Schiphol", country: "Holandia", lat: 52.31, lon: 4.76 },
  { code: "BRU", city: "Bruksela", name: "Bruksela", country: "Belgia", lat: 50.90, lon: 4.48 },
  { code: "CDG", city: "Paryż", name: "Paryż Charles de Gaulle", country: "Francja", lat: 49.01, lon: 2.55 },
  { code: "NCE", city: "Nicea", name: "Nicea Côte d'Azur", country: "Francja", lat: 43.66, lon: 7.22 },
  { code: "FCO", city: "Rzym", name: "Rzym Fiumicino", country: "Włochy", lat: 41.80, lon: 12.25 },
  { code: "MXP", city: "Mediolan", name: "Mediolan Malpensa", country: "Włochy", lat: 45.63, lon: 8.72 },
  { code: "BGY", city: "Mediolan", name: "Mediolan Bergamo", country: "Włochy", lat: 45.67, lon: 9.70 },
  { code: "ZRH", city: "Zurych", name: "Zurych", country: "Szwajcaria", lat: 47.46, lon: 8.55 },
  { code: "VIE", city: "Wiedeń", name: "Wiedeń", country: "Austria", lat: 48.11, lon: 16.57 },
  { code: "PRG", city: "Praga", name: "Praga Václav Havel", country: "Czechy", lat: 50.10, lon: 14.26 },
  { code: "BUD", city: "Budapeszt", name: "Budapeszt Ferenc Liszt", country: "Węgry", lat: 47.44, lon: 19.26 },
  { code: "CPH", city: "Kopenhaga", name: "Kopenhaga Kastrup", country: "Dania", lat: 55.62, lon: 12.66 },
  { code: "ARN", city: "Sztokholm", name: "Sztokholm Arlanda", country: "Szwecja", lat: 59.65, lon: 17.92 },
  { code: "OSL", city: "Oslo", name: "Oslo Gardermoen", country: "Norwegia", lat: 60.19, lon: 11.10 },
  { code: "HEL", city: "Helsinki", name: "Helsinki-Vantaa", country: "Finlandia", lat: 60.32, lon: 24.96 },
  { code: "KEF", city: "Reykjavík", name: "Reykjavík Keflavík", country: "Islandia", lat: 63.99, lon: -22.61 },
  { code: "ATH", city: "Ateny", name: "Ateny", country: "Grecja", lat: 37.94, lon: 23.94 },
  { code: "DBV", city: "Dubrownik", name: "Dubrownik", country: "Chorwacja", lat: 42.56, lon: 18.27 },
  { code: "IST", city: "Stambuł", name: "Stambuł", country: "Turcja", lat: 41.26, lon: 28.74 },
  { code: "LCA", city: "Larnaka", name: "Larnaka", country: "Cypr", lat: 34.88, lon: 33.63 },
  { code: "MLA", city: "Malta", name: "Malta", country: "Malta", lat: 35.86, lon: 14.48 },
  { code: "SOF", city: "Sofia", name: "Sofia", country: "Bułgaria", lat: 42.70, lon: 23.41 },
  { code: "OTP", city: "Bukareszt", name: "Bukareszt Henri Coandă", country: "Rumunia", lat: 44.57, lon: 26.10 },
  { code: "VNO", city: "Wilno", name: "Wilno", country: "Litwa", lat: 54.63, lon: 25.29 },
  { code: "RIX", city: "Ryga", name: "Ryga", country: "Łotwa", lat: 56.92, lon: 23.97 },
  { code: "TLL", city: "Tallin", name: "Tallin", country: "Estonia", lat: 59.41, lon: 24.83 },
  // Dalej
  { code: "DXB", city: "Dubaj", name: "Dubaj International", country: "Zjednoczone Emiraty Arabskie", lat: 25.25, lon: 55.36 },
  { code: "HRG", city: "Hurghada", name: "Hurghada", country: "Egipt", lat: 27.18, lon: 33.80 },
  { code: "JFK", city: "Nowy Jork", name: "Nowy Jork JFK", country: "USA", lat: 40.64, lon: -73.78 },
];

/** Kierunki sprawdzane w trybie „Dokądkolwiek” (w kolejności priorytetu). */
export const ANYWHERE_CANDIDATES = [
  "BCN", "LIS", "ATH", "FCO", "MAD", "LHR", "CDG", "AMS",
  "BER", "DUB", "CPH", "IST", "PMI", "AGP", "NCE", "LCA",
  "MLA", "DBV", "SOF", "OTP", "BUD", "PRG", "VIE", "KEF",
];

/** Kierunki pokazywane na liście okazji na stronie głównej. */
export const DEAL_DESTINATIONS = ["BCN", "LIS", "ATH", "FCO", "STN", "BER", "DUB", "IST", "PMI", "PRG"];

export const DEFAULT_ORIGIN = "WAW";

const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]));

/**
 * Standardowe przesunięcie UTC (czas zimowy) według kraju. Używane tylko w trybie demo,
 * do wiarygodnego wyglądu godzin przylotu. Latem wartości mogą różnić się o 1 h.
 */
const UTC_OFFSET_BY_COUNTRY: Record<string, number> = {
  "Polska": 1, "Hiszpania": 1, "Niemcy": 1, "Holandia": 1, "Belgia": 1, "Francja": 1,
  "Włochy": 1, "Szwajcaria": 1, "Austria": 1, "Czechy": 1, "Węgry": 1, "Dania": 1,
  "Szwecja": 1, "Norwegia": 1, "Chorwacja": 1, "Malta": 1,
  "Portugalia": 0, "Wielka Brytania": 0, "Irlandia": 0, "Islandia": 0,
  "Finlandia": 2, "Grecja": 2, "Cypr": 2, "Bułgaria": 2, "Rumunia": 2,
  "Litwa": 2, "Łotwa": 2, "Estonia": 2, "Egipt": 2,
  "Turcja": 3, "Zjednoczone Emiraty Arabskie": 4, "USA": -5,
};

/** Przesunięcie UTC (godziny, czas zimowy) dla lotniska. */
export function utcOffsetHours(code: string): number {
  const airport = BY_CODE.get(code.toUpperCase());
  return airport ? UTC_OFFSET_BY_COUNTRY[airport.country] ?? 0 : 0;
}



export function findAirport(code: string): Airport | undefined {
  return BY_CODE.get(code.toUpperCase());
}

export function isKnownAirport(code: string): boolean {
  return BY_CODE.has(code.toUpperCase());
}

/** Etykieta do wyświetlenia, np. „Kraków (KRK)”. */
export function airportLabel(code: string): string {
  if (code === "ANY") return "Dokądkolwiek";
  const a = findAirport(code);
  return a ? `${a.city} (${a.code})` : code;
}

/** Odległość po okręgu (km) – do szacowania czasu lotu w trybie demo. */
export function distanceKm(fromCode: string, toCode: string): number {
  const a = findAirport(fromCode);
  const b = findAirport(toCode);
  if (!a || !b) return 1000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
