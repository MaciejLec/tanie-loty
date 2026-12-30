import { NextResponse } from "next/server";
import { duplicateProfile } from "@/lib/offerRepo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  const profile = duplicateProfile(id);
  return profile ? NextResponse.json({ profile }, { status: 201 }) : NextResponse.json({ error: "Nie znaleziono profilu." }, { status: 404 });
}
