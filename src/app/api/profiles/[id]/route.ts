import { NextResponse } from "next/server";
import { deleteProfile, updateProfile } from "@/lib/offerRepo";
import { parseProfileBody } from "@/lib/profileBody";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  const parsed = parseProfileBody(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const profile = updateProfile(id, parsed.data);
  return profile ? NextResponse.json({ profile }) : NextResponse.json({ error: "Nie znaleziono profilu." }, { status: 404 });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (id === null) return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  const removed = deleteProfile(id);
  return removed ? NextResponse.json({ removed }) : NextResponse.json({ error: "Nie znaleziono profilu." }, { status: 404 });
}
