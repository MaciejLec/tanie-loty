import { NextResponse } from "next/server";
import { addFavorite, listFavorites, removeFavorite } from "@/lib/repo";
import { isKnownAirport } from "@/lib/airports";
import { ANYWHERE, type TripType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ favorites: listFavorites() });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const origin = String(body?.origin ?? "").toUpperCase();
  const destination = String(body?.destination ?? "").toUpperCase();
  const tripType: TripType = body?.tripType === "roundTrip" ? "roundTrip" : "oneWay";
  if (!isKnownAirport(origin)) {
    return NextResponse.json({ error: "Nieprawidłowe lotnisko wylotu." }, { status: 400 });
  }
  if (destination !== ANYWHERE && !isKnownAirport(destination)) {
    return NextResponse.json({ error: "Nieprawidłowy cel podróży." }, { status: 400 });
  }
  if (origin === destination) {
    return NextResponse.json({ error: "Lotnisko wylotu i celu muszą być różne." }, { status: 400 });
  }
  const favorite = addFavorite(origin, destination, tripType);
  return NextResponse.json({ favorite }, { status: 201 });
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  }
  const removed = removeFavorite(id);
  return NextResponse.json({ removed }, { status: removed ? 200 : 404 });
}
