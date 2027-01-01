"use client";

import QRCode from "qrcode";
import { useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, Loader2, User, Users, X } from "lucide-react";
import AuthModal, { type UserProfile } from "@/components/AuthModal";

type ConfirmedReg = {
  registrationId: string;
  fullName: string;
  trackId: string;
  trackTitle: string;
  participationType: "individual" | "team";
  teamSize: number;
  teamName: string | null;
};

export default function QuickTrackRegisterButton({
  trackId,
  trackTitle,
  className,
  children,
}: {
  trackId: string;
  trackTitle: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [mode, setMode] = useState<"choose" | "team" | "done">("choose");
  const [teamName, setTeamName] = useState("");
  const [teamSize, setTeamSize] = useState(2);
  const [teamMembers, setTeamMembers] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedReg | null>(null);
  const [qrUrl, setQrUrl] = useState("");

  const handleTriggerClick = async () => {
    setError(null);
    setChecking(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = (await res.json()) as { user?: UserProfile | null };
      if (!res.ok || !data.user) {
        setAuthPromptOpen(true);
        return;
      }
      setUser(data.user);
      setMode("choose");
      setConfirmed(null);
      setQrUrl("");
      setOpen(true);
    } catch {
      window.location.assign(`/register?track=${encodeURIComponent(trackId)}`);
    } finally {
      setChecking(false);
    }
  };

  const submitRegistration = async (participationType: "individual" | "team") => {
    if (!user) return;
    setError(null);
    if (participationType === "team") {
      if (!teamName.trim() || teamName.trim().length < 2) {
        setError("Please enter a team name.");
        return;
      }
      if (!teamMembers.trim() || teamMembers.trim().length < 2) {
        setError("Please enter your teammate names.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quickRegister: true,
          fullName: user.fullName,
          collegeName: user.collegeName || "Spark Innovation Centre",
          department: user.department,
          yearOfStudy: user.yearOfStudy,
          studentId: user.studentId,
          email: user.email,
          mobileNumber: user.mobileNumber || "0000000000",
          trackId,
          participationType,
          teamSize: participationType === "team" ? teamSize : 1,
          teamName: participationType === "team" ? teamName.trim() : "",
          teamMembers: participationType === "team" ? teamMembers.trim() : "",
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        registration?: ConfirmedReg;
      };
      if (!res.ok || !data.registration) {
        setError(data.error || "Unable to register for this track.");
        return;
      }
      setConfirmed(data.registration);
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const url = await QRCode.toDataURL(
        `${origin}/pass/${encodeURIComponent(data.registration.registrationId)}`,
        {
          width: 180,
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#071421", light: "#ffffff" },
        },
      );
      setQrUrl(url);
      setMode("done");
    } catch {
      setError("Network error while registering.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTeamSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitRegistration("team");
  };

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={handleTriggerClick}
        disabled={checking}
      >
        {checking ? <Loader2 size={15} className="auth-spin" /> : children}
      </button>

      <AuthModal
        open={authPromptOpen}
        initialMode="register"
        onClose={() => setAuthPromptOpen(false)}
        user={user}
        onAuthenticated={(profile) => {
          setUser(profile);
          setAuthPromptOpen(false);
          setMode("choose");
          setConfirmed(null);
          setQrUrl("");
          setOpen(true);
        }}
        onLoggedOut={() => setUser(null)}
      />

      {open && user && (
        <div
          className="auth-backdrop"
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label={`Register for ${trackTitle}`}
          onClick={() => setOpen(false)}
        >
          <div className="auth-panel" data-lenis-prevent onClick={(e) => e.stopPropagation()} style={{ maxWidth: "520px" }}>
            <button
              type="button"
              className="auth-close"
              aria-label="Close registration modal"
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </button>

            <div className="auth-head">
              <span className="auth-kicker">INSTANT TRACK REGISTRATION</span>
              <h2>{trackTitle}</h2>
              <p>
                Signed in as <strong>{user.fullName}</strong> ({user.memberId})
              </p>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                <span>{error}</span>
              </div>
            )}

            {mode === "choose" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <button
                  type="button"
                  className="auth-btn-primary"
                  disabled={submitting}
                  onClick={() => submitRegistration("individual")}
                >
                  {submitting ? <Loader2 size={16} className="auth-spin" /> : <User size={16} />}
                  <span>{submitting ? "Registering..." : "Individual — Auto-Register Now"}</span>
                </button>
                <button
                  type="button"
                  className="auth-btn-secondary"
                  disabled={submitting}
                  onClick={() => setMode("team")}
                >
                  <Users size={16} />
                  <span>Team — Enter Team Name &amp; Teammates</span>
                </button>
              </div>
            )}

            {mode === "team" && (
              <form className="auth-form" onSubmit={handleTeamSubmit}>
                <label>
                  Team Name *
                  <input
                    type="text"
                    required
                    placeholder="Enter your team name"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                  />
                </label>
                <label>
                  Number of Teammates *
                  <input
                    type="number"
                    min={2}
                    max={10}
                    required
                    value={teamSize}
                    onChange={(e) => setTeamSize(Number(e.target.value) || 2)}
                  />
                </label>
                <label>
                  Teammate Names * (No extra Sparkverse IDs generated)
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ananya, Rohan, Meera"
                    value={teamMembers}
                    onChange={(e) => setTeamMembers(e.target.value)}
                  />
                </label>
                <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
                  <button
                    type="button"
                    className="auth-btn-secondary"
                    onClick={() => setMode("choose")}
                    style={{ flex: 1 }}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="auth-btn-primary"
                    disabled={submitting}
                    style={{ flex: 2 }}
                  >
                    {submitting ? <Loader2 size={15} className="auth-spin" /> : <Users size={15} />}
                    <span>{submitting ? "Registering..." : "Register Team & Generate QR"}</span>
                  </button>
                </div>
              </form>
            )}

            {mode === "done" && confirmed && (
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    color: "var(--accent-mint)",
                    fontWeight: 700,
                    marginBottom: "12px",
                  }}
                >
                  <CheckCircle2 size={18} />
                  <span>Registered &amp; Added to Your Profile!</span>
                </div>

                {qrUrl && (
                  <div style={{ margin: "10px auto 14px", display: "inline-block", background: "#fff", padding: "8px", borderRadius: "10px" }}>
                    <img src={qrUrl} alt={`QR for ${confirmed.trackTitle}`} style={{ width: "148px", height: "148px", display: "block" }} />
                  </div>
                )}

                <div className="auth-tasks-box" style={{ textAlign: "left", marginTop: "8px" }}>
                  <div className="auth-task-title">{confirmed.trackTitle}</div>
                  <div className="auth-task-id">
                    Spark ID: {user.memberId} · Task ID: {confirmed.registrationId}
                  </div>
                  <div className="auth-task-mode">
                    {confirmed.participationType === "team"
                      ? `Team Participation (${confirmed.teamSize} teammates · Team: ${confirmed.teamName || "—"})`
                      : "Individual Participation (1 participant)"}
                  </div>
                </div>

                <button
                  type="button"
                  className="auth-btn-primary auth-submit"
                  style={{ marginTop: "14px" }}
                  onClick={() => setOpen(false)}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
