import { tracks as defaultTracks, type Track } from "@/data/tracks";

export interface HeroContent {
  kicker: string;
  titleMain: string;
  titleAccent: string;
  tagline: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
  originLabel: string;
  originValue: string;
  bannerImageUrl: string;
}

export interface AboutContent {
  label: string;
  heading: string;
  headingAccent: string;
  stamp: string;
  eyebrow: string;
  lede: string;
  body1: string;
  body2: string;
  ctaText: string;
  imageUrl: string;
}

export interface ExperienceItemContent {
  id: string;
  title: string;
  copy: string;
  kind: string;
  imageUrl: string;
}

export interface ExperiencesContent {
  label: string;
  heading: string;
  headingAccent: string;
  intro: string;
  items: ExperienceItemContent[];
}

export interface TimelineItemContent {
  id: string;
  phase: string;
  title: string;
  dateLabel: string;
  summary: string;
}

export interface TimelineContent {
  label: string;
  heading: string;
  headingAccent: string;
  intro: string;
  items: TimelineItemContent[];
}

export interface TeamMemberContent {
  id: string;
  name: string;
  role: string;
  location: string;
  accent: string;
  bio: string;
  skills: string[];
  avatar: string;
}

export interface PeopleContent {
  label: string;
  heading: string;
  headingAccent: string;
  intro: string;
  noteLabel: string;
  noteOrg: string;
  noteCopy: string;
  members: TeamMemberContent[];
}

export interface GalleryItemContent {
  id: string;
  title: string;
  shape: string;
  size: string;
  imageUrl: string;
}

export interface GalleryContent {
  label: string;
  heading: string;
  headingAccent: string;
  intro: string;
  items: GalleryItemContent[];
}

export interface FooterContent {
  tagline: string;
  originLabel: string;
  originValue: string;
  connectCopy: string;
  contactCopy: string;
  bottomRight: string;
}

export interface TrackOverride {
  id: string;
  title: string;
  label: string;
  description: string;
  objectives: string[];
  guidelines: string[];
  rulesAndRegulations: string[];
  logoUrl: string;
  bannerUrl: string;
}

export interface TracksSectionContent {
  label: string;
  heading: string;
  headingAccent: string;
  intro: string;
  items: TrackOverride[];
}

export interface RegistrationFormContent {
  kicker: string;
  heading: string;
  headingAccent: string;
  subheading: string;
  deadlineLabel: string;
  participationPolicy: string;
  submitLabel: string;
  notice: string;
}

export interface SiteContent {
  hero: HeroContent;
  about: AboutContent;
  tracks: TracksSectionContent;
  registration: RegistrationFormContent;
  experiences: ExperiencesContent;
  timeline: TimelineContent;
  people: PeopleContent;
  gallery: GalleryContent;
  footer: FooterContent;
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    kicker: "A STUDENT-LED INNOVATION MOVEMENT",
    titleMain: "SPARK",
    titleAccent: "VERSE",
    tagline: "DRIVEN BY STUDENTS. DEFINED BY INNOVATION.",
    description:
      "A platform where ideas challenge boundaries, innovation meets execution, and young minds create solutions for real-world problems.",
    primaryCta: "Explore the Event",
    secondaryCta: "Register for the Event",
    originLabel: "AN INITIATIVE BY",
    originValue: "SPARK INNOVATION CENTRE",
    bannerImageUrl: "",
  },
  about: {
    label: "THE WHY",
    heading: "THE MOVEMENT BEHIND THE",
    headingAccent: "IDEAS.",
    stamp: "BUILT IN COLLABORATION",
    eyebrow: "A SPACE TO THINK. A REASON TO BUILD.",
    lede: "Sparkverse is a student-led innovation event for people who want to turn curiosity into momentum.",
    body1:
      "Created through Spark Innovation Centre, it brings creativity, analytical thinking, entrepreneurship and technology together around practical problem-solving. Students lead the way: collaborating across disciplines, testing ideas with intention and learning by making.",
    body2:
      "The goal is simple: make room for more perspectives, more experiments and more solutions with real-world purpose.",
    ctaText: "Find your way in",
    imageUrl: "",
  },
  tracks: {
    label: "FIVE TRACKS",
    heading: "CHOOSE YOUR",
    headingAccent: "TRACK.",
    intro:
      "Each track offers a distinct way to test an idea, build momentum and collaborate with peers across disciplines.",
    items: defaultTracks.map((track) => ({
      id: track.id,
      title: track.title,
      label: track.label,
      description: track.description,
      objectives: [...track.objectives],
      guidelines: [...track.guidelines],
      rulesAndRegulations: [...track.rulesAndRegulations],
      logoUrl: track.logo || "",
      bannerUrl: "",
    })),
  },
  registration: {
    kicker: "OFFICIAL REGISTRATION PORTAL",
    heading: "COMPLETE YOUR",
    headingAccent: "REGISTRATION.",
    subheading:
      "Confirm your details, select your track, and submit your official Sparkverse 2027 entry.",
    deadlineLabel: "Registration open · Official schedule to be confirmed",
    participationPolicy:
      "Students may register individually or with a team where permitted by track guidelines.",
    submitLabel: "Submit Registration",
    notice: "Fields marked with * are required. Duplicate entries for the same email and track are prevented.",
  },
  experiences: {
    label: "MAKE IT REAL",
    heading: "MORE THAN A",
    headingAccent: "MEETING OF MINDS.",
    intro:
      "A collection of ways to get involved, exchange perspectives and give the next idea a little room to grow.",
    items: [
      {
        id: "challenge",
        title: "Innovation challenges",
        kind: "challenge",
        copy: "Bring curiosity. Leave with a new way to solve.",
        imageUrl: "",
      },
      {
        id: "exhibit",
        title: "Startup & project exhibits",
        kind: "exhibit",
        copy: "See student ideas take shape in the real world.",
        imageUrl: "",
      },
      {
        id: "pitch",
        title: "Idea pitching",
        kind: "pitch",
        copy: "Put a bold thought in front of a listening room.",
        imageUrl: "",
      },
      {
        id: "venture",
        title: "Entrepreneurship activities",
        kind: "venture",
        copy: "Explore the choices behind building something new.",
        imageUrl: "",
      },
      {
        id: "connect",
        title: "Expert interactions",
        kind: "connect",
        copy: "Trade questions and perspectives across experience.",
        imageUrl: "",
      },
      {
        id: "network",
        title: "Networking opportunities",
        kind: "network",
        copy: "Meet collaborators who are ready to make things.",
        imageUrl: "",
      },
      {
        id: "showcase",
        title: "Student-led showcases",
        kind: "showcase",
        copy: "Celebrate the energy, effort and work of students.",
        imageUrl: "",
      },
    ],
  },
  timeline: {
    label: "EVENT FLOW",
    heading: "YOUR JOURNEY",
    headingAccent: "STARTS HERE.",
    intro:
      "Follow the Sparkverse flow from your initial sign-up through track rounds, mentor reviews and the final showcase.",
    items: [
      {
        id: "open",
        phase: "Opening & Check-In",
        title: "Registrations & Track Orientation",
        dateLabel: "Phase 01 · Confirmed Date TBA",
        summary: "Participants check in, meet track coordinators and align on challenge briefs and submission rules.",
      },
      {
        id: "ideate",
        phase: "Round 1 · Ideation",
        title: "Problem Framing & Concept Submission",
        dateLabel: "Phase 02 · Confirmed Date TBA",
        summary: "Teams and solo builders submit their core concept, problem statement and initial execution plan.",
      },
      {
        id: "build",
        phase: "Mentorship & Sprint",
        title: "Prototype Refinement & Reviews",
        dateLabel: "Phase 03 · Confirmed Date TBA",
        summary: "Shortlisted participants refine prototypes, pitch decks and models with faculty and peer feedback.",
      },
      {
        id: "finale",
        phase: "Grand Showcase",
        title: "Final Presentations & Recognition",
        dateLabel: "Phase 04 · Confirmed Date TBA",
        summary: "Finalists present live on stage across all five tracks before the jury and student community.",
      },
    ],
  },
  people: {
    label: "THE PEOPLE BEHIND IT",
    heading: "BUILT BY STUDENTS.",
    headingAccent: "POWERED BY IDEAS.",
    intro:
      "Student leadership at the centre, supported by people who make space for the next generation of builders.",
    noteLabel: "SUPPORTED BY",
    noteOrg: "SPARK INNOVATION CENTRE",
    noteCopy: "A space for ideas, people and possibility.",
    members: [
      {
        id: "student-organizers",
        name: "Student organizers",
        role: "Names and profiles coming soon",
        location: "Spark Innovation Centre",
        accent: "#009DFF",
        bio: "Student leaders driving planning, coordination, participant hospitality and on-ground execution for Sparkverse.",
        skills: ["Planning", "Operations", "Community", "Execution"],
        avatar: "",
      },
      {
        id: "coordinators",
        name: "Coordinators",
        role: "Names and profiles coming soon",
        location: "Event Support",
        accent: "#A855F7",
        bio: "Coordinators supporting registration queries, scheduling updates, participant communication and day-of logistics.",
        skills: ["Support", "Scheduling", "Logistics", "Updates"],
        avatar: "",
      },
      {
        id: "faculty-mentors",
        name: "Faculty mentors",
        role: "Names and profiles coming soon",
        location: "Guidance & Review",
        accent: "#FB7185",
        bio: "Faculty members offering institutional guidance, constructive review and perspective for student-led initiatives.",
        skills: ["Guidance", "Feedback", "Oversight", "Direction"],
        avatar: "",
      },
    ],
  },
  gallery: {
    label: "MOMENTS",
    heading: "MOMENTS IN",
    headingAccent: "THE MAKING.",
    intro: "Snapshots of student collaboration, prototypes, pitches and campus energy.",
    items: [
      { id: "ideas", title: "Ideas in Motion", shape: "gallery-one", size: "gallery-large", imageUrl: "" },
      { id: "shared", title: "Made to Be Shared", shape: "gallery-two", size: "", imageUrl: "" },
      { id: "repeat", title: "Think. Test. Repeat.", shape: "gallery-three", size: "", imageUrl: "" },
      { id: "reimagine", title: "Room to Reimagine", shape: "gallery-four", size: "", imageUrl: "" },
      { id: "together", title: "Built Together", shape: "gallery-five", size: "", imageUrl: "" },
    ],
  },
  footer: {
    tagline: "DRIVEN BY STUDENTS. DEFINED BY INNOVATION.",
    originLabel: "AN INITIATIVE BY",
    originValue: "SPARK INNOVATION CENTRE",
    connectCopy: "Contact details and social links will be added when confirmed.",
    contactCopy: "Contact details coming soon",
    bottomRight: "MADE FOR WHAT’S NEXT",
  },
};

export type SiteSectionKey = keyof SiteContent;

export function mergeSiteContent(partial: Partial<Record<SiteSectionKey, unknown>>): SiteContent {
  const hero = { ...DEFAULT_SITE_CONTENT.hero, ...(partial.hero as Partial<HeroContent> | undefined) };
  const about = { ...DEFAULT_SITE_CONTENT.about, ...(partial.about as Partial<AboutContent> | undefined) };

  const rawTracks = partial.tracks as Partial<TracksSectionContent> | undefined;
  const tracksItems = DEFAULT_SITE_CONTENT.tracks.items.map((defItem) => {
    const found = rawTracks?.items?.find((item) => item.id === defItem.id);
    return found ? { ...defItem, ...found } : defItem;
  });
  const tracks: TracksSectionContent = {
    ...DEFAULT_SITE_CONTENT.tracks,
    ...rawTracks,
    items: tracksItems,
  };

  const registration = {
    ...DEFAULT_SITE_CONTENT.registration,
    ...(partial.registration as Partial<RegistrationFormContent> | undefined),
  };

  const rawExp = partial.experiences as Partial<ExperiencesContent> | undefined;
  const experiences: ExperiencesContent = {
    ...DEFAULT_SITE_CONTENT.experiences,
    ...rawExp,
    items: Array.isArray(rawExp?.items) && rawExp.items.length > 0 ? rawExp.items : DEFAULT_SITE_CONTENT.experiences.items,
  };

  const rawTimeline = partial.timeline as Partial<TimelineContent> | undefined;
  const timeline: TimelineContent = {
    ...DEFAULT_SITE_CONTENT.timeline,
    ...rawTimeline,
    items: Array.isArray(rawTimeline?.items) && rawTimeline.items.length > 0 ? rawTimeline.items : DEFAULT_SITE_CONTENT.timeline.items,
  };

  const rawPeople = partial.people as Partial<PeopleContent> | undefined;
  const rawMembers =
    Array.isArray(rawPeople?.members) && rawPeople.members.length > 0
      ? rawPeople.members
      : DEFAULT_SITE_CONTENT.people.members;
  const people: PeopleContent = {
    ...DEFAULT_SITE_CONTENT.people,
    ...rawPeople,
    members: rawMembers.filter((m) => m.id !== "track-leaders"),
  };

  const rawGallery = partial.gallery as Partial<GalleryContent> | undefined;
  const gallery: GalleryContent = {
    ...DEFAULT_SITE_CONTENT.gallery,
    ...rawGallery,
    items: Array.isArray(rawGallery?.items) && rawGallery.items.length > 0 ? rawGallery.items : DEFAULT_SITE_CONTENT.gallery.items,
  };

  const footer = { ...DEFAULT_SITE_CONTENT.footer, ...(partial.footer as Partial<FooterContent> | undefined) };

  return { hero, about, tracks, registration, experiences, timeline, people, gallery, footer };
}

export function mergeTrackWithOverride(track: Track, override?: TrackOverride): Track & { bannerUrl?: string } {
  if (!override) return track;
  return {
    ...track,
    title: override.title || track.title,
    label: override.label || track.label,
    description: override.description || track.description,
    objectives: override.objectives?.length ? override.objectives : track.objectives,
    guidelines: override.guidelines?.length ? override.guidelines : track.guidelines,
    rulesAndRegulations: override.rulesAndRegulations?.length
      ? override.rulesAndRegulations
      : track.rulesAndRegulations,
    logo: override.logoUrl || track.logo,
    bannerUrl: override.bannerUrl || "",
  };
}
