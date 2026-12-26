import { NextResponse } from "next/server";
import { AlertValidationError, validateAlertInput } from "@/lib/alerts";
import { createAlert, deleteAlert, listAlerts } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ alerts: listAlerts() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const alert = createAlert(validateAlertInput(body));
    return NextResponse.json({ alert }, { status: 201 });
  } catch (error) {
    if (error instanceof AlertValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  }
  const removed = deleteAlert(id);
  return NextResponse.json({ removed }, { status: removed ? 200 : 404 });
}
