import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import {
  listAttendanceRoster,
  lookupParticipantForAttendance,
  markParticipantAttendance,
  unmarkParticipantAttendance,
} from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (code !== null) {
    const result = lookupParticipantForAttendance(code);
    return NextResponse.json(
      { result },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const roster = listAttendanceRoster(auth.admin.assignedTrackId);
  return NextResponse.json(
    { roster, assignedTrackId: auth.admin.assignedTrackId },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = (await request.json()) as {
      participantKey?: string;
      memberId?: string;
      registrationId?: string;
      fullName?: string;
      trackId?: string;
    };

    const participantKey = String(body.participantKey ?? "").trim();
    const fullName = String(body.fullName ?? "").trim();
    if (!participantKey || !fullName) {
      return NextResponse.json(
        { error: "Participant key and full name are required." },
        { status: 400 },
      );
    }

    const attendance = markParticipantAttendance({
      participantKey,
      memberId: String(body.memberId ?? ""),
      registrationId: String(body.registrationId ?? ""),
      fullName,
      trackId: String(body.trackId ?? "general"),
      checkedInBy: auth.admin.adminId,
    });

    return NextResponse.json(
      { attendance, roster: listAttendanceRoster(auth.admin.assignedTrackId) },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Attendance mark error:", error);
    return NextResponse.json({ error: "Unable to mark attendance." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const url = new URL(request.url);
  const participantKey = url.searchParams.get("participantKey") || "";
  if (!participantKey.trim()) {
    return NextResponse.json({ error: "participantKey is required." }, { status: 400 });
  }

  unmarkParticipantAttendance(participantKey);
  return NextResponse.json(
    { ok: true, roster: listAttendanceRoster(auth.admin.assignedTrackId) },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
