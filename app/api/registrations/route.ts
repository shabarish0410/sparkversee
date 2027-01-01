import { NextResponse } from "next/server";
import { createRegistration, DuplicateRegistrationError, getRegistrationStats } from "@/lib/db";
import { validateRegistrationInput } from "@/lib/registration-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32 * 1024;

export async function GET() {
  try {
    const stats = getRegistrationStats();
    return NextResponse.json(stats, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Failed to read registration stats:", error);
    return NextResponse.json(
      { error: "Unable to load registration statistics right now." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415 },
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ error: "Unable to read request body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Registration payload is too large." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validation = validateRegistrationInput(payload);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Please correct the highlighted fields and try again.",
        fieldErrors: validation.errors,
      },
      { status: 400 },
    );
  }

  try {
    const saved = createRegistration(validation.data);
    return NextResponse.json(saved, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof DuplicateRegistrationError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: { [error.field]: error.message },
        },
        { status: 409 },
      );
    }

    console.error("Registration submission failed:", error);
    return NextResponse.json(
      { error: "Could not save your registration right now. Please try again shortly." },
      { status: 500 },
    );
  }
}

