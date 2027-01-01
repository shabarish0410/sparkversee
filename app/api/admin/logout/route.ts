import { NextResponse } from "next/server";
import { clearAdminSessionCookie, readAdminSessionToken } from "@/lib/adminAuth";
import { deleteAdminSession } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = readAdminSessionToken(request);
  deleteAdminSession(token);
  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
  clearAdminSessionCookie(response, request);
  return response;
}
