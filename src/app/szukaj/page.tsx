import { ResultsView } from "@/components/ResultsView";
import { isKnownAirport } from "@/lib/airports";
import { addDays, todayIso } from "@/lib/dates";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const v = Array.isArray(value) ? value[0] : value;
    if (typeof v === "string") query[key] = v;
  }

  // Bez wylotu lub z nieznanym lotniskiem wracamy do formularza, zamiast pokazywać błąd.
  const origin = (query.origin ?? "").toUpperCase();
  const destination = (query.destination ?? "").toUpperCase();
  const hasRequired = isKnownAirport(origin) && (destination === "ANY" || isKnownAirport(destination)) && query.departureDate;
  if (!hasRequired) {
    const today = todayIso();
    const home = new URLSearchParams(query);
    if (!query.departureDate) home.set("departureDate", addDays(today, 14));
    redirect(`/?${home.toString()}`);
  }

  return <ResultsView query={query} />;
}
