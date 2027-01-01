import { NextResponse } from "next/server";
import { readAdminSessionToken } from "@/lib/adminAuth";
import { getAdminBySessionToken } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = readAdminSessionToken(request);
  const admin = getAdminBySessionToken(token);
  return NextResponse.json(
    { admin },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
