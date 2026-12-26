import { AlertsManager } from "@/components/AlertsManager";
import { addDays, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AlertsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const pick = (key: string) => {
    const v = raw[key];
    return typeof v === "string" ? v : undefined;
  };
  const today = todayIso();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Alerty cenowe</h1>
        <p className="text-sm text-slate-600">
          Ustaw limit ceny dla konkretnej trasy i daty. Alert sprawdzisz przyciskiem poniżej albo poleceniem{" "}
          <code className="rounded bg-slate-200 px-1 text-xs">npm run alerts:check</code>.
        </p>
      </header>
      <AlertsManager
        today={today}
        defaults={{
          origin: pick("origin"),
          destination: pick("destination"),
          tripType: pick("tripType") === "roundTrip" ? "roundTrip" : "oneWay",
          departureDate: pick("departureDate") ?? addDays(today, 14),
          returnDate: pick("returnDate") ?? addDays(today, 21),
          maxPricePLN: pick("maxPrice") ?? "",
        }}
      />
    </div>
  );
}
