import { OffersList } from "@/components/OffersList";

export const dynamic = "force-dynamic";

export default function OffersPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Oferty z Fly4free</h1>
        <p className="text-sm text-slate-600">Najnowsze wpisy z oficjalnego RSS, oceniane względem Twoich profili.</p>
      </header>
      <OffersList />
    </div>
  );
}
