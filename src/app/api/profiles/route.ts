import { NextResponse } from "next/server";
import { createProfile, listProfiles } from "@/lib/offerRepo";
import { parseProfileBody } from "@/lib/profileBody";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ profiles: listProfiles() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = parseProfileBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const profile = createProfile(parsed.data);
  return NextResponse.json({ profile }, { status: 201 });
}
