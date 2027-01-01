import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Mail,
  Phone,
  Scale,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import QuickTrackRegisterButton from "@/components/QuickTrackRegisterButton";
import ThemeToggle from "@/components/ThemeToggle";
import { tracks } from "@/data/tracks";
import { mergeTrackWithOverride } from "@/lib/cms";
import { getSiteContent, listCoordinators } from "@/lib/db";
import "./track-page.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trackId: string }>;
}): Promise<Metadata> {
  const { trackId } = await params;
  const rawTrack = tracks.find((t) => t.id === trackId);
  if (!rawTrack) {
    return { title: "Track Not Found — SPARKVERSE" };
  }
  const siteContent = getSiteContent();
  const override = siteContent.tracks.items.find((item) => item.id === trackId);
  const track = mergeTrackWithOverride(rawTrack, override);
  return {
    title: `${track.title} — SPARKVERSE`,
    description: `${track.description} Explore guidelines, rules and regulations, coordinators, and registration for ${track.title}.`,
  };
}

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ trackId: string }>;
}) {
  const { trackId } = await params;
  const rawTrack = tracks.find((t) => t.id === trackId);
  if (!rawTrack) {
    notFound();
  }

  const siteContent = getSiteContent();
  const override = siteContent.tracks.items.find((item) => item.id === trackId);
  const track = mergeTrackWithOverride(rawTrack, override);
  const dbCoordinators = listCoordinators(trackId);
  const resolvedCoordinators = dbCoordinators.map((c) => ({
    id: c.id,
    fullName: c.name,
    designation: c.role,
    association: c.association,
    phone: c.phone || null,
    email: c.email || null,
    photo: c.photoUrl || null,
    photoAlt: `${c.name} photograph`,
  }));

  const Icon = track.icon;
  const otherTracks = tracks.filter((t) => t.id !== track.id);
  const registerHref = `/register?track=${track.id}`;

  return (
    <div className="tp-shell">
      <a className="skip-link" href="#track-main">
        Skip to track details
      </a>

      <header className="tp-header">
        <div className="tp-header-inner">
          <div className="tp-header-left">
            <Link href="/#tracks" className="tp-back-link">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>All Tracks</span>
            </Link>
            <span className="tp-header-divider" aria-hidden="true" />
            <Link href="/" className="tp-brand" aria-label="Sparkverse home">
              <span className="brand-mark" aria-hidden="true">
                <img src="/sparkverse-mark.png" alt="" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
              </span>
              <span className="wordmark-text">
                SPARK<span>VERSE</span>
              </span>
            </Link>
          </div>

          <nav className="tp-nav" aria-label="Track page navigation">
            <a href="#overview">Overview</a>
            <a href="#guidelines">Guidelines</a>
            <a href="#rules">Rules</a>
            <a href="#coordinators">Coordinators</a>
          </nav>

          <div style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
            <ThemeToggle />
            <QuickTrackRegisterButton
              trackId={track.id}
              trackTitle={track.title}
              className="tp-header-cta"
            >
              Register for Track <ArrowUpRight size={14} aria-hidden="true" />
            </QuickTrackRegisterButton>
          </div>
        </div>
      </header>

      <main id="track-main">
        {/* Full-Screen Track Hero with Track Logo & Description */}
        <section className="tp-hero" aria-labelledby="tp-title">
          {track.bannerUrl && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: `url(${track.bannerUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                opacity: 0.14,
                pointerEvents: "none",
              }}
            />
          )}
          <div className="tp-hero-ambient" aria-hidden="true" />
          <div className="tp-container tp-hero-grid">
            <div className="tp-logo-stage">
              <div className="tp-logo-ring" aria-hidden="true" />
              <div className="tp-logo-card">
                {track.logo ? (
                  <Image
                    src={track.logo}
                    alt={`${track.title} logo`}
                    width={320}
                    height={320}
                    className="tp-logo-img"
                    unoptimized
                    priority
                  />
                ) : (
                  <div className="tp-logo-emblem" aria-label={`${track.title} emblem`}>
                    <Icon size={84} strokeWidth={1.35} aria-hidden="true" />
                  </div>
                )}
              </div>
              <span className="tp-logo-caption">{track.title}</span>
            </div>

            <div className="tp-hero-copy">
              <div className="tp-kicker">
                <span className="live-dot" aria-hidden="true" />
                <span>{track.label}</span>
              </div>
              <h1 id="tp-title" className="tp-title">
                {track.title}
              </h1>
              <p className="tp-lead">{track.description}</p>
              <p className="tp-focus">{track.focus}</p>

              <div className="tp-meta-strip">
                <span className="tp-meta-pill">{track.teamPolicy}</span>
                <span className="tp-meta-pill">Spark Innovation Centre</span>
              </div>

              <div className="tp-hero-actions">
                <QuickTrackRegisterButton
                  trackId={track.id}
                  trackTitle={track.title}
                  className="tp-btn tp-btn-primary"
                >
                  Register for This Track <ArrowRight size={16} aria-hidden="true" />
                </QuickTrackRegisterButton>
                <a href="#guidelines" className="tp-btn tp-btn-outline">
                  Read Guidelines &amp; Rules
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Overview, Objectives, Activities & Skills */}
        <section id="overview" className="tp-section" aria-labelledby="tp-overview-heading">
          <div className="tp-container">
            <div className="tp-section-head">
              <span className="tp-section-label">
                <span className="label-rule" /> TRACK OVERVIEW
              </span>
              <h2 id="tp-overview-heading">
                About This <span>Track.</span>
              </h2>
            </div>

            <div className="tp-overview-grid">
              <article className="tp-card">
                <h3>Main Objectives</h3>
                <ul className="tp-check-list">
                  {track.objectives.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="tp-card">
                <h3>Core Activities</h3>
                <ul className="tp-check-list">
                  {track.activities.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="tp-card">
                <h3>Skills You Can Demonstrate</h3>
                <ul className="tp-check-list">
                  {track.skills.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="tp-card tp-card-accent">
                <h3>Challenge Direction</h3>
                <p>{track.challenge}</p>
                <div className="tp-eligibility">
                  <strong>Eligibility</strong>
                  <span>{track.eligibility}</span>
                </div>
              </article>
            </div>

            <div className="tp-rounds-block">
              <h3 className="tp-subhead">Round-Wise Format</h3>
              <div className="tp-two-col">
                {track.rounds.map((round) => (
                  <article key={round.name} className="tp-card">
                    <div className="tp-card-head">
                      <h4>{round.name}</h4>
                      <span className="tp-status-pill">{round.format}</span>
                    </div>
                    <p>{round.details}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Guidelines */}
        <section id="guidelines" className="tp-section tp-section-tinted" aria-labelledby="tp-guidelines-heading">
          <div className="tp-container">
            <div className="tp-section-head">
              <span className="tp-section-label">
                <span className="label-rule" /> GUIDELINES
              </span>
              <h2 id="tp-guidelines-heading">
                Track <span>Guidelines.</span>
              </h2>
              <p className="tp-section-sub">
                Official instructions will be updated here once finalised by the track lead.
              </p>
            </div>

            <div className="tp-list-cards">
              {track.guidelines.map((item) => (
                <div key={item} className="tp-list-card">
                  <span className="tp-list-icon" aria-hidden="true">
                    <ClipboardList size={18} />
                  </span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Rules & Regulations + Evaluation Criteria */}
        <section id="rules" className="tp-section" aria-labelledby="tp-rules-heading">
          <div className="tp-container">
            <div className="tp-two-col tp-two-col-wide">
              <div>
                <div className="tp-section-head tp-head-compact">
                  <span className="tp-section-label">
                    <span className="label-rule" /> RULES &amp; REGULATIONS
                  </span>
                  <h2 id="tp-rules-heading">
                    Rules &amp; <span>Regulations.</span>
                  </h2>
                </div>
                <div className="tp-stack">
                  {track.rulesAndRegulations.map((rule) => (
                    <div key={rule} className="tp-list-card">
                      <span className="tp-list-icon" aria-hidden="true">
                        <ShieldCheck size={18} />
                      </span>
                      <p>{rule}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="tp-section-head tp-head-compact">
                  <span className="tp-section-label">
                    <span className="label-rule" /> EVALUATION
                  </span>
                  <h2>
                    Evaluation <span>Criteria.</span>
                  </h2>
                </div>
                <div className="tp-stack">
                  {track.evaluationCriteria.map((criterion) => (
                    <div key={criterion} className="tp-list-card">
                      <span className="tp-list-icon" aria-hidden="true">
                        <Scale size={18} />
                      </span>
                      <p>{criterion}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Track Coordinators — EXACTLY TWO members with images & details */}
        <section id="coordinators" className="tp-section tp-section-tinted" aria-labelledby="tp-coords-heading">
          <div className="tp-container">
            <div className="tp-section-head tp-head-center">
              <span className="tp-section-label">
                <span className="label-rule" /> TRACK COORDINATORS
              </span>
              <h2 id="tp-coords-heading">
                MEET YOUR <span>COORDINATORS</span>
              </h2>
              <p className="tp-section-sub">
                {resolvedCoordinators.length > 0
                  ? `Official photographs, names, and verified contact information for the coordinators assigned to ${track.title}.`
                  : `No coordinators added yet for ${track.title}.`}
              </p>
            </div>

            {resolvedCoordinators.length === 0 ? (
              <div
                className="tp-card"
                style={{
                  maxWidth: "560px",
                  margin: "0 auto",
                  textAlign: "center",
                  padding: "32px 24px",
                }}
              >
                <UserRound size={36} strokeWidth={1.4} style={{ marginBottom: "10px", opacity: 0.7 }} aria-hidden="true" />
                <h3 style={{ marginBottom: "6px" }}>Active Coordinators (0)</h3>
                <p style={{ marginBottom: "18px" }}>
                  Add coordinators in the Coordinator Studio to display them under Meet Your Coordinators.
                </p>
                <Link href="/admin" className="tp-btn tp-btn-primary">
                  Add Coordinator <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : (
            <div className="tp-coords-grid">
              {resolvedCoordinators.map((person) => (
                <article key={person.id} className="tp-coord-card">
                  <div className="tp-coord-photo">
                    {person.photo ? (
                      <img
                        src={person.photo}
                        alt={person.photoAlt}
                        className="tp-coord-img"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <div className="tp-coord-placeholder" aria-label={person.photoAlt}>
                        <UserRound size={58} strokeWidth={1.3} aria-hidden="true" />
                        <span>Photograph Pending</span>
                      </div>
                    )}
                  </div>
                  <div className="tp-coord-body">
                    <span className="tp-coord-tag">TRACK COORDINATOR</span>
                    <h3>{person.fullName}</h3>
                    <p className="tp-coord-role">{person.designation}</p>
                    <p className="tp-coord-assoc">{person.association}</p>
                    <div className="tp-coord-contacts">
                      <div className="tp-coord-contact">
                        <Phone size={15} aria-hidden="true" />
                        {person.phone ? (
                          <a href={`tel:${person.phone.replace(/[^\d+]/g, "")}`}>
                            {person.phone}
                          </a>
                        ) : (
                          <span>Phone number to be added</span>
                        )}
                      </div>
                      <div className="tp-coord-contact">
                        <Mail size={15} aria-hidden="true" />
                        {person.email ? (
                          <a href={`mailto:${person.email}`}>{person.email}</a>
                        ) : (
                          <span>Email address to be added</span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            )}
          </div>
        </section>

        {/* Bottom Register CTA */}
        <section className="tp-register-banner" aria-labelledby="tp-register-heading">
          <div className="tp-container tp-register-inner">
            <div>
              <span className="tp-section-label">
                <span className="label-rule" /> READY TO PARTICIPATE?
              </span>
              <h2 id="tp-register-heading">
                Register for <span>{track.title}.</span>
              </h2>
              <p>
                Continue to the official registration page to complete your form and receive your unique Registration ID.
              </p>
            </div>
            <QuickTrackRegisterButton
              trackId={track.id}
              trackTitle={track.title}
              className="tp-btn tp-btn-primary tp-btn-lg"
            >
              Register for This Track <ArrowUpRight size={18} aria-hidden="true" />
            </QuickTrackRegisterButton>
          </div>
        </section>

        {/* Explore Other Tracks */}
        <section className="tp-section tp-other-tracks" aria-label="Explore other tracks">
          <div className="tp-container">
            <span className="tp-section-label">
              <span className="label-rule" /> EXPLORE OTHER TRACKS
            </span>
            <div className="tp-other-grid">
              {otherTracks.map((other) => {
                const OtherIcon = other.icon;
                return (
                  <Link key={other.id} href={`/tracks/${other.id}`} className="tp-other-card">
                    <span className="tp-other-icon" aria-hidden="true">
                      <OtherIcon size={18} />
                    </span>
                    <div>
                      <strong>{other.title}</strong>
                      <small>{other.label}</small>
                    </div>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="tp-footer">
        <div className="tp-container tp-footer-inner">
          <span>© {new Date().getFullYear()} SPARKVERSE · Spark Innovation Centre</span>
          <Link href="/#tracks">Back to All Tracks</Link>
        </div>
      </footer>
    </div>
  );
}
