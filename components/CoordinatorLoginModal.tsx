"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck, X } from "lucide-react";
import { IDCardLanyard } from "@/components/ui/id-card-lanyard";

export interface AdminProfile {
  adminId: string;
  name: string;
  role: string;
  email: string;
  assignedTrackId?: string;
  createdAt: string;
}

interface CoordinatorLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (admin: AdminProfile) => void;
}

export default function CoordinatorLoginModal({
  open,
  onClose,
  onAuthenticated,
}: CoordinatorLoginModalProps) {
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!adminId.trim() || !password) {
      setError("Please enter your Coordinator ID (or email) and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId: adminId.trim(), password }),
      });
      const data = (await response.json()) as { error?: string; admin?: AdminProfile };
      if (!response.ok || !data.admin) {
        setError(data.error || "Invalid coordinator credentials.");
        setSubmitting(false);
        return;
      }
      onAuthenticated(data.admin);
      onClose();
      window.location.assign("/admin");
    } catch {
      setError("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  };

  const displayCoordId = adminId.trim().toUpperCase() || "COORD-01";

  return (
    <div
      className="auth-backdrop"
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="coord-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="auth-layout" onClick={(e) => e.stopPropagation()}>
        <div className="auth-panel" data-lenis-prevent>
          <button
            type="button"
            className="auth-close"
            onClick={onClose}
            aria-label="Close coordinator sign in"
          >
            <X size={18} />
          </button>

          <div className="auth-head">
            <span className="auth-kicker">COORDINATOR &amp; ADMIN PORTAL</span>
            <h2 id="coord-modal-title">Coordinator Sign In</h2>
            <p>
              Sign in with your Sparkverse Coordinator credentials to scan QR attendance, manage coordinators, and edit site content.
            </p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="coord-id-input">
              Coordinator ID or Email
              <input
                id="coord-id-input"
                type="text"
                autoComplete="username"
                placeholder="COORD-01 or coordinator@sparkverse.edu"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                required
              />
            </label>

            <label htmlFor="coord-password-input">
              Password
              <div className="auth-pw-wrap">
                <input
                  id="coord-password-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter coordinator password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <button type="submit" className="auth-btn-primary auth-submit" disabled={submitting}>
              {submitting ? (
                <Loader2 size={16} className="auth-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck size={16} aria-hidden="true" />
              )}
              <span>{submitting ? "Verifying..." : "Enter Coordinator Studio"}</span>
            </button>
          </form>
        </div>

        <div className="auth-lanyard-slot">
          <IDCardLanyard
            inline
            name="Lead Coordinator"
            role="Coordinator / Admin Pass"
            brand="SPARKVERSE"
            brandTagline="Spark Innovation Centre"
            pillars={["Verify", "Lead", "Manage"]}
            location="Admin Studio"
            idNumber={displayCoordId}
            qrValue={`SPARKVERSE:COORD:${displayCoordId}`}
            validThru="ADMIN ACCESS"
            site="sparkverse / admin"
            anchorX="50%"
            anchorY={6}
            zIndex={10}
          />
        </div>
      </div>
    </div>
  );
}
