"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  CalendarDays,
  ClipboardList,
  Clock3,
  FileCheck2,
  Lightbulb,
  MapPin,
  Presentation,
  Sparkles,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { TimelineContent } from "@/lib/cms";

gsap.registerPlugin(ScrollTrigger);

type TimelineItem = {
  id: string;
  Icon: LucideIcon;
  title: string;
  date: string;
  description: string;
};

const timelineItems: TimelineItem[] = [
  {
    id: "registration",
    Icon: ClipboardList,
    title: "Track Selection & Registration",
    date: "To Be Announced",
    description: "Choose one of five tracks and prepare your participant details.",
  },
  {
    id: "brief",
    Icon: FileCheck2,
    title: "Confirmation & Event Brief",
    date: "To Be Announced",
    description: "Official dates, timings, venue details, and instructions shared once confirmed.",
  },
  {
    id: "opening",
    Icon: Sparkles,
    title: "Opening & Welcome Session",
    date: "To Be Announced",
    description: "Kick off Sparkverse with student organizers, mentors, and Spark Innovation Centre.",
  },
  {
    id: "challenges",
    Icon: Lightbulb,
    title: "Innovation Challenges & Prototyping",
    date: "To Be Announced",
    description: "Frame real-world problems, collaborate across disciplines, and test practical ideas.",
  },
  {
    id: "pitching",
    Icon: Presentation,
    title: "Idea Pitching & Expert Interactions",
    date: "To Be Announced",
    description: "Present concepts clearly, gather feedback, and trade perspectives across experience.",
  },
  {
    id: "showcases",
    Icon: UsersRound,
    title: "Student-Led Showcases & Networking",
    date: "To Be Announced",
    description: "Exhibit student work, celebrate creativity, and connect with future collaborators.",
  },
];

const eventBrief = [
  { key: "DATE", value: "To be announced", Icon: CalendarDays },
  { key: "TIMINGS", value: "To be announced", Icon: Clock3 },
  { key: "VENUE", value: "To be announced", Icon: MapPin },
];

export default function EventTimeline({ timelineContent }: { timelineContent?: TimelineContent }) {
  const sectionRef = useRef<HTMLElement>(null);
  const resolvedItems = timelineContent?.items?.length
    ? timelineContent.items.map((item, idx) => ({
        id: item.id,
        Icon: timelineItems[idx % timelineItems.length].Icon,
        title: item.title,
        date: item.dateLabel,
        description: item.summary,
      }))
    : timelineItems;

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
        const heading = section.querySelector<HTMLElement>("[data-tl-heading]");
        const progressLine = section.querySelector<HTMLElement>("[data-tl-progress]");
        const track = section.querySelector<HTMLElement>("[data-tl-track]");
        const rows = gsap.utils.toArray<HTMLElement>("[data-tl-row]", section);
        const brief = section.querySelector<HTMLElement>("[data-tl-brief]");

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

        if (progressLine && track) {
          gsap.fromTo(
            progressLine,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: track,
                start: "top 76%",
                end: "bottom 72%",
                scrub: 0.4,
              },
            },
          );
        }

        rows.forEach((row) => {
          const side = row.dataset.side === "left" ? "left" : "right";
          const marker = row.querySelector<HTMLElement>("[data-tl-marker]");
          const card = row.querySelector<HTMLElement>("[data-tl-card]");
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

        if (brief) {
          gsap.fromTo(
            brief,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.65,
              ease: "power3.out",
              scrollTrigger: {
                trigger: brief,
                start: "top 88%",
                once: true,
              },
            },
          );
        }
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
      className="timeline-section section-dark section-pad"
      id="schedule"
      aria-labelledby="timeline-heading"
    >
      <div className="timeline-ambient" aria-hidden="true" />
      <div className="content-width timeline-inner">
        <div className="timeline-header" data-tl-heading>
          <div className="section-label">
            <span className="label-rule" />
            <span>{timelineContent?.label || "EVENT TIMELINE"}</span>
          </div>
          <h2 id="timeline-heading" className="timeline-heading">
            {timelineContent?.heading || "EVENT TIMELINE"} <span>{timelineContent?.headingAccent || "& FLOW."}</span>
          </h2>
          <p className="timeline-subtitle">
            {timelineContent?.intro || "We are shaping the details now. Official dates, timings, and venue information will appear here as soon as they are confirmed."}
          </p>
        </div>

        <div className="timeline-track" data-tl-track>
          <div className="timeline-line" aria-hidden="true">
            <span className="timeline-line-progress" data-tl-progress />
          </div>

          <ol className="timeline-list">
            {resolvedItems.map((item, index) => {
              const Icon = item.Icon;
              const side = index % 2 === 0 ? "right" : "left";
              return (
                <li
                  key={item.id}
                  className={`timeline-row timeline-${side}`}
                  data-tl-row
                  data-side={side}
                >
                  <span className="timeline-marker" data-tl-marker aria-hidden="true" />
                  <article className="timeline-card" data-tl-card>
                    <div className="timeline-badge" aria-hidden="true">
                      <Icon size={21} strokeWidth={1.7} />
                    </div>
                    <div className="timeline-card-body">
                      <h3>{item.title}</h3>
                      <span className="timeline-date">{item.date}</span>
                      <p>{item.description}</p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="timeline-brief" data-tl-brief aria-label="Event summary">
          {eventBrief.map(({ key, value, Icon }) => (
            <div className="timeline-brief-item" key={key}>
              <span className="timeline-brief-icon" aria-hidden="true">
                <Icon size={17} strokeWidth={1.6} />
              </span>
              <div>
                <span className="timeline-brief-key">{key}</span>
                <strong>{value}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
