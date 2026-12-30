import type { ProfileInputData } from "./offerRepo";

/** Waliduje i normalizuje ciało żądania profilu. Zwraca błąd po polsku zamiast wyjątku. */
export function parseProfileBody(body: unknown): { ok: true; data: ProfileInputData } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Oczekiwano obiektu JSON." };
  const b = body as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) return { ok: false, error: "Nazwa profilu jest wymagana." };
  if (name.length > 80) return { ok: false, error: "Nazwa profilu może mieć najwyżej 80 znaków." };

  let maxPricePln: number | null = null;
  if (b.maxPricePln !== null && b.maxPricePln !== undefined && b.maxPricePln !== "") {
    const n = Number(b.maxPricePln);
    if (!Number.isFinite(n) || n <= 0) return { ok: false, error: "Maksymalna cena musi być liczbą dodatnią." };
    maxPricePln = n;
  }

  return {
    ok: true,
    data: {
      name,
      origins: typeof b.origins === "string" ? b.origins.slice(0, 200) : "",
      keywords: typeof b.keywords === "string" ? b.keywords.slice(0, 500) : "",
      maxPricePln,
      active: b.active !== false,
    },
  };
}
