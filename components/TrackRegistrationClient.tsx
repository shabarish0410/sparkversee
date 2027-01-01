"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Sparkles } from "lucide-react";
import AuthModal, { type UserProfile } from "@/components/AuthModal";
import EventRegistrationForm, { type RegistrationPreview } from "@/components/EventRegistrationForm";
import ThemeToggle from "@/components/ThemeToggle";
import { IDCardLanyard } from "@/components/ui/id-card-lanyard";
import { tracks } from "@/data/tracks";
import { mergeTrackWithOverride, type RegistrationFormContent, type TracksSectionContent } from "@/lib/cms";

export default function TrackRegistrationClient({
  registrationContent,
  tracksContent,
}: {
  registrationContent?: RegistrationFormContent;
  tracksContent?: TracksSectionContent;
}) {
  const resolvedTracks = tracks.map((track) => {
    const override = tracksContent?.items?.find((item) => item.id === track.id);
    return mergeTrackWithOverride(track, override);
  });
  const [selectedTrackId, setSelectedTrackId] = useState("");
  const [isCompact, setIsCompact] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [preview, setPreview] = useState<RegistrationPreview>({
    fullName: "",
    collegeName: "",
    registrationId: "",
  });

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("track");
    if (param && tracks.some((track) => track.id === param)) {
      setSelectedTrackId(param);
    }
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: UserProfile | null }) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1020px)");
    const sync = () => setIsCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const handlePreviewChange = useCallback((next: RegistrationPreview) => {
    setPreview(next);
  }, []);

  const currentTrack = resolvedTracks.find((t) => t.id === selectedTrackId);

  const passProps = {
    name: preview.fullName.trim() || "Event Participant",
    role: currentTrack?.title ?? "Select a Track",
    brand: "SPARKVERSE",
    brandTagline: "Spark Innovation Centre",
    pillars: ["Innovate", "Build", "Launch"] as [string, string, string],
    location: preview.collegeName.trim() || "Spark Innovation Centre",
    idNumber: preview.registrationId || "PENDING",
    qrValue: preview.registrationId
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/pass/${encodeURIComponent(preview.registrationId)}`
      : `SPARKVERSE:PREVIEW:${preview.fullName.trim() || "PARTICIPANT"}:${selectedTrackId || "TRACK"}`,
    validThru: "EVENT PASS",
    site: "sparkverse / pass",
  };

  return (
    <div className="reg-page-shell">
      <header className="reg-page-header">
        <div className="reg-page-header-inner">
          <Link href={currentTrack ? `/tracks/${currentTrack.id}` : "/#tracks"} className="reg-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{currentTrack ? `Back to ${currentTrack.title}` : "Back to Tracks"}</span>
          </Link>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
            <Link href="/" className="reg-brand" aria-label="Sparkverse home">
              <span className="brand-mark" aria-hidden="true">
                <img src="/sparkverse-mark.png" alt="" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
              </span>
              <span className="wordmark-text">
                SPARK<span>VERSE</span>
              </span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {!isCompact && (
        <IDCardLanyard
          {...passProps}
          anchorX="calc(100% - 144px)"
          anchorY={74}
          zIndex={50}
        />
      )}

      <main className="reg-page-main">
        <div className="reg-page-container">
          <div className="reg-page-head">
            <div className="section-label reg-page-label">
              <span className="label-rule" />
              <span>{registrationContent?.kicker || "EVENT TRACK REGISTRATION"}</span>
            </div>
            <h1>
              {currentTrack ? (
                <>Register for <span>{currentTrack.title}.</span></>
              ) : (
                <>{registrationContent?.heading || "Event Track"} <span>{registrationContent?.headingAccent || "Registration."}</span></>
              )}
            </h1>
            <p>
              {registrationContent?.subheading ||
                "Complete the event registration form below to submit your entry and receive your unique Registration ID."}
            </p>
          </div>

          {authLoaded && !user ? (
            <div
              style={{
                padding: "28px",
                borderRadius: "14px",
                background: "var(--surface)",
                textAlign: "center",
              }}
            >
              <h2 style={{ margin: "0 0 8px", fontSize: "1.35rem" }}>
                Sign Up or Log In to Register
              </h2>
              <p style={{ margin: "0 0 18px", color: "var(--muted)", fontSize: "0.94rem" }}>
                Please create your Sparkverse student profile or log in with your Sparkverse ID (`SV27...`) before registering for a track.
              </p>
              <button
                type="button"
                className="auth-btn-primary"
                onClick={() => setAuthModalOpen(true)}
              >
                Sign Up / Log In
              </button>
            </div>
          ) : (
            <EventRegistrationForm
              selectedTrackId={selectedTrackId}
              onTrackChange={setSelectedTrackId}
              initialProfile={user}
              registrationContent={registrationContent}
              onPreviewChange={handlePreviewChange}
            />
          )}

          <AuthModal
            open={authModalOpen}
            initialMode="register"
            onClose={() => setAuthModalOpen(false)}
            user={user}
            onAuthenticated={(profile) => {
              setUser(profile);
              setAuthModalOpen(false);
            }}
            onLoggedOut={() => setUser(null)}
          />

          {isCompact && (
            <section className="reg-mobile-lanyard" aria-label="Your live event pass">
              <div className="reg-mobile-lanyard-head">
                <span>LIVE EVENT PASS</span>
                <h2>Your Sparkverse ID Card</h2>
                <p>Updates live as you enter your details. Drag to swing or tap to flip.</p>
              </div>
              <IDCardLanyard
                inline
                {...passProps}
                anchorX="50%"
                anchorY={6}
                zIndex={10}
              />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
