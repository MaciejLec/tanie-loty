import type { DataMode } from "@/lib/providers";

export function DemoBanner({ mode }: { mode: DataMode }) {
  if (mode === "duffel-live") return null;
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
