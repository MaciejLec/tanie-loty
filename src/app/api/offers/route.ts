import { NextResponse } from "next/server";
import { listOffers, listProfiles } from "@/lib/offerRepo";
import { scoreOffer } from "@/lib/offers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Oferty z najlepszą oceną spośród aktywnych profili. Bez aktywnych profili ocena jest neutralna.
export async function GET(request: Request) {
  const minScore = Number(new URL(request.url).searchParams.get("minScore") ?? 0);
  const active = listProfiles().filter((p) => p.active);
  const now = new Date();

  const offers = listOffers()
    .map((o) => {
      const scores = active.map((p) => ({
        profileId: p.id,
        profileName: p.name,
        ...scoreOffer(o, { maxPricePln: p.maxPricePln, keywords: p.keywords }, now),
      }));
      const best = scores.sort((a, b) => b.score - a.score)[0] ?? null;
      const generic = scoreOffer(o, { maxPricePln: null, keywords: [] }, now);
      return { ...o, best: best ?? { ...generic, profileId: null, profileName: null } };
    })
    .filter((o) => o.best.score >= minScore)
    .sort((a, b) => b.best.score - a.best.score);

  return NextResponse.json({ offers, activeProfiles: active.length });
}
