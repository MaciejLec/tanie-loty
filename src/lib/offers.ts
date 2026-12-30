// Ocena i dopasowanie ofert. Czysta logika, bez bazy i sieci.
// Ocena korzysta wyłącznie z danych, które są w źródle: tytułu, ceny i daty publikacji.
// Nie ma tu dat podróży, przesiadek ani bagażu, więc nie są one punktowane.

export type OfferInput = {
  title: string;
  price: number | null;
  currency: string | null;
  publishedAt: string | null; // ISO
};

export type ProfileInput = {
  maxPricePln: number | null;
  keywords: string[];
};

export type Category = "SUPER OKAZJA" | "BARDZO DOBRA OKAZJA" | "DOBRA OKAZJA" | "ZWYKŁA OFERTA";

export interface Thresholds {
  superDeal: number;
  veryGood: number;
  good: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { superDeal: 90, veryGood: 75, good: 60 };

export interface Scored {
  score: number;
  category: Category;
  reasons: string[];
  // Pewność ceny: tylko z tytułu, więc przy braku ceny jest niska.
  priceCertainty: "niska" | "brak ceny";
  profileMatch: boolean;
  verification: "NIEZWERYFIKOWANA";
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, "l") // „ł” nie rozkłada się przez NFD, więc mapujemy ręcznie
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function parseKeywords(raw: string): string[] {
  return raw
    .split(",")
    .map((k) => normalizeText(k.trim()))
    .filter((k) => k.length > 0);
}

export function categorize(score: number, t: Thresholds = DEFAULT_THRESHOLDS): Category {
  if (score >= t.superDeal) return "SUPER OKAZJA";
  if (score >= t.veryGood) return "BARDZO DOBRA OKAZJA";
  if (score >= t.good) return "DOBRA OKAZJA";
  return "ZWYKŁA OFERTA";
}

function daysBetween(isoFrom: string, now: Date): number {
  const from = new Date(isoFrom).getTime();
  return (now.getTime() - from) / 86_400_000;
}

/** Dopasowanie do profilu: cena w limicie i (jeśli podano) słowo kluczowe w tytule. */
export function matchesProfile(offer: OfferInput, profile: ProfileInput): boolean {
  if (profile.maxPricePln !== null) {
    // Bez ceny nie da się potwierdzić limitu, więc oferta nie pasuje.
    if (offer.price === null || offer.currency !== "PLN") return false;
    if (offer.price > profile.maxPricePln) return false;
  }
  if (profile.keywords.length > 0) {
    const title = normalizeText(offer.title);
    if (!profile.keywords.some((k) => title.includes(k))) return false;
  }
  return true;
}

/**
 * Ocena 0–100:
 * - cena względem limitu profilu: do 60 pkt (bez limitu: 30 pkt neutralnie),
 * - dopasowanie słowa kluczowego: 25 pkt (bez słów: 15 pkt neutralnie),
 * - świeżość publikacji: 15 pkt (≤2 dni), 8 pkt (≤7 dni).
 */
export function scoreOffer(
  offer: OfferInput,
  profile: ProfileInput,
  now: Date = new Date(),
  thresholds: Thresholds = DEFAULT_THRESHOLDS,
): Scored {
  const reasons: string[] = [];
  let score = 0;

  if (offer.price === null) {
    reasons.push("brak ceny w źródle");
  } else if (profile.maxPricePln !== null && offer.currency === "PLN") {
    const ratio = offer.price / profile.maxPricePln;
    const pts = ratio <= 0.5 ? 60 : ratio <= 0.7 ? 50 : ratio <= 0.85 ? 40 : ratio <= 1 ? 30 : 0;
    score += pts;
    reasons.push(`cena ${Math.round(ratio * 100)}% limitu profilu`);
  } else {
    score += 30;
    reasons.push("brak limitu ceny w profilu");
  }

  if (profile.keywords.length > 0) {
    if (matchesProfile(offer, { maxPricePln: null, keywords: profile.keywords })) {
      score += 25;
      reasons.push("słowo kluczowe w tytule");
    }
  } else {
    score += 15;
  }

  if (offer.publishedAt) {
    const age = daysBetween(offer.publishedAt, now);
    if (age <= 2) {
      score += 15;
      reasons.push("opublikowano w ciągu 2 dni");
    } else if (age <= 7) {
      score += 8;
      reasons.push("opublikowano w ciągu 7 dni");
    }
  }

  score = Math.min(100, score);
  return {
    score,
    category: categorize(score, thresholds),
    reasons,
    priceCertainty: offer.price === null ? "brak ceny" : "niska",
    profileMatch: matchesProfile(offer, profile),
    verification: "NIEZWERYFIKOWANA",
  };
}
