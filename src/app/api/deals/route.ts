import { NextResponse } from "next/server";
import { getDeals } from "@/lib/search";
import { DEFAULT_ORIGIN, isKnownAirport } from "@/lib/airports";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requested = (url.searchParams.get("origin") ?? DEFAULT_ORIGIN).toUpperCase();
  const origin = isKnownAirport(requested) ? requested : DEFAULT_ORIGIN;
  try {
    return NextResponse.json(await getDeals(origin));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Nie udało się pobrać okazji.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
