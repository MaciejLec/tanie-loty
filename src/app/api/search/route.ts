import { NextResponse } from "next/server";
import { runSearch, parseSearchParams, ValidationError } from "@/lib/search";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const params = parseSearchParams(url.searchParams);
    const result = await runSearch(params);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "Nieznany błąd wyszukiwania.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
