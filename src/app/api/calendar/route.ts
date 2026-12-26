import { NextResponse } from "next/server";
import { runCalendar, parseSearchParams, ValidationError } from "@/lib/search";
import { ANYWHERE } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const params = parseSearchParams(url.searchParams);
    if (params.destination === ANYWHERE) {
      return NextResponse.json({ error: "Kalendarz cen wymaga konkretnego kierunku." }, { status: 400 });
    }
    const result = await runCalendar(params);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Nieznany błąd kalendarza.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
