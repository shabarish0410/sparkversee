import { NextResponse } from "next/server";
import { attachAdminSessionCookie } from "@/lib/adminAuth";
import { createAdminSession, verifyAdminCredentials } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { adminId?: string; password?: string };
    const adminId = String(body.adminId ?? "").trim();
    const password = String(body.password ?? "");

    if (!adminId || !password) {
      return NextResponse.json(
        { error: "Coordinator ID / email and password are required." },
        { status: 400 },
      );
    }

    const admin = verifyAdminCredentials(adminId, password);
    if (!admin) {
      return NextResponse.json(
        { error: "Invalid coordinator credentials." },
        { status: 401 },
      );
    }

    const session = createAdminSession(admin.adminId);
    const response = NextResponse.json(
      { admin },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
    attachAdminSessionCookie(response, session.token, session.expiresAt, request);
    return response;
  } catch (error) {
    console.error("Coordinator login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 },
    );
  }
}
