import { NextResponse } from "next/server";
import { attachSessionCookie, validateLogin } from "@/lib/auth";
import { createSession, verifyUserCredentials } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = validateLogin(body);
  if (!parsed.valid) {
    return NextResponse.json(
      { error: "Please enter your Sparkverse ID and password.", fieldErrors: parsed.errors },
      { status: 400 },
    );
  }

  try {
    const user = verifyUserCredentials(parsed.data.memberId, parsed.data.password);
    if (!user) {
      return NextResponse.json({ error: "Invalid Sparkverse ID or password." }, { status: 401 });
    }
    const session = createSession(user.userId);
    const response = NextResponse.json({ user }, { status: 200, headers: { "Cache-Control": "no-store" } });
    attachSessionCookie(request, response, session.token, session.expiresAt);
    return response;
  } catch (err) {
    console.error("Login failed:", err);
    return NextResponse.json({ error: "Unable to log in right now." }, { status: 500 });
  }
}
