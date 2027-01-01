"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  FileText,
  LockKeyhole,
  UserCheck,
} from "lucide-react";
import { tracks } from "@/data/tracks";

const registrationSteps = [
  { label: "Select Your Track", Icon: Compass },
  { label: "Enter Your Details", Icon: FileText },
  { label: "Review Your Selection", Icon: UserCheck },
  { label: "Complete Registration", Icon: CheckCircle2 },
];

type Details = {
  name: string;
  institution: string;
  email: string;
  phone: string;
  year: string;
  department: string;
};

const emptyDetails: Details = { name: "", institution: "", email: "", phone: "", year: "", department: "" };

export default function RegistrationExperience({ preferredTrackId }: { preferredTrackId: string | null }) {
  const [step, setStep] = useState(0);
  const [trackId, setTrackId] = useState<string | null>(preferredTrackId);
  const [details, setDetails] = useState<Details>(emptyDetails);
  const detailsForm = useRef<HTMLFormElement>(null);
  const selectedTrack = tracks.find((track) => track.id === trackId);

  useEffect(() => {
    if (!preferredTrackId) return;
    setTrackId(preferredTrackId);
    setStep(1);
  }, [preferredTrackId]);

  const updateDetails = (field: keyof Details, value: string) => {
    setDetails((current) => ({ ...current, [field]: value }));
  };

  const reviewDetails = () => {
    if (!detailsForm.current?.reportValidity()) return;
    setStep(2);
  };

  return (
    <section id="register" className="registration-experience section-dark" aria-labelledby="registration-heading">
      <div className="registration-background" aria-hidden="true" />
      <div className="content-width registration-content">
        <div className="registration-heading-block">
          <span className="registration-kicker"><span className="live-dot" /> REGISTRATION</span>
          <h2 id="registration-heading" className="registration-heading" data-story-reveal>
            YOUR JOURNEY<br /><span>STARTS HERE.</span>
          </h2>
          <p>Choose a direction, add your details and review everything before submitting on the official registration page.</p>
        </div>

        <div className="registration-layout">
          <div className="registration-side">
            <div className="registration-timeline-track" aria-hidden="true">
              <span style={{ "--progress": step / 3 } as CSSProperties} />
            </div>
            <ol className="registration-timeline" aria-label="Registration steps">
              {registrationSteps.map(({ label, Icon }, index) => {
                const complete = index < step;
                const active = index === step;
                return (
                  <motion.li
                    key={label}
                    className={`${active ? "is-active" : ""} ${complete ? "is-complete" : ""}`}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.55, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <button
                      type="button"
                      className="registration-step-button"
                      aria-current={active ? "step" : undefined}
                      aria-label={`${label}${complete ? ", completed" : active ? ", current step" : ""}`}
                      disabled={index > step}
                      onClick={() => setStep(index)}
                    >
                      <span className="registration-step-number" aria-hidden="true">
                        {complete ? <Check size={16} strokeWidth={2.5} /> : <Icon size={16} strokeWidth={1.7} />}
                      </span>
                      <span className="registration-step-copy">
                        <strong>{label}</strong>
                      </span>
                      <span className="registration-step-dot" />
                    </button>
                  </motion.li>
                );
              })}
            </ol>
            <div className="registration-side-note">
              <LockKeyhole size={14} />
              <span>Your details stay in this browser until submitted on the official registration portal.</span>
            </div>
          </div>

          <div className="registration-panel">
            <div className="registration-panel-top">
              <span>REGISTRATION</span>
              <span>{registrationSteps[step]?.label}</span>
            </div>
            <div className="registration-panel-progress">
              <span style={{ transform: `scaleX(${(step + 1) / registrationSteps.length})` }} />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                className="registration-stage"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {step === 0 && (
                  <div>
                    <span className="registration-stage-kicker">TRACK SELECTION</span>
                    <h3>Select your track</h3>
                    <p className="registration-stage-copy">Choose one track to preview your registration or open the full portal page.</p>
                    <div className="registration-track-options" role="radiogroup" aria-label="Select one event track">
                      {tracks.map((track) => {
                        const Icon = track.icon;
                        const selected = trackId === track.id;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            className={`registration-track-option${selected ? " is-selected" : ""}`}
                            onClick={() => setTrackId(track.id)}
                          >
                            <span className="registration-option-icon"><Icon size={19} strokeWidth={1.5} /></span>
                            <span className="registration-option-copy">
                              <small>{track.label}</small>
                              <strong>{track.title}</strong>
                            </span>
                            <span className="registration-option-check">{selected ? <Check size={15} /> : null}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="registration-stage-actions">
                      <span className="registration-selection-readout" aria-live="polite">
                        {selectedTrack ? <>Selected: <b>{selectedTrack.title}</b></> : "Select one track to continue"}
                      </span>
                      <button type="button" className="registration-next" disabled={!selectedTrack} onClick={() => setStep(1)}>
                        Enter your details <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <span className="registration-stage-kicker">PARTICIPANT DETAILS</span>
                    <h3>Enter your details</h3>
                    <p className="registration-stage-copy">Use the official registration page to submit and receive a unique Registration ID.</p>
                    <form ref={detailsForm} className="registration-form" onSubmit={(event) => event.preventDefault()}>
                      <label>
                        Full name
                        <input autoComplete="name" required value={details.name} onChange={(event) => updateDetails("name", event.target.value)} placeholder="Your full name" />
                      </label>
                      <label>
                        College / Institution
                        <input autoComplete="organization" required value={details.institution} onChange={(event) => updateDetails("institution", event.target.value)} placeholder="Institution name" />
                      </label>
                      <label>
                        Email address
                        <input type="email" autoComplete="email" required value={details.email} onChange={(event) => updateDetails("email", event.target.value)} placeholder="you@example.com" />
                      </label>
                      <label>
                        Phone number
                        <input type="tel" autoComplete="tel" inputMode="tel" pattern="[+0-9() -]{7,20}" title="Enter 7 to 20 digits, spaces, or phone punctuation." required value={details.phone} onChange={(event) => updateDetails("phone", event.target.value)} placeholder="Phone number" />
                      </label>
                      <label>
                        Year of study
                        <select required value={details.year} onChange={(event) => updateDetails("year", event.target.value)}>
                          <option value="" disabled>Select year</option>
                          <option>First year</option>
                          <option>Second year</option>
                          <option>Third year</option>
                          <option>Fourth year</option>
                          <option>Postgraduate</option>
                          <option>Other</option>
                        </select>
                      </label>
                      <label>
                        Department
                        <input required value={details.department} onChange={(event) => updateDetails("department", event.target.value)} placeholder="Department / programme" />
                      </label>
                      <div className="registration-form-track">
                        <span>SELECTED TRACK</span>
                        <strong>{selectedTrack?.title ?? "Choose a track first"}</strong>
                        <button type="button" onClick={() => setStep(0)}>Change</button>
                      </div>
                    </form>
                    <div className="registration-stage-actions">
                      <button type="button" className="registration-back" onClick={() => setStep(0)}>
                        <ArrowLeft size={14} /> Back
                      </button>
                      <button type="button" className="registration-next" onClick={reviewDetails}>
                        Review details <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <span className="registration-stage-kicker">REVIEW</span>
                    <h3>Review your selection</h3>
                    <p className="registration-stage-copy">Make sure your track and contact details are correct before continuing.</p>
                    <div className="registration-review-track">
                      <span className="registration-review-icon">
                        {selectedTrack ? <selectedTrack.icon size={24} strokeWidth={1.4} /> : null}
                      </span>
                      <div>
                        <span>YOUR TRACK</span>
                        <strong>{selectedTrack?.title ?? "No track selected"}</strong>
                      </div>
                      <button type="button" onClick={() => setStep(0)}>Change</button>
                    </div>
                    <dl className="registration-review-details">
                      <div><dt>FULL NAME</dt><dd>{details.name}</dd></div>
                      <div><dt>INSTITUTION</dt><dd>{details.institution}</dd></div>
                      <div><dt>EMAIL</dt><dd>{details.email}</dd></div>
                      <div><dt>PHONE</dt><dd>{details.phone}</dd></div>
                      <div><dt>YEAR OF STUDY</dt><dd>{details.year}</dd></div>
                      <div><dt>DEPARTMENT</dt><dd>{details.department}</dd></div>
                    </dl>
                    <div className="registration-stage-actions">
                      <button type="button" className="registration-back" onClick={() => setStep(1)}>
                        <ArrowLeft size={14} /> Edit details
                      </button>
                      <button type="button" className="registration-next" onClick={() => setStep(3)}>
                        Continue <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="registration-pending">
                    <span className="registration-stage-kicker">READY TO REGISTER</span>
                    <div className="registration-pending-mark"><Check size={24} /></div>
                    <h3>Open the official registration portal.</h3>
                    <p className="registration-stage-copy">Continue to the full registration page to submit your entry into the database and receive your unique Registration ID.</p>
                    <div className="registration-pending-summary">
                      <span>SELECTED TRACK</span>
                      <strong>{selectedTrack?.title ?? "No track selected"}</strong>
                      <span>PARTICIPANT</span>
                      <strong>{details.name || "Details not entered"}</strong>
                    </div>
                    <a
                      href={selectedTrack ? `/event-registration?track=${selectedTrack.id}#register` : "/event-registration#register"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="registration-next registration-final-button"
                    >
                      Open Registration Page <ArrowRight size={15} />
                    </a>
                    <p className="registration-backend-note">
                      Opens in a new tab with your selected track ready.
                    </p>
                    <button type="button" className="registration-back" onClick={() => setStep(2)}>
                      <ArrowLeft size={14} /> Return to review
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            <div className="registration-panel-bottom">
              <span>SPARK INNOVATION CENTRE</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
