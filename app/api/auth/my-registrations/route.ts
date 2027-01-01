import { NextResponse } from "next/server";
import { readSessionToken } from "@/lib/auth";
import { getRegistrationsByStudent, getUserBySessionToken } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = readSessionToken(request);
  const user = getUserBySessionToken(token);
  if (!user) {
    return NextResponse.json({ registrations: [] }, { status: 200 });
  }

  const registrations = getRegistrationsByStudent(user.email, user.studentId);
  return NextResponse.json(
    { registrations },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
