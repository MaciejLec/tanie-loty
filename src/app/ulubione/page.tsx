import { FavoritesList } from "@/components/FavoritesList";

export const dynamic = "force-dynamic";

export default function FavoritesPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Ulubione trasy</h1>
        <p className="text-sm text-slate-600">Zapisane kierunki – jednym kliknięciem sprawdzisz aktualne ceny.</p>
      </header>
      <FavoritesList />
    </div>
  );
}
