"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

export default function AdminGateLogin() {
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!adminId.trim() || !password) {
      setError("Please enter your Coordinator ID and password.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId: adminId.trim(), password }),
      });
      const data = (await res.json()) as { error?: string; admin?: unknown };
      if (!res.ok || !data.admin) {
        setError(data.error || "Invalid coordinator credentials.");
        setSubmitting(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("Network error while signing in.");
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-gate-wrap">
      <div className="admin-gate-card">
        <div className="admin-badge" style={{ marginBottom: "14px" }}>
          <ShieldCheck size={13} />
          <span>Coordinator &amp; Admin Portal</span>
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: "1.45rem", fontWeight: 800 }}>
          Coordinator Sign In
        </h1>
        <p style={{ margin: "0 0 18px", color: "var(--muted)", fontSize: "0.9rem", lineHeight: 1.5 }}>
          Sign in with your Sparkverse Coordinator credentials (`COORD-01`) to open the dashboard.
        </p>

        {error && (
          <div className="admin-toast is-err" role="alert" style={{ marginBottom: "14px" }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="admin-field">
            <label htmlFor="gate-admin-id">Coordinator ID or Email</label>
            <input
              id="gate-admin-id"
              type="text"
              placeholder="COORD-01"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              required
            />
          </div>
          <div className="admin-field">
            <label htmlFor="gate-admin-pw">Password</label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <input
                id="gate-admin-pw"
                type={showPassword ? "text" : "password"}
                placeholder="Enter coordinator password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingRight: "40px" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: "8px",
                  background: "transparent",
                  border: 0,
                  color: "var(--muted)",
                  cursor: "pointer",
                }}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            className="admin-btn-primary"
            disabled={submitting}
            style={{ justifyContent: "center", width: "100%", marginTop: "4px" }}
          >
            {submitting ? <Loader2 size={15} className="auth-spin" /> : <ShieldCheck size={15} />}
            <span>{submitting ? "Signing In..." : "Sign In to Coordinator Studio"}</span>
          </button>
        </form>

        <Link
          href="/"
          className="admin-btn-ghost"
          style={{ justifyContent: "center", width: "100%", marginTop: "12px" }}
        >
          <ArrowLeft size={15} />
          <span>Back to Sparkverse Home</span>
        </Link>
      </div>
    </div>
  );
}
