import { NextResponse } from "next/server";
import { saveFeedItems } from "@/lib/offerRepo";
import { fetchFly4freeFeed } from "@/lib/providers/fly4free";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Ręczne uruchomienie importu. Harmonogram dojdzie w kolejnym kroku.
export async function POST() {
  const result = await fetchFly4freeFeed();
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error, fetchedAt: result.fetchedAt }, { status: 502 });
  }
  const added = saveFeedItems(result.items, result.fetchedAt);
  return NextResponse.json({ ok: true, fetched: result.items.length, added, fetchedAt: result.fetchedAt });
}
