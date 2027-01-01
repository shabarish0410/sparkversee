"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Pencil,
  Save,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { IDCardLanyard } from "@/components/ui/id-card-lanyard";

type MyRegistrationItem = {
  registrationId: string;
  trackId: string;
  trackTitle: string;
  participationType: string;
  teamSize: number;
  teamName: string | null;
  teamMembers: string | null;
  submittedAt: string;
};

export type UserProfile = {
  userId: string;
  memberId: string;
  fullName: string;
  email: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  studentId: string;
  mobileNumber: string;
  createdAt: string;
};

type AuthMode = "register" | "login";

const SIGNUP_YEARS = [
  "First year",
  "Second year",
  "Third year",
  "Fourth year",
] as const;

const emptySignup = {
  fullName: "",
  email: "",
  password: "",
  mobileNumber: "",
  department: "",
  studentId: "",
  yearOfStudy: "",
};

export default function AuthModal({
  open,
  onClose,
  user,
  onAuthenticated,
  onLoggedOut,
  initialMode = "register",
}: {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onAuthenticated: (profile: UserProfile) => void;
  onLoggedOut: () => void;
  initialMode?: AuthMode;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [signup, setSignup] = useState(emptySignup);
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [justCreated, setJustCreated] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [myRegs, setMyRegs] = useState<MyRegistrationItem[]>([]);
  const [taskQrMap, setTaskQrMap] = useState<Record<string, string>>({});
  const [editingProfile, setEditingProfile] = useState(false);
  const [editStatus, setEditStatus] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    mobileNumber: "",
    department: "",
    studentId: "",
    yearOfStudy: "",
    collegeName: "",
    currentPassword: "",
    newPassword: "",
  });

  useEffect(() => {
    if (!user) return;
    setEditForm({
      fullName: user.fullName,
      email: user.email,
      mobileNumber: user.mobileNumber || "",
      department: user.department,
      studentId: user.studentId,
      yearOfStudy: user.yearOfStudy,
      collegeName: user.collegeName || "",
      currentPassword: "",
      newPassword: "",
    });
  }, [user]);

  useEffect(() => {
    if (!open || !user) {
      setMyRegs([]);
      return;
    }
    let cancelled = false;
    fetch("/api/auth/my-registrations")
      .then((res) => (res.ok ? res.json() : { registrations: [] }))
      .then(async (data: { registrations?: MyRegistrationItem[] }) => {
        if (cancelled) return;
        const regs = data.registrations ?? [];
        setMyRegs(regs);
        const qrEntries: Record<string, string> = {};
        for (const reg of regs) {
          try {
            const origin = typeof window !== "undefined" ? window.location.origin : "";
            qrEntries[reg.registrationId] = await QRCode.toDataURL(
              `${origin}/pass/${encodeURIComponent(reg.registrationId)}`,
              {
                width: 140,
                margin: 1,
                errorCorrectionLevel: "M",
                color: { dark: "#071421", light: "#ffffff" },
              },
            );
          } catch {
            // ignore QR failure
          }
        }
        if (!cancelled) setTaskQrMap(qrEntries);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, user]);

  const jumpToSection = (sectionId: string) => {
    onClose();
    setTimeout(() => {
      const target = document.getElementById(sectionId);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  };

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError(null);
    setFieldErrors({});
    setShowSignupPw(false);
    setShowLoginPw(false);
    setJustCreated(false);
    setCopiedId(false);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setFieldErrors({});
    setShowSignupPw(false);
    setShowLoginPw(false);
    setJustCreated(false);
  };

  const handleCopyMemberId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard unavailable in restricted environments
    }
  };

  const handleProfileUpdate = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setEditStatus(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = (await response.json()) as { user?: UserProfile; error?: string };
      if (!response.ok || !data.user) {
        setError(data.error || "Unable to update profile.");
        return;
      }
      onAuthenticated(data.user);
      setEditingProfile(false);
      setEditForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
      setEditStatus("Profile updated successfully.");
    } catch {
      setError("Network error while updating profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signup),
      });
      const body = (await response.json().catch(() => ({}))) as {
        user?: UserProfile;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !body.user) {
        setFieldErrors(body.fieldErrors ?? {});
        setError(body.error || "Could not create your profile. Please check your details.");
        return;
      }

      setSignup(emptySignup);
      setJustCreated(true);
      onAuthenticated(body.user);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: loginId.trim().toUpperCase(), password: loginPassword }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        user?: UserProfile;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !body.user) {
        setFieldErrors(body.fieldErrors ?? {});
        setError(body.error || "Invalid Sparkverse ID or password.");
        return;
      }

      setLoginId("");
      setLoginPassword("");
      setJustCreated(false);
      onAuthenticated(body.user);
      onClose();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setJustCreated(false);
      onLoggedOut();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const cardProps = user
    ? {
        name: user.fullName,
        role: user.department || "Member Profile",
        location: user.studentId ? `Roll: ${user.studentId}` : "Sparkverse Member",
        idNumber: user.memberId || "SV27001",
        validThru: user.yearOfStudy || "VERIFIED",
        pillars: ["Profile", "Account", "Member"] as [string, string, string],
        site: "sparkverse / account",
      }
    : mode === "register"
      ? {
          name: signup.fullName.trim() || "New Member",
          role: signup.department.trim() || "Create Profile",
          location: signup.studentId.trim() ? `Roll: ${signup.studentId.trim()}` : "Spark Innovation Centre",
          idNumber: "SV27---",
          validThru: signup.yearOfStudy || "MEMBER PASS",
          pillars: ["Profile", "Create", "Access"] as [string, string, string],
          site: "sparkverse / account",
        }
      : {
          name: loginId.trim() ? loginId.trim().toUpperCase() : "Member Login",
          role: "Account Sign In",
          location: "Sparkverse Account",
          idNumber: loginId.trim() ? loginId.trim().toUpperCase() : "SV27---",
          validThru: "MEMBER LOGIN",
          pillars: ["Sign In", "Access", "Profile"] as [string, string, string],
          site: "sparkverse / login",
        };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="auth-backdrop"
          className="auth-backdrop"
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label={user ? "Your Sparkverse profile" : "Create profile or log in"}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="auth-layout" onClick={(event) => event.stopPropagation()}>
            <motion.div
              className="auth-panel"
              data-lenis-prevent
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                className="auth-close"
                aria-label="Close profile dialog"
                onClick={onClose}
              >
                <X size={18} />
              </button>

              {user ? (
                <div className="auth-profile">
                  <div className="auth-profile-head">
                    <span className="auth-avatar" aria-hidden="true">
                      <UserRound size={26} strokeWidth={1.6} />
                    </span>
                    <div>
                      <span className="auth-kicker">
                        {justCreated ? "PROFILE CREATED" : "YOUR PROFILE"}
                      </span>
                      <h2>{user.fullName}</h2>
                      <p>{user.email}</p>
                    </div>
                  </div>

                    <div className="auth-member-id-box">
                      <div>
                        <span>YOUR SPARKVERSE ID (FIXED · USE TO LOG IN)</span>
                        <strong>{user.memberId}</strong>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="auth-copy-btn"
                          onClick={() => handleCopyMemberId(user.memberId)}
                        >
                          {copiedId ? <Check size={14} /> : <Copy size={14} />}
                          {copiedId ? "Copied" : "Copy ID"}
                        </button>
                        <button
                          type="button"
                          className="auth-btn-secondary"
                          style={{ minHeight: "36px", padding: "0 12px", fontSize: "11px" }}
                          onClick={() => {
                            setError(null);
                            setEditStatus(null);
                            setEditingProfile((v) => !v);
                          }}
                        >
                          <Pencil size={13} />
                          <span>{editingProfile ? "Cancel Edit" : "Edit Profile / Password"}</span>
                        </button>
                      </div>
                    </div>

                    {editStatus && (
                      <div
                        style={{
                          padding: "9px 12px",
                          borderRadius: "8px",
                          marginBottom: "12px",
                          fontSize: "0.84rem",
                          fontWeight: 600,
                          color: "var(--mint)",
                          background: "rgba(20, 241, 201, 0.12)",
                          border: "1px solid rgba(20, 241, 201, 0.35)",
                        }}
                      >
                        {editStatus}
                      </div>
                    )}

                    {editingProfile ? (
                      <form className="auth-form" onSubmit={handleProfileUpdate} style={{ marginBottom: "16px" }}>
                        {error && (
                          <div className="auth-error" role="alert">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                          </div>
                        )}
                        <div className="auth-grid-2">
                          <label>
                            Full Name
                            <input
                              type="text"
                              required
                              value={editForm.fullName}
                              onChange={(e) => setEditForm((c) => ({ ...c, fullName: e.target.value }))}
                            />
                          </label>
                          <label>
                            Email Address
                            <input
                              type="email"
                              required
                              value={editForm.email}
                              onChange={(e) => setEditForm((c) => ({ ...c, email: e.target.value }))}
                            />
                          </label>
                          <label>
                            Contact Number
                            <input
                              type="tel"
                              required
                              value={editForm.mobileNumber}
                              onChange={(e) => setEditForm((c) => ({ ...c, mobileNumber: e.target.value }))}
                            />
                          </label>
                          <label>
                            Department
                            <input
                              type="text"
                              required
                              value={editForm.department}
                              onChange={(e) => setEditForm((c) => ({ ...c, department: e.target.value }))}
                            />
                          </label>
                          <label>
                            Roll Number
                            <input
                              type="text"
                              required
                              value={editForm.studentId}
                              onChange={(e) => setEditForm((c) => ({ ...c, studentId: e.target.value }))}
                            />
                          </label>
                          <label>
                            Year of Study
                            <select
                              required
                              value={editForm.yearOfStudy}
                              onChange={(e) => setEditForm((c) => ({ ...c, yearOfStudy: e.target.value }))}
                            >
                              {SIGNUP_YEARS.map((y) => (
                                <option key={y} value={y}>{y}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Current Password (for password change)
                            <input
                              type="password"
                              placeholder="Leave blank to keep password"
                              value={editForm.currentPassword}
                              onChange={(e) => setEditForm((c) => ({ ...c, currentPassword: e.target.value }))}
                            />
                          </label>
                          <label>
                            New Password (optional)
                            <input
                              type="password"
                              placeholder="At least 6 characters"
                              value={editForm.newPassword}
                              onChange={(e) => setEditForm((c) => ({ ...c, newPassword: e.target.value }))}
                            />
                          </label>
                        </div>
                        <button type="submit" className="auth-btn-primary auth-submit" disabled={submitting}>
                          {submitting ? <Loader2 size={15} className="auth-spin" /> : <Save size={15} />}
                          <span>{submitting ? "Saving..." : "Save Profile & Password"}</span>
                        </button>
                      </form>
                    ) : null}

                  <dl className="auth-profile-details">
                    <div>
                      <dt>Department</dt>
                      <dd>{user.department}</dd>
                    </div>
                    <div>
                      <dt>Roll Number</dt>
                      <dd>{user.studentId}</dd>
                    </div>
                    <div>
                      <dt>Year of Study</dt>
                      <dd>{user.yearOfStudy}</dd>
                    </div>
                    {user.collegeName && (
                      <div>
                        <dt>College / Institution</dt>
                        <dd>{user.collegeName}</dd>
                      </div>
                    )}
                    {user.mobileNumber && (
                      <div>
                        <dt>Mobile Number</dt>
                        <dd>{user.mobileNumber}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="auth-tasks-box">
                    <div className="auth-tasks-head">
                      <strong>Registered Events &amp; Task QRs ({myRegs.length})</strong>
                    </div>

                    {myRegs.length === 0 ? (
                      <p className="auth-tasks-empty">
                        No track tasks registered yet. Explore the Movement &amp; Choose Your Track below to register and generate your task QR.
                      </p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {myRegs.map((reg) => (
                          <div key={reg.registrationId} className="auth-task-card">
                            <div style={{ minWidth: 0 }}>
                              <strong className="auth-task-title">{reg.trackTitle}</strong>
                              <span className="auth-task-id">
                                Spark ID: {user.memberId} · Task ID: {reg.registrationId}
                              </span>
                              <span className="auth-task-mode">
                                {reg.participationType === "team"
                                  ? `Team Participation (${reg.teamSize} teammates${reg.teamName ? ` · Team: ${reg.teamName}` : ""})`
                                  : "Individual Participation (1 participant)"}
                              </span>
                              {reg.teamMembers && (
                                <span className="auth-task-mode">
                                  Teammates: {reg.teamMembers}
                                </span>
                              )}
                            </div>
                            {taskQrMap[reg.registrationId] && (
                              <img
                                src={taskQrMap[reg.registrationId]}
                                alt={`Task QR for ${reg.trackTitle}`}
                                style={{
                                  width: "64px",
                                  height: "64px",
                                  borderRadius: "6px",
                                  background: "#ffffff",
                                  padding: "3px",
                                  flexShrink: 0,
                                }}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "10px",
                      marginTop: "14px",
                    }}
                  >
                    <button
                      type="button"
                      className="auth-btn-secondary"
                      onClick={() => jumpToSection("about")}
                    >
                      <Sparkles size={14} />
                      <span>Movement Behind Ideas</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="auth-btn-primary"
                      onClick={() => jumpToSection("tracks")}
                    >
                      <Compass size={14} />
                      <span>Choose Your Track</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  <div className="auth-profile-actions">
                    <button
                      type="button"
                      className="auth-btn-secondary"
                      onClick={handleLogout}
                      disabled={submitting}
                    >
                      {submitting ? <Loader2 size={15} className="auth-spin" /> : <LogOut size={15} />}
                      Log Out
                    </button>
                    <button type="button" className="auth-btn-primary" onClick={onClose}>
                      Continue to Website
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="auth-head">
                    <span className="auth-kicker">SPARKVERSE ACCOUNT</span>
                    <h2>{mode === "register" ? "Create Your Profile" : "Log In to Sparkverse"}</h2>
                    <p>
                      {mode === "register"
                        ? "Create your personal profile to receive your unique Sparkverse ID (starting with SV27001)."
                        : "Sign in using your Sparkverse ID (e.g. SV27001) and password."}
                    </p>
                  </div>

                  <div className="auth-tabs" role="tablist" aria-label="Account options">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "register"}
                      className={mode === "register" ? "is-active" : ""}
                      onClick={() => switchMode("register")}
                    >
                      Create Profile
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "login"}
                      className={mode === "login" ? "is-active" : ""}
                      onClick={() => switchMode("login")}
                    >
                      Log In
                    </button>
                  </div>

                  {error && (
                    <div className="auth-error" role="alert">
                      <AlertCircle size={16} aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  )}

                  {mode === "register" ? (
                    <form className="auth-form" onSubmit={handleSignup} noValidate>
                      <div className="auth-grid-2">
                        <label>
                          Full Name
                          <input
                            type="text"
                            autoComplete="name"
                            required
                            placeholder="Your full name"
                            value={signup.fullName}
                            onChange={(e) => setSignup((c) => ({ ...c, fullName: e.target.value }))}
                          />
                          {fieldErrors.fullName && <small className="auth-field-err">{fieldErrors.fullName}</small>}
                        </label>
                        <label>
                          Email Address
                          <input
                            type="email"
                            autoComplete="email"
                            required
                            placeholder="you@college.edu"
                            value={signup.email}
                            onChange={(e) => setSignup((c) => ({ ...c, email: e.target.value }))}
                          />
                          {fieldErrors.email && <small className="auth-field-err">{fieldErrors.email}</small>}
                        </label>
                        <label>
                          Password
                          <div className="auth-pw-wrap">
                            <input
                              type={showSignupPw ? "text" : "password"}
                              autoComplete="new-password"
                              required
                              placeholder="At least 6 characters"
                              value={signup.password}
                              onChange={(e) => setSignup((c) => ({ ...c, password: e.target.value }))}
                            />
                            <button
                              type="button"
                              className="auth-pw-toggle"
                              aria-label={showSignupPw ? "Hide password" : "Show password"}
                              onClick={() => setShowSignupPw((v) => !v)}
                            >
                              {showSignupPw ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                          {fieldErrors.password && <small className="auth-field-err">{fieldErrors.password}</small>}
                        </label>
                        <label>
                          Contact Number *
                          <input
                            type="tel"
                            autoComplete="tel"
                            required
                            placeholder="10-digit mobile number"
                            value={signup.mobileNumber}
                            onChange={(e) => setSignup((c) => ({ ...c, mobileNumber: e.target.value }))}
                          />
                          {fieldErrors.mobileNumber && <small className="auth-field-err">{fieldErrors.mobileNumber}</small>}
                        </label>
                        <label>
                          Department
                          <input
                            type="text"
                            required
                            placeholder="e.g. Computer Science"
                            value={signup.department}
                            onChange={(e) => setSignup((c) => ({ ...c, department: e.target.value }))}
                          />
                          {fieldErrors.department && <small className="auth-field-err">{fieldErrors.department}</small>}
                        </label>
                        <label>
                          Roll Number
                          <input
                            type="text"
                            required
                            placeholder="Enter your roll number"
                            value={signup.studentId}
                            onChange={(e) => setSignup((c) => ({ ...c, studentId: e.target.value }))}
                          />
                          {fieldErrors.studentId && <small className="auth-field-err">{fieldErrors.studentId}</small>}
                        </label>
                        <label>
                          Year of Study
                          <select
                            required
                            value={signup.yearOfStudy}
                            onChange={(e) => setSignup((c) => ({ ...c, yearOfStudy: e.target.value }))}
                          >
                            <option value="" disabled>Select year</option>
                            {SIGNUP_YEARS.map((y) => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                          {fieldErrors.yearOfStudy && <small className="auth-field-err">{fieldErrors.yearOfStudy}</small>}
                        </label>
                      </div>
                      <button type="submit" className="auth-btn-primary auth-submit" disabled={submitting}>
                        {submitting ? <Loader2 size={16} className="auth-spin" /> : null}
                        {submitting ? "Creating Profile..." : "Create Profile"}
                      </button>
                      <p className="auth-switch-hint">
                        Already have a Sparkverse ID?{" "}
                        <button type="button" onClick={() => switchMode("login")}>
                          Log In
                        </button>
                      </p>
                    </form>
                  ) : (
                    <form className="auth-form" onSubmit={handleLogin} noValidate>
                      <label>
                        Sparkverse ID
                        <input
                          type="text"
                          autoComplete="username"
                          required
                          placeholder="SV27001"
                          value={loginId}
                          onChange={(e) => setLoginId(e.target.value.toUpperCase())}
                        />
                        {fieldErrors.memberId && <small className="auth-field-err">{fieldErrors.memberId}</small>}
                      </label>
                      <label>
                        Password
                        <div className="auth-pw-wrap">
                          <input
                            type={showLoginPw ? "text" : "password"}
                            autoComplete="current-password"
                            required
                            placeholder="Enter your password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                          />
                          <button
                            type="button"
                            className="auth-pw-toggle"
                            aria-label={showLoginPw ? "Hide password" : "Show password"}
                            onClick={() => setShowLoginPw((v) => !v)}
                          >
                            {showLoginPw ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                        {fieldErrors.password && <small className="auth-field-err">{fieldErrors.password}</small>}
                      </label>
                      <button type="submit" className="auth-btn-primary auth-submit" disabled={submitting}>
                        {submitting ? <Loader2 size={16} className="auth-spin" /> : null}
                        {submitting ? "Logging In..." : "Log In"}
                      </button>
                      <p className="auth-switch-hint">
                        New to Sparkverse?{" "}
                        <button type="button" onClick={() => switchMode("register")}>
                          Create a profile
                        </button>
                      </p>
                    </form>
                  )}
                </div>
              )}
            </motion.div>

            <div className="auth-lanyard-slot">
              <IDCardLanyard
                inline
                name={cardProps.name}
                role={cardProps.role}
                brand="SPARKVERSE"
                brandTagline="Spark Innovation Centre"
                pillars={cardProps.pillars}
                location={cardProps.location}
                idNumber={cardProps.idNumber}
                qrValue={
                  user
                    ? `${typeof window !== "undefined" ? window.location.origin : ""}/pass/${encodeURIComponent(user.memberId)}`
                    : `SPARKVERSE:PREVIEW:${cardProps.name}:${cardProps.idNumber}`
                }
                validThru={cardProps.validThru}
                site={cardProps.site}
                anchorX="50%"
                anchorY={6}
                zIndex={10}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
