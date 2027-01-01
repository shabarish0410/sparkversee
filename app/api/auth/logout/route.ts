import { NextResponse } from "next/server";
import { clearSessionCookie, readSessionToken } from "@/lib/auth";
import { deleteSession } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const token = readSessionToken(request);
    deleteSession(token);
  } catch (err) {
    console.error("Logout cleanup failed:", err);
  }
  const response = NextResponse.json({ ok: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
  clearSessionCookie(request, response);
  return response;
}
