import { NextResponse } from "next/server";
import { attachSessionCookie, validateNewUser } from "@/lib/auth";
import { createSession, createUser, DuplicateUserError } from "@/lib/db";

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

  const parsed = validateNewUser(body);
  if (!parsed.valid) {
    return NextResponse.json(
      { error: "Please check the highlighted fields.", fieldErrors: parsed.errors },
      { status: 400 },
    );
  }

  try {
    const user = createUser(parsed.data);
    const session = createSession(user.userId);
    const response = NextResponse.json({ user }, { status: 201, headers: { "Cache-Control": "no-store" } });
    attachSessionCookie(request, response, session.token, session.expiresAt);
    return response;
  } catch (err) {
    if (err instanceof DuplicateUserError) {
      return NextResponse.json(
        { error: err.message, fieldErrors: { email: err.message } },
        { status: 409 },
      );
    }
    console.error("Account creation failed:", err);
    return NextResponse.json({ error: "Unable to create your profile right now." }, { status: 500 });
  }
}
