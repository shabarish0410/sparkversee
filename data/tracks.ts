import type { LucideIcon } from "lucide-react";
import { Aperture, BrainCircuit, Cpu, Mic2, Rocket } from "lucide-react";

export type TrackRound = {
  name: string;
  format: string;
  details: string;
  pending: boolean;
};

export type TrackCoordinator = {
  id: string;
  fullName: string;
  designation: string;
  association: string;
  /** Replace with verified phone number (e.g. "+91 ...") when confirmed. */
  phone: string | null;
  /** Replace with verified email address when confirmed. */
  email: string | null;
  /** Place actual photo inside /public/coordinators/ and set path (e.g. "/coordinators/name.jpg"). */
  photo: string | null;
  photoAlt: string;
};

export type Track = {
  id: string;
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: "electric" | "cyan" | "bright";
  label: string;
  focus: string;
  /** Optional custom track logo image path (e.g. "/tracks/technology.png"). */
  logo: string | null;
  objectives: string[];
  activities: string[];
  challenge: string;
  skills: string[];
  rounds: TrackRound[];
  eligibility: string;
  evaluationCriteria: string[];
  guidelines: string[];
  rulesAndRegulations: string[];
  teamPolicy: string;
  leadContactPlaceholder: string;
  /** Exactly TWO official coordinator profiles per track. */
  coordinators: [TrackCoordinator, TrackCoordinator];
};

function makeTrackCoordinators(trackId: string, trackTitle: string): [TrackCoordinator, TrackCoordinator] {
  return [
    {
      id: `${trackId}-coord-a`,
      fullName: "Coordinator Name — To Be Added",
      designation: "Track Coordinator — Designation Pending",
      association: trackTitle,
      phone: null,
      email: null,
      photo: null,
      photoAlt: `${trackTitle} coordinator photograph placeholder`,
    },
    {
      id: `${trackId}-coord-b`,
      fullName: "Coordinator Name — To Be Added",
      designation: "Track Coordinator — Designation Pending",
      association: trackTitle,
      phone: null,
      email: null,
      photo: null,
      photoAlt: `${trackTitle} coordinator photograph placeholder`,
    },
  ];
}

/**
 * Editable source of truth for all five Sparkverse tracks.
 * Track leads should replace placeholder items once official details are finalised.
 */
export const tracks: Track[] = [
  {
    id: "innovation",
    number: "01",
    title: "Innovation & Problem Solving",
    description: "Turn a complex question into a clear, thoughtful path toward a useful solution.",
    icon: BrainCircuit,
    tone: "electric",
    label: "THINK DIFFERENTLY",
    focus: "Understand the problem before rushing to the answer.",
    logo: "/tracks/innovation.jpg",
    objectives: [
      "Frame a real-world problem with clarity",
      "Use evidence and systems thinking",
      "Develop and test practical ideas",
    ],
    activities: [
      "Problem framing",
      "Collaborative ideation",
      "Solution sketching and feedback",
    ],
    challenge: "Make a focused response to an open-ended problem brief.",
    skills: [
      "Analytical & systems thinking",
      "Problem scoping & research synthesis",
      "Creative ideation & collaboration",
      "Structured solution articulation",
    ],
    rounds: [
      {
        name: "Problem Framing / Screening",
        format: "To be confirmed",
        details: "Track lead to confirm submission format, duration, and shortlisting criteria.",
        pending: true,
      },
      {
        name: "Solution Presentation / Final Round",
        format: "To be confirmed",
        details: "Track lead to confirm presentation slot length, permitted tools, and Q&A format.",
        pending: true,
      },
    ],
    eligibility: "Open to student participants; final department, year, or team-size requirements to be confirmed by the track lead.",
    evaluationCriteria: [
      "Problem clarity and depth of understanding (weighting to be confirmed).",
      "Feasibility, evidence, and practical value (weighting to be confirmed).",
      "Originality and clarity of reasoning (weighting to be confirmed).",
    ],
    guidelines: [
      "Official problem statement release schedule to be published by the track lead.",
      "Submission file format and deadline rules to be confirmed.",
      "External reference, citation, and tool-usage guidelines to be confirmed before the event.",
    ],
    rulesAndRegulations: [
      "All submitted ideas and work must follow academic integrity expectations (detailed policy to be confirmed).",
      "Attendance, check-in, and reporting times will be published once the schedule is finalised.",
      "Decisions on shortlisting, late submissions, and disqualification criteria will be confirmed by organisers.",
    ],
    teamPolicy: "Individual or team — final team-size rule to be confirmed.",
    leadContactPlaceholder: "Track lead contact to be added",
    coordinators: makeTrackCoordinators("innovation", "Innovation & Problem Solving"),
  },
  {
    id: "entrepreneurship",
    number: "02",
    title: "Entrepreneurship",
    description: "Explore opportunities, shape a venture idea and connect business thinking to action.",
    icon: Rocket,
    tone: "cyan",
    label: "MAKE IT MATTER",
    focus: "Move from a promising opportunity to a model people can understand.",
    logo: "/tracks/entrepreneurship.jpg",
    objectives: [
      "Recognize unmet needs and opportunities",
      "Describe the value a venture could create",
      "Think through the first steps of execution",
    ],
    activities: [
      "Opportunity mapping",
      "Value proposition building",
      "Early venture planning",
    ],
    challenge: "Present a clear venture concept built around a specific need.",
    skills: [
      "Market & opportunity analysis",
      "Value proposition & business modelling",
      "Execution planning & prioritisation",
      "Strategic communication",
    ],
    rounds: [
      {
        name: "Venture Concept Overview",
        format: "To be confirmed",
        details: "Track lead to confirm whether a lean canvas, pitch deck, or summary document is required.",
        pending: true,
      },
      {
        name: "Live Venture Review / Pitch",
        format: "To be confirmed",
        details: "Track lead to confirm pitch time, feedback panel structure, and scoring weights.",
        pending: true,
      },
    ],
    eligibility: "Open to students exploring new venture ideas; final eligibility and stage restrictions to be confirmed by the track lead.",
    evaluationCriteria: [
      "Need identification and audience relevance (weighting to be confirmed).",
      "Clarity of value proposition and business model (weighting to be confirmed).",
      "Execution readiness and next-step thinking (weighting to be confirmed).",
    ],
    guidelines: [
      "Permitted pitch-deck slide limits and templates to be confirmed by the track lead.",
      "Disclosure rules for existing campus projects or prior ventures to be confirmed.",
      "Official submission deadline and briefing time to be updated.",
    ],
    rulesAndRegulations: [
      "Originality and factual sourcing rules for market claims will be confirmed by organisers.",
      "Strict pitch timing and Q&A rules will be shared prior to the round.",
      "Code of conduct and disqualification rules will be finalised by Spark Innovation Centre.",
    ],
    teamPolicy: "Individual or team — final team-size rule to be confirmed.",
    leadContactPlaceholder: "Track lead contact to be added",
    coordinators: makeTrackCoordinators("entrepreneurship", "Entrepreneurship"),
  },
  {
    id: "technology",
    number: "03",
    title: "Technology",
    description: "Bring technical creativity to emerging tools and practical, human-centred solutions.",
    icon: Cpu,
    tone: "bright",
    label: "BUILD WHAT’S NEXT",
    focus: "Use technology with intention to solve a problem that matters.",
    logo: "/tracks/technology.jpg",
    objectives: [
      "Explore how emerging technologies can be applied",
      "Connect technical choices to user needs",
      "Communicate a solution’s working principles",
    ],
    activities: [
      "Technology exploration",
      "Rapid prototyping",
      "Peer review and iteration",
    ],
    challenge: "Show how a technical idea could respond to a real use case.",
    skills: [
      "Technical architecture & tool selection",
      "Rapid prototyping & iteration",
      "Human-centred product thinking",
      "Technical demonstration & explanation",
    ],
    rounds: [
      {
        name: "Technical Proposal / Build Check",
        format: "To be confirmed",
        details: "Track lead to confirm whether repositories, architecture diagrams, or prototypes are required.",
        pending: true,
      },
      {
        name: "Demo & Technical Review",
        format: "To be confirmed",
        details: "Track lead to confirm hardware/software setup rules, internet access, and review duration.",
        pending: true,
      },
    ],
    eligibility: "Open to students across technical and interdisciplinary backgrounds; specific prerequisites to be confirmed by the track lead.",
    evaluationCriteria: [
      "Technical soundness and implementation choices (weighting to be confirmed).",
      "Usability and real-world relevance (weighting to be confirmed).",
      "Prototype completeness and demonstration clarity (weighting to be confirmed).",
    ],
    guidelines: [
      "Allowed languages, frameworks, libraries, and pre-built asset rules to be confirmed.",
      "Power, hardware, and offline-demo backup instructions to be published by the track lead.",
      "Submission links, README expectations, and repository access rules to be confirmed.",
    ],
    rulesAndRegulations: [
      "Third-party libraries, open-source code, and AI-assisted work must follow official attribution rules (to be confirmed).",
      "No unsafe, disruptive, or unauthorized network/security testing is permitted (full rules to be published).",
      "Disqualification, plagiarism checks, and judging decisions will be confirmed by organisers.",
    ],
    teamPolicy: "Individual or team — final team-size rule to be confirmed.",
    leadContactPlaceholder: "Track lead contact to be added",
    coordinators: makeTrackCoordinators("technology", "Technology"),
  },
  {
    id: "pitching",
    number: "04",
    title: "Pitching & Public Speaking",
    description: "Give a strong idea a clear voice through confident storytelling and presentation.",
    icon: Mic2,
    tone: "cyan",
    label: "SAY IT WITH CLARITY",
    focus: "Help an audience understand why an idea deserves attention.",
    logo: "/tracks/pitching.jpg",
    objectives: [
      "Build a concise and coherent narrative",
      "Present with confidence and purpose",
      "Respond thoughtfully to questions",
    ],
    activities: [
      "Story structure",
      "Presentation practice",
      "Constructive speaking feedback",
    ],
    challenge: "Pitch one idea in a focused, memorable format.",
    skills: [
      "Narrative & argument structuring",
      "Stage presence & vocal clarity",
      "Persuasive visual communication",
      "Composure during Q&A",
    ],
    rounds: [
      {
        name: "Preliminary Pitch / Speaking Round",
        format: "To be confirmed",
        details: "Track lead to confirm topic selection rules, speaking time limit, and visual aid guidelines.",
        pending: true,
      },
      {
        name: "Final Stage Pitch & Q&A",
        format: "To be confirmed",
        details: "Track lead to confirm final speaking duration, language rules, and panel Q&A format.",
        pending: true,
      },
    ],
    eligibility: "Open to students interested in pitching, speaking, and storytelling; final participation limits to be confirmed by the track lead.",
    evaluationCriteria: [
      "Clarity and structure of the narrative (weighting to be confirmed).",
      "Delivery, pacing, and confidence (weighting to be confirmed).",
      "Audience engagement and Q&A response (weighting to be confirmed).",
    ],
    guidelines: [
      "Time-keeping signals, slide limits, and cue-card policies to be confirmed.",
      "Acceptable presentation formats (PPTX/PDF) and upload deadlines to be updated.",
      "Language medium and briefing times to be confirmed by the track lead.",
    ],
    rulesAndRegulations: [
      "Speeches and pitches must be original and respectful to all audiences (official guidelines to be confirmed).",
      "Exceeding time limits and slide-deck rules will be handled as specified by the final rubric.",
      "Reporting time, stage order, and conduct rules will be shared prior to the event.",
    ],
    teamPolicy: "Individual or team — final team-size rule to be confirmed.",
    leadContactPlaceholder: "Track lead contact to be added",
    coordinators: makeTrackCoordinators("pitching", "Pitching & Public Speaking"),
  },
  {
    id: "creative",
    number: "05",
    title: "Creative & Social Media",
    description: "Tell thoughtful stories, shape a digital identity and make ideas resonate.",
    icon: Aperture,
    tone: "electric",
    label: "CREATE CONNECTION",
    focus: "Make useful ideas easy to notice, understand and share.",
    logo: "/tracks/creative.jpg",
    objectives: [
      "Choose a story and audience with intention",
      "Build a coherent visual and verbal identity",
      "Use digital formats to invite participation",
    ],
    activities: [
      "Storyboarding",
      "Content and campaign concepts",
      "Creative critique",
    ],
    challenge: "Create a compact story that brings an idea to life.",
    skills: [
      "Visual storytelling & design sense",
      "Audience-focused copywriting",
      "Campaign & digital content planning",
      "Brand consistency & creative critique",
    ],
    rounds: [
      {
        name: "Creative Brief / Concept Submission",
        format: "To be confirmed",
        details: "Track lead to confirm deliverables (storyboard, reel, static series, or campaign deck).",
        pending: true,
      },
      {
        name: "Showcase & Creative Review",
        format: "To be confirmed",
        details: "Track lead to confirm display format, runtime limits, and live critique procedure.",
        pending: true,
      },
    ],
    eligibility: "Open to students interested in design, storytelling, media, and communications; final participation rules to be confirmed by the track lead.",
    evaluationCriteria: [
      "Creativity and conceptual clarity (weighting to be confirmed).",
      "Visual and editorial craft (weighting to be confirmed).",
      "Audience relevance and clarity of message (weighting to be confirmed).",
    ],
    guidelines: [
      "Allowed media tools, stock-asset attribution, and aspect-ratio specifications to be confirmed.",
      "File sizes, naming conventions, and submission links to be updated.",
      "Brief release time and review schedule to be published by the track lead.",
    ],
    rulesAndRegulations: [
      "All media must be original or properly licensed, and appropriate for an institutional audience (rules to be confirmed).",
      "Plagiarism, unattributed copyrighted assets, or policy violations may lead to disqualification (final criteria pending).",
      "Submission cut-offs and showcase conduct guidelines will be confirmed by organisers.",
    ],
    teamPolicy: "Individual or team — final team-size rule to be confirmed.",
    leadContactPlaceholder: "Track lead contact to be added",
    coordinators: makeTrackCoordinators("creative", "Creative & Social Media"),
  },
];

const portalTrackOrder = [
  "pitching",
  "innovation",
  "entrepreneurship",
  "technology",
  "creative",
];

export const portalTracks: Track[] = portalTrackOrder
  .map((id) => tracks.find((track) => track.id === id))
  .filter((track): track is Track => Boolean(track));

export const yearOptions = [
  "First year",
  "Second year",
  "Third year",
  "Fourth year",
  "Postgraduate",
  "Other",
] as const;
