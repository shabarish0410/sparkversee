import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles, UserRound, Users } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { lookupParticipantForAttendance } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Participant Pass & Profile — SPARKVERSE",
  description: "Verified Sparkverse 2027 participant pass, team size, and profile details.",
};

export default async function ParticipantPassPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code || "");
  const lookup = lookupParticipantForAttendance(decoded);

  const profile = lookup.found
    ? {
        fullName: lookup.user?.fullName || lookup.registrations[0]?.fullName || "Participant",
        email: lookup.user?.email || lookup.registrations[0]?.email || "—",
        mobileNumber: lookup.user?.mobileNumber || lookup.registrations[0]?.mobileNumber || "—",
        department: lookup.user?.department || lookup.registrations[0]?.department || "—",
        yearOfStudy: lookup.user?.yearOfStudy || lookup.registrations[0]?.yearOfStudy || "—",
        studentId: lookup.user?.studentId || lookup.registrations[0]?.studentId || "—",
        collegeName: lookup.user?.collegeName || lookup.registrations[0]?.collegeName || "",
      }
    : null;

  const primaryReg = lookup.registrations[0];
  const participantCount = primaryReg
    ? primaryReg.participationType === "team"
      ? primaryReg.teamSize || 2
      : 1
    : 1;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--ink)",
        padding: "24px 16px 64px",
      }}
    >
      <div style={{ maxWidth: "720px", margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "28px",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.88rem",
              fontWeight: 600,
              color: "var(--blue)",
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Sparkverse</span>
          </Link>
          <ThemeToggle />
        </header>

        {!lookup.found || !profile ? (
          <div
            style={{
              padding: "28px",
              borderRadius: "16px",
              border: "1px solid var(--line)",
              background: "var(--surface)",
              textAlign: "center",
            }}
          >
            <h1 style={{ margin: "0 0 8px", fontSize: "1.4rem" }}>Pass Not Found</h1>
            <p style={{ margin: 0, color: "var(--muted)" }}>
              No participant record was found for code <strong>{decoded}</strong>.
            </p>
          </div>
        ) : (
          <div
            style={{
              padding: "28px",
              borderRadius: "18px",
              border: "1px solid var(--line)",
              background: "var(--surface)",
              boxShadow: "0 18px 48px rgba(0, 0, 0, 0.14)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "16px",
                flexWrap: "wrap",
                paddingBottom: "18px",
                borderBottom: "1px solid var(--line)",
                marginBottom: "20px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--blue)",
                    marginBottom: "6px",
                  }}
                >
                  <Sparkles size={14} />
                  <span>SPARKVERSE 2027 · VERIFIED PASS</span>
                </div>
                <h1 style={{ margin: "0 0 6px", fontSize: "1.75rem", fontWeight: 800 }}>
                  {profile.fullName}
                </h1>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {lookup.memberId && (
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        background: "rgba(0, 157, 255, 0.14)",
                        color: "var(--blue)",
                      }}
                    >
                      Spark ID: {lookup.memberId}
                    </span>
                  )}
                  {lookup.registrationId && (
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        background: "rgba(192, 132, 252, 0.16)",
                        color: "var(--orchid)",
                      }}
                    >
                      Task ID: {lookup.registrationId}
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: "12px",
                  border: "1px solid var(--line)",
                  background: "var(--bg)",
                  textAlign: "right",
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "var(--muted)",
                  }}
                >
                  {participantCount > 1 ? <Users size={14} /> : <UserRound size={14} />}
                  <span>Number of Participants</span>
                </div>
                <strong style={{ display: "block", fontSize: "1.25rem", marginTop: "4px", color: "var(--blue)" }}>
                  {participantCount} {participantCount === 1 ? "Participant (Individual)" : `Participants (Team)`}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "14px",
                marginBottom: "22px",
              }}
            >
              <div>
                <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>
                  Contact Number
                </div>
                <div style={{ fontSize: "0.98rem", fontWeight: 600 }}>{profile.mobileNumber}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>
                  Email Address
                </div>
                <div style={{ fontSize: "0.98rem", fontWeight: 600 }}>{profile.email}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>
                  Department &amp; Year
                </div>
                <div style={{ fontSize: "0.98rem", fontWeight: 600 }}>
                  {profile.department} · {profile.yearOfStudy}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>
                  Roll Number / Student ID
                </div>
                <div style={{ fontSize: "0.98rem", fontWeight: 600 }}>{profile.studentId}</div>
              </div>
              {profile.collegeName && (
                <div>
                  <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>
                    Institution
                  </div>
                  <div style={{ fontSize: "0.98rem", fontWeight: 600 }}>{profile.collegeName}</div>
                </div>
              )}
              <div>
                <div style={{ fontSize: "0.74rem", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700 }}>
                  Attendance Status
                </div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    color: lookup.attendance ? "var(--mint)" : "var(--muted)",
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>
                    {lookup.attendance
                      ? `Checked In (${new Date(lookup.attendance.checkedInAt).toLocaleString()})`
                      : "Pending Check-In"}
                  </span>
                </div>
              </div>
            </div>

            {lookup.registrations.length > 0 && (
              <div>
                <h2 style={{ fontSize: "0.9rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted)", margin: "0 0 10px" }}>
                  Registered Event Tasks ({lookup.registrations.length})
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {lookup.registrations.map((reg) => (
                    <div
                      key={reg.registrationId}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "12px",
                        border: "1px solid var(--line)",
                        background: "var(--bg)",
                      }}
                    >
                      <strong style={{ display: "block", fontSize: "1rem" }}>{reg.trackTitle}</strong>
                      <span style={{ display: "block", fontSize: "0.84rem", color: "var(--blue)", marginTop: "2px" }}>
                        {reg.registrationId} ·{" "}
                        {reg.participationType === "team"
                          ? `Team Participation (${reg.teamSize} participants${reg.teamName ? ` · ${reg.teamName}` : ""})`
                          : "Individual Participation (1 participant)"}
                      </span>
                      {reg.teamMembers && (
                        <span style={{ display: "block", fontSize: "0.82rem", color: "var(--muted)", marginTop: "4px" }}>
                          Team Members: {reg.teamMembers}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
