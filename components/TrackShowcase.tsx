"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { tracks } from "@/data/tracks";
import { mergeTrackWithOverride, type TracksSectionContent } from "@/lib/cms";

gsap.registerPlugin(ScrollTrigger);

export default function TrackShowcase({
  onRegisterTrack,
  tracksContent,
}: {
  onRegisterTrack?: (trackId: string) => void;
  tracksContent?: TracksSectionContent;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const resolvedTracks = tracks.map((track) => {
    const override = tracksContent?.items?.find((item) => item.id === track.id);
    return mergeTrackWithOverride(track, override);
  });

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: "(min-width: 761px)",
        mobile: "(max-width: 760px)",
      },
      (context) => {
        const { desktop } = context.conditions ?? {};
        const heading = section.querySelector<HTMLElement>("[data-tr-heading]");
        const progressLine = section.querySelector<HTMLElement>("[data-tr-progress]");
        const trackContainer = section.querySelector<HTMLElement>("[data-tr-track]");
        const rows = gsap.utils.toArray<HTMLElement>("[data-tr-row]", section);

        if (heading) {
          gsap.fromTo(
            heading,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.75,
              ease: "power3.out",
              scrollTrigger: {
                trigger: heading,
                start: "top 84%",
                once: true,
              },
            },
          );
        }

        if (progressLine && trackContainer) {
          gsap.fromTo(
            progressLine,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: trackContainer,
                start: "top 76%",
                end: "bottom 72%",
                scrub: 0.4,
              },
            },
          );
        }

        rows.forEach((row) => {
          const side = row.dataset.side === "left" ? "left" : "right";
          const marker = row.querySelector<HTMLElement>("[data-tr-marker]");
          const card = row.querySelector<HTMLElement>("[data-tr-card]");
          const fromX = desktop ? (side === "right" ? 56 : -56) : 28;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: row,
              start: "top 78%",
              toggleActions: "play none none reverse",
              onEnter: () => marker?.classList.add("is-active"),
              onEnterBack: () => marker?.classList.add("is-active"),
              onLeaveBack: () => marker?.classList.remove("is-active"),
            },
          });

          if (marker) {
            tl.fromTo(
              marker,
              { scale: 0.72, opacity: 0.45 },
              { scale: 1, opacity: 1, duration: 0.38, ease: "back.out(1.7)" },
              0,
            );
          }

          if (card) {
            tl.fromTo(
              card,
              { opacity: 0, x: fromX },
              { opacity: 1, x: 0, duration: 0.65, ease: "power3.out" },
              0.08,
            );
          }
        });
      },
    );

    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(frame);
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="timeline-section track-timeline-section section-dark section-pad"
      id="tracks"
      aria-labelledby="tracks-heading"
    >
      <div className="timeline-ambient" aria-hidden="true" />
      <div className="content-width timeline-inner">
        <div className="timeline-header" data-tr-heading>
          <div className="section-label">
            <span className="label-rule" />
            <span>{tracksContent?.label || "FIVE TRACKS"}</span>
          </div>
          <h2 id="tracks-heading" className="timeline-heading">
            {tracksContent?.heading || "CHOOSE YOUR TRACK."}<br /><span>{tracksContent?.headingAccent || "CREATE YOUR IMPACT."}</span>
          </h2>
          <p className="timeline-subtitle">
            {tracksContent?.intro || "Discover your interests, explore any track in full screen, and proceed to registration when you are ready."}
          </p>
        </div>

        <div className="timeline-track" data-tr-track>
          <div className="timeline-line" aria-hidden="true">
            <span className="timeline-line-progress" data-tr-progress />
          </div>

          <ol className="timeline-list">
            {resolvedTracks.map((track, index) => {
              const Icon = track.icon;
              const side = index % 2 === 0 ? "right" : "left";
              return (
                <li
                  key={track.id}
                  className={`timeline-row timeline-${side}`}
                  data-tr-row
                  data-side={side}
                >
                  <span className="timeline-marker" data-tr-marker aria-hidden="true" />
                  <article
                    className="timeline-card track-tl-card"
                    data-tr-card
                    data-track-id={track.id}
                  >
                    {track.logo && (
                      <div
                        className="track-tl-bg"
                        aria-hidden="true"
                        style={{ backgroundImage: `url(${track.logo})` }}
                      />
                    )}
                    <div className="timeline-badge track-tl-badge" aria-hidden="true">
                      {track.logo ? (
                        <img
                          src={track.logo}
                          alt=""
                          style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }}
                        />
                      ) : (
                        <Icon size={22} strokeWidth={1.7} />
                      )}
                    </div>
                    <div className="timeline-card-body track-tl-body">
                      <span className="timeline-date track-tl-label">{track.label}</span>
                      <h3>{track.title}</h3>
                      <p>{track.description}</p>
                      <div className="track-tl-actions">
                        <Link
                          href={`/tracks/${track.id}`}
                          className="track-tl-btn track-tl-btn-explore"
                        >
                          Explore Track <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/tracks/${track.id}`}
                          className="track-tl-btn track-tl-btn-register"
                          onClick={() => onRegisterTrack?.(track.id)}
                        >
                          Register <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
