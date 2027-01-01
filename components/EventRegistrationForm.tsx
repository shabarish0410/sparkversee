"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Loader2,
  Printer,
  Send,
  User,
  Users,
} from "lucide-react";
import type { UserProfile } from "@/components/AuthModal";
import { portalTracks, yearOptions } from "@/data/tracks";
import type { RegistrationFormContent } from "@/lib/cms";
import {
  validateRegistrationInput,
  type ParticipationType,
  type RegistrationPayload,
} from "@/lib/registration-validation";

const REGISTRATION_DEADLINE = "To be announced";
const MULTI_TRACK_POLICY =
  "Official policy on registering for one vs. multiple tracks is to be confirmed by organisers. Currently select one primary track below.";
const TEAM_POLICY_NOTE =
  "Individual and team options are available on this form. Final team-size limits and cross-department rules will be confirmed by organisers.";

type ConfirmedRegistration = {
  registrationId: string;
  fullName: string;
  email: string;
  collegeName: string;
  trackId: string;
  trackTitle: string;
  participationType: ParticipationType;
  teamSize: number;
  teamName: string | null;
  submittedAt: string;
};

const emptyForm: RegistrationPayload = {
  fullName: "",
  collegeName: "",
  department: "",
  yearOfStudy: "",
  studentId: "",
  email: "",
  mobileNumber: "",
  trackId: "",
  participationType: "individual",
  teamSize: 2,
  teamName: "",
  teamMembers: "",
  previousExperience: "",
  relevantSkills: "",
  motivation: "",
  additionalInfo: "",
  acceptedTerms: false,
  declarationAccurate: false,
};

export type RegistrationPreview = {
  fullName: string;
  collegeName: string;
  registrationId: string;
};

export default function EventRegistrationForm({
  selectedTrackId,
  onTrackChange,
  initialProfile,
  onPreviewChange,
  registrationContent,
}: {
  selectedTrackId: string;
  onTrackChange: (trackId: string) => void;
  initialProfile?: UserProfile | null;
  onPreviewChange?: (preview: RegistrationPreview) => void;
  registrationContent?: RegistrationFormContent;
}) {
  const formId = useId();
  const [form, setForm] = useState<RegistrationPayload>({
    ...emptyForm,
    trackId: selectedTrackId,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmedRegistration | null>(null);
  const [taskQrDataUrl, setTaskQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!confirmation) {
      setTaskQrDataUrl("");
      return;
    }
    let cancelled = false;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    QRCode.toDataURL(`${origin}/pass/${encodeURIComponent(confirmation.registrationId)}`, {
      width: 160,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#071421", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setTaskQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [confirmation]);

  const handleQuickRegister = async () => {
    if (!initialProfile || !activeTrack) return;
    setSubmitError(null);
    setFieldErrors({});
    if (form.participationType === "team") {
      const size = Number(form.teamSize ?? 0);
      if (!Number.isFinite(size) || size < 2 || size > 10) {
        setFieldErrors({ teamSize: "Enter number of teammates (2 to 10)." });
        return;
      }
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quickRegister: true,
          fullName: initialProfile.fullName,
          collegeName: initialProfile.collegeName || form.collegeName || "Spark Innovation Centre",
          department: initialProfile.department,
          yearOfStudy: initialProfile.yearOfStudy,
          studentId: initialProfile.studentId,
          email: initialProfile.email,
          mobileNumber: initialProfile.mobileNumber || form.mobileNumber || "0000000000",
          trackId: activeTrack.id,
          participationType: form.participationType,
          teamSize: form.participationType === "team" ? Number(form.teamSize ?? 2) : 1,
          teamName: form.teamName,
          teamMembers: form.teamMembers,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        fieldErrors?: Record<string, string>;
        registration?: ConfirmedRegistration;
      };
      if (!res.ok || !data.registration) {
        setFieldErrors(data.fieldErrors ?? {});
        setSubmitError(data.error ?? "Could not complete registration.");
        return;
      }
      setConfirmation(data.registration);
      requestAnimationFrame(() => {
        confirmationRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setSubmitError("Could not reach the registration server.");
    } finally {
      setIsSubmitting(false);
    }
  };
  const confirmationRef = useRef<HTMLDivElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const prefilledUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedTrackId) return;
    setForm((current) => ({ ...current, trackId: selectedTrackId }));
    setFieldErrors((current) => {
      if (!current.trackId) return current;
      const next = { ...current };
      delete next.trackId;
      return next;
    });
  }, [selectedTrackId]);

  useEffect(() => {
    if (!onPreviewChange) return;
    onPreviewChange({
      fullName: confirmation?.fullName ?? form.fullName,
      collegeName: confirmation?.collegeName ?? form.collegeName,
      registrationId: confirmation?.registrationId ?? "",
    });
  }, [form.fullName, form.collegeName, confirmation, onPreviewChange]);

  useEffect(() => {
    if (!initialProfile || prefilledUserRef.current === initialProfile.userId) return;
    prefilledUserRef.current = initialProfile.userId;
    setForm((current) => ({
      ...current,
      fullName: current.fullName || initialProfile.fullName,
      collegeName: current.collegeName || initialProfile.collegeName,
      department: current.department || initialProfile.department,
      yearOfStudy: current.yearOfStudy || initialProfile.yearOfStudy,
      studentId: current.studentId || initialProfile.studentId,
      email: current.email || initialProfile.email,
      mobileNumber: current.mobileNumber || initialProfile.mobileNumber,
    }));
  }, [initialProfile]);

  const activeTrack = portalTracks.find((track) => track.id === form.trackId);

  const setField = <K extends keyof RegistrationPayload>(field: K, value: RegistrationPayload[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    if (submitError) setSubmitError(null);
  };

  const focusFirstError = (errors: Record<string, string>) => {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;
    requestAnimationFrame(() => {
      const target = document.getElementById(`${formId}-${firstKey}`);
      if (target) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        errorBannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateRegistrationInput(form);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitError("Please review and correct the highlighted fields before submitting.");
      focusFirstError(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      } & Partial<ConfirmedRegistration>;

      if (!response.ok) {
        const nextFieldErrors = body.fieldErrors ?? {};
        if (Object.keys(nextFieldErrors).length > 0) {
          setFieldErrors(nextFieldErrors);
          focusFirstError(nextFieldErrors);
        }
        setSubmitError(
          body.error ||
            "Your registration could not be submitted. Please check your details and try again.",
        );
        return;
      }

      if (!body.registrationId) {
        setSubmitError("Unexpected response from server. Please try again.");
        return;
      }

      setConfirmation({
        registrationId: body.registrationId,
        fullName: body.fullName ?? form.fullName,
        email: body.email ?? form.email,
        collegeName: body.collegeName ?? form.collegeName,
        trackId: body.trackId ?? form.trackId,
        trackTitle: body.trackTitle ?? activeTrack?.title ?? form.trackId,
        participationType: body.participationType ?? form.participationType,
        teamSize:
          body.teamSize ??
          (form.participationType === "team" ? Number(form.teamSize ?? 2) : 1),
        teamName: body.teamName ?? null,
        submittedAt: body.submittedAt ?? new Date().toISOString(),
      });

      requestAnimationFrame(() => {
        confirmationRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setSubmitError(
        "Could not reach the registration server. Please check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyId = async () => {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.registrationId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleStartAnother = () => {
    setConfirmation(null);
    prefilledUserRef.current = null;
    setForm({ ...emptyForm, trackId: "" });
    onTrackChange("");
    setFieldErrors({});
    setSubmitError(null);
  };

  if (confirmation) {
    const formattedDate = new Date(confirmation.submittedAt).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    return (
      <div ref={confirmationRef} className="portal-confirmation" role="status" aria-live="polite">
        <div className="portal-confirmation-header">
          <span className="portal-confirmation-icon" aria-hidden="true">
            <CheckCircle2 size={30} strokeWidth={1.8} />
          </span>
          <div>
            <span className="portal-kicker-inline">REGISTRATION CONFIRMED</span>
            <h3>Your registration has been recorded.</h3>
            <p>
              Keep your Registration ID below for future reference and event check-in once schedules are announced.
            </p>
          </div>
        </div>

        <div className="portal-id-banner">
          <div>
            <span className="portal-id-label">UNIQUE REGISTRATION ID</span>
            <strong className="portal-id-value">{confirmation.registrationId}</strong>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {taskQrDataUrl && (
              <img
                src={taskQrDataUrl}
                alt={`Task QR for ${confirmation.registrationId}`}
                style={{
                  width: "76px",
                  height: "76px",
                  borderRadius: "8px",
                  background: "#ffffff",
                  padding: "4px",
                  border: "1px solid rgba(0, 157, 255, 0.35)",
                }}
              />
            )}
            <button type="button" className="portal-btn portal-btn-outline" onClick={handleCopyId}>
              {copied ? <ClipboardCheck size={16} /> : <Copy size={16} />}
              {copied ? "Copied" : "Copy ID"}
            </button>
          </div>
        </div>

        <dl className="portal-receipt-grid">
          <div>
            <dt>Participant Name</dt>
            <dd>{confirmation.fullName}</dd>
          </div>
          <div>
            <dt>Email Address</dt>
            <dd>{confirmation.email}</dd>
          </div>
          <div>
            <dt>College / Institution</dt>
            <dd>{confirmation.collegeName}</dd>
          </div>
          <div>
            <dt>Selected Track</dt>
            <dd>{confirmation.trackTitle}</dd>
          </div>
          <div>
            <dt>Participation Type</dt>
            <dd>
              {confirmation.participationType === "team"
                ? `Team (${confirmation.teamSize} teammates${confirmation.teamName ? ` — ${confirmation.teamName}` : ""})`
                : "Individual"}
            </dd>
          </div>
          <div>
            <dt>Recorded At</dt>
            <dd>{formattedDate}</dd>
          </div>
        </dl>

        <p className="portal-confirmation-note">
          Official event date, timings, venue details, and round instructions will be communicated once confirmed by Spark Innovation Centre.
        </p>

        <div className="portal-confirmation-actions">
          <button type="button" className="portal-btn portal-btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print Confirmation
          </button>
          <button type="button" className="portal-btn portal-btn-outline" onClick={handleStartAnother}>
            Register Another Participant
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="portal-form" onSubmit={handleSubmit} noValidate>
      <div className="portal-form-meta">
        <span>{registrationContent?.notice || <>Fields marked <b className="portal-req">*</b> are required.</>}</span>
        <span>Registration deadline: <strong>{registrationContent?.deadlineLabel || REGISTRATION_DEADLINE}</strong></span>
      </div>

      {initialProfile && activeTrack && (
        <div
          style={{
            padding: "16px 18px",
            borderRadius: "12px",
            border: "1px solid rgba(0, 157, 255, 0.35)",
            background: "rgba(0, 157, 255, 0.08)",
            marginBottom: "18px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <div>
              <strong style={{ display: "block", fontSize: "0.95rem" }}>
                Signed in as {initialProfile.fullName} ({initialProfile.memberId})
              </strong>
              <span style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                {form.participationType === "individual"
                  ? `Auto-register instantly for ${activeTrack.title} as Individual and generate your Task QR.`
                  : `Enter number of teammates below (no extra IDs created) and register your team for ${activeTrack.title}.`}
              </span>
            </div>
            <button
              type="button"
              className="portal-btn portal-btn-primary"
              disabled={isSubmitting}
              onClick={handleQuickRegister}
            >
              {isSubmitting ? <Loader2 size={15} className="portal-spin" /> : <Send size={15} />}
              <span>
                {form.participationType === "individual"
                  ? "Auto-Register (Individual)"
                  : "Register Team Now"}
              </span>
            </button>
          </div>
        </div>
      )}

      {submitError && (
        <div ref={errorBannerRef} className="portal-alert portal-alert-error" role="alert" aria-live="assertive">
          <AlertCircle size={18} aria-hidden="true" />
          <div>
            <strong>Submission needs attention</strong>
            <p>{submitError}</p>
          </div>
        </div>
      )}

      <fieldset className="portal-fieldset">
        <legend className="sr-only">Section A: Personal Information</legend>
        <div className="portal-fieldset-head" aria-hidden="true">
          <span className="portal-section-badge">A</span>
          <div>
            <strong>Personal Information</strong>
            <small>
              {initialProfile
                ? `Pre-filled from your signed-in profile (${initialProfile.email}).`
                : "Basic academic and contact details for official event communication."}
            </small>
          </div>
        </div>

        <div className="portal-grid-2">
          <div className="portal-field">
            <label htmlFor={`${formId}-fullName`}>Full Name <span className="portal-req" aria-hidden="true">*</span></label>
            <input id={`${formId}-fullName`} name="fullName" type="text" autoComplete="name" required aria-invalid={Boolean(fieldErrors.fullName)} placeholder="Enter your full name" value={form.fullName} onChange={(e) => setField("fullName", e.target.value)} />
            {fieldErrors.fullName && <span className="portal-field-error">{fieldErrors.fullName}</span>}
          </div>
          <div className="portal-field">
            <label htmlFor={`${formId}-department`}>Department / Branch <span className="portal-req" aria-hidden="true">*</span></label>
            <input id={`${formId}-department`} name="department" type="text" required aria-invalid={Boolean(fieldErrors.department)} placeholder="e.g. Computer Science, ECE, Management" value={form.department} onChange={(e) => setField("department", e.target.value)} />
            {fieldErrors.department && <span className="portal-field-error">{fieldErrors.department}</span>}
          </div>
          <div className="portal-field">
            <label htmlFor={`${formId}-yearOfStudy`}>Year of Study <span className="portal-req" aria-hidden="true">*</span></label>
            <select id={`${formId}-yearOfStudy`} name="yearOfStudy" required aria-invalid={Boolean(fieldErrors.yearOfStudy)} value={form.yearOfStudy} onChange={(e) => setField("yearOfStudy", e.target.value)}>
              <option value="" disabled>Select year of study</option>
              {yearOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {fieldErrors.yearOfStudy && <span className="portal-field-error">{fieldErrors.yearOfStudy}</span>}
          </div>
          <div className="portal-field">
            <label htmlFor={`${formId}-studentId`}>Roll Number / Student ID <span className="portal-req" aria-hidden="true">*</span></label>
            <input id={`${formId}-studentId`} name="studentId" type="text" required aria-invalid={Boolean(fieldErrors.studentId)} placeholder="Official roll number or student ID" value={form.studentId} onChange={(e) => setField("studentId", e.target.value)} />
            {fieldErrors.studentId && <span className="portal-field-error">{fieldErrors.studentId}</span>}
          </div>
          <div className="portal-field">
            <label htmlFor={`${formId}-email`}>Email Address <span className="portal-req" aria-hidden="true">*</span></label>
            <input id={`${formId}-email`} name="email" type="email" autoComplete="email" required aria-invalid={Boolean(fieldErrors.email)} placeholder="you@college.edu" value={form.email} onChange={(e) => setField("email", e.target.value)} />
            {fieldErrors.email && <span className="portal-field-error">{fieldErrors.email}</span>}
          </div>
          <div className="portal-field portal-field-span">
            <label htmlFor={`${formId}-mobileNumber`}>Mobile Number <span className="portal-req" aria-hidden="true">*</span></label>
            <input id={`${formId}-mobileNumber`} name="mobileNumber" type="tel" inputMode="tel" autoComplete="tel" required aria-invalid={Boolean(fieldErrors.mobileNumber)} placeholder="10-digit mobile number (country code optional)" value={form.mobileNumber} onChange={(e) => setField("mobileNumber", e.target.value)} />
            {fieldErrors.mobileNumber && <span className="portal-field-error">{fieldErrors.mobileNumber}</span>}
          </div>
        </div>
      </fieldset>

      <fieldset className="portal-fieldset">
        <legend className="sr-only">Section B: Track Selection</legend>
        <div className="portal-fieldset-head">
          <span className="portal-section-badge" aria-hidden="true">B</span>
          <div>
            <strong>Track Selection</strong>
            <small>{MULTI_TRACK_POLICY}</small>
          </div>
        </div>

        <div id={`${formId}-trackId`} tabIndex={-1} className="portal-track-radio-grid" role="radiogroup" aria-label="Preferred event track" aria-invalid={Boolean(fieldErrors.trackId)}>
          {portalTracks.map((track) => {
            const Icon = track.icon;
            const checked = form.trackId === track.id;
            return (
              <label key={track.id} className={`portal-track-radio${checked ? " is-selected" : ""}`}>
                <input type="radio" name="trackId" value={track.id} checked={checked} onChange={() => { setField("trackId", track.id); onTrackChange(track.id); }} />
                <span className="portal-track-radio-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.6} /></span>
                <span className="portal-track-radio-body">
                  <small>{track.label}</small>
                  <strong>{track.title}</strong>
                </span>
                <span className="portal-track-radio-check" aria-hidden="true">{checked ? <Check size={14} strokeWidth={2.5} /> : null}</span>
              </label>
            );
          })}
        </div>
        {fieldErrors.trackId && <span className="portal-field-error">{fieldErrors.trackId}</span>}

        {activeTrack && (
          <div className="portal-selected-track-box">
            <div>
              <span className="portal-selected-track-label">SELECTED TRACK</span>
              <h4>{activeTrack.title}</h4>
              <p>{activeTrack.description}</p>
              <small className="portal-policy-hint">{activeTrack.teamPolicy}</small>
            </div>
          </div>
        )}

        <div className="portal-participation-block">
          <span className="portal-sublabel">Participation Type <span className="portal-req" aria-hidden="true">*</span></span>
          <p className="portal-help-text">{TEAM_POLICY_NOTE}</p>
          <div className="portal-mode-toggle" role="radiogroup" aria-label="Participation mode">
            <label className={`portal-mode-option${form.participationType === "individual" ? " is-selected" : ""}`}>
              <input type="radio" name="participationType" value="individual" checked={form.participationType === "individual"} onChange={() => setField("participationType", "individual")} />
              <User size={16} aria-hidden="true" />
              <span>Individual</span>
            </label>
            <label className={`portal-mode-option${form.participationType === "team" ? " is-selected" : ""}`}>
              <input type="radio" name="participationType" value="team" checked={form.participationType === "team"} onChange={() => setField("participationType", "team")} />
              <Users size={16} aria-hidden="true" />
              <span>Team</span>
            </label>
          </div>
          {fieldErrors.participationType && <span className="portal-field-error">{fieldErrors.participationType}</span>}
        </div>

        {form.participationType === "team" && (
          <div className="portal-grid-2 portal-team-fields">
            <div className="portal-field">
              <label htmlFor={`${formId}-teamSize`}>Number of Teammates <span className="portal-req" aria-hidden="true">*</span></label>
              <input
                id={`${formId}-teamSize`}
                name="teamSize"
                type="number"
                min={2}
                max={10}
                required
                aria-invalid={Boolean(fieldErrors.teamSize)}
                value={form.teamSize ?? 2}
                onChange={(e) => setForm((c) => ({ ...c, teamSize: Number(e.target.value) || 2 }))}
              />
              {fieldErrors.teamSize && <span className="portal-field-error">{fieldErrors.teamSize}</span>}
            </div>
            <div className="portal-field">
              <label htmlFor={`${formId}-teamName`}>Team Name <span className="portal-req" aria-hidden="true">*</span></label>
              <input id={`${formId}-teamName`} name="teamName" type="text" required aria-invalid={Boolean(fieldErrors.teamName)} placeholder="Enter your team name" value={form.teamName} onChange={(e) => setField("teamName", e.target.value)} />
              {fieldErrors.teamName && <span className="portal-field-error">{fieldErrors.teamName}</span>}
            </div>
            <div className="portal-field portal-field-span">
              <label htmlFor={`${formId}-teamMembers`}>Team Members (Optional names — no extra IDs generated)</label>
              <textarea id={`${formId}-teamMembers`} name="teamMembers" rows={2} aria-invalid={Boolean(fieldErrors.teamMembers)} placeholder="List member names (comma or line separated)" value={form.teamMembers} onChange={(e) => setField("teamMembers", e.target.value)} />
              {fieldErrors.teamMembers && <span className="portal-field-error">{fieldErrors.teamMembers}</span>}
            </div>
          </div>
        )}
      </fieldset>

      <fieldset className="portal-fieldset">
        <legend className="sr-only">Section C: Review and Confirmation</legend>
        <div className="portal-fieldset-head" aria-hidden="true">
          <span className="portal-section-badge">C</span>
          <div>
            <strong>Review &amp; Submit</strong>
            <small>Verify your details before submitting your official registration.</small>
          </div>
        </div>

        <dl className="portal-review-summary">
          <div><dt>Full Name</dt><dd>{form.fullName || "—"}</dd></div>
          <div><dt>Department / Year</dt><dd>{[form.department, form.yearOfStudy].filter(Boolean).join(" · ") || "—"}</dd></div>
          <div><dt>Roll No. / Student ID</dt><dd>{form.studentId || "—"}</dd></div>
          <div><dt>Email / Mobile</dt><dd>{[form.email, form.mobileNumber].filter(Boolean).join(" · ") || "—"}</dd></div>
          <div><dt>Track &amp; Mode</dt><dd>{activeTrack ? `${activeTrack.title} (${form.participationType})` : "Not selected yet"}</dd></div>
        </dl>

        <div className="portal-submit-row">
          <p className="portal-submit-note">
            {registrationContent?.participationPolicy ||
              "Submissions are stored securely in the event registration database and assigned a unique Registration ID."}
          </p>
          <button type="submit" className="portal-btn portal-btn-primary portal-btn-submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <><Loader2 size={17} className="portal-spin" aria-hidden="true" /> Submitting Registration...</>
            ) : (
              <><Send size={16} aria-hidden="true" /> {registrationContent?.submitLabel || "Submit Registration"}</>
            )}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
