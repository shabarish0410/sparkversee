import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { listAllRegistrations } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const registrations = listAllRegistrations(auth.admin.assignedTrackId);
  return NextResponse.json(
    { registrations, assignedTrackId: auth.admin.assignedTrackId },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
