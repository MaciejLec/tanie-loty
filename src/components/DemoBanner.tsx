import type { DataMode } from "@/lib/providers";

export function DemoBanner({ mode }: { mode: DataMode }) {
  if (mode === "duffel-live") return null;
  if (mode === "sky") {
    return (
      <div className="border-b border-sky-200 bg-sky-50 text-sky-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2 text-sm sm:flex-row sm:items-center sm:gap-3 sm:px-6">
          <span className="w-fit rounded bg-sky-600 px-2 py-0.5 text-xs font-semibold text-white">SKY SCRAPPER</span>
          <span>
            Oferty pochodzą z <strong>nieoficjalnego</strong> pośrednika (RapidAPI). Ceny mogą być nieaktualne, sprawdź je u przewoźnika przed zakupem.
          </span>
        </div>
      </div>
    );
  }
  if (mode === "duffel-test") {
    return (
      <div className="border-b border-amber-200 bg-amber-50 text-amber-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2 text-sm sm:flex-row sm:items-center sm:gap-3 sm:px-6">
          <span className="badge-demo w-fit">KLUCZ TESTOWY</span>
          <span>
            Oferty pochodzą z <strong>testowego</strong> przewoźnika Duffel Airways, a nie z prawdziwej sprzedaży.
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className="border-b border-amber-200 bg-amber-50 text-amber-900">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2 text-sm sm:flex-row sm:items-center sm:gap-3 sm:px-6">
        <span className="badge-demo w-fit">TRYB DEMO</span>
        <span>
          Wyświetlane ceny są <strong>przykładowe</strong>. Aby zobaczyć oferty z API, dodaj klucz{" "}
          <code className="rounded bg-amber-100 px-1">DUFFEL_API_KEY</code> do pliku <code className="rounded bg-amber-100 px-1">.env.local</code>.
        </span>
      </div>
    </div>
  );
}
