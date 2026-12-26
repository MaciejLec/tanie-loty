import { NextResponse } from "next/server";
import { checkAllActiveAlerts } from "@/lib/alerts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  try {
    const results = await checkAllActiveAlerts();
    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Nie udało się sprawdzić alertów.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
