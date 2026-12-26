import { SearchForm } from "@/components/SearchForm";
import { DealsList } from "@/components/DealsList";
import { addDays, todayIso } from "@/lib/dates";
import { fromSearchParams } from "@/lib/searchUrl";
import { DEFAULT_ORIGIN } from "@/lib/airports";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  ) as Record<string, string | undefined>;
  const initial = fromSearchParams(flat);
  const today = todayIso();
  const defaultDeparture = addDays(today, 14);
  const defaultReturn = addDays(today, 21);
  const origin = initial.origin ?? DEFAULT_ORIGIN;

  return (
    <div className="space-y-10">
      <section className="pt-4 sm:pt-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Znajdź tani lot w kilka sekund
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Porównuj ceny w złotych, szukaj elastycznych dat i „dokądkolwiek”, a gdy cena spadnie, zapisz alert.
        </p>
      </section>

      <SearchForm
        initial={initial}
        today={today}
        defaultDeparture={defaultDeparture}
        defaultReturn={defaultReturn}
      />

      <DealsList origin={origin} />
    </div>
  );
}
