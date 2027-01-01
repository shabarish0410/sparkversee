import { tracks, yearOptions } from "@/data/tracks";

export type ParticipationType = "individual" | "team";

export type RegistrationPayload = {
  fullName: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  studentId: string;
  email: string;
  mobileNumber: string;
  trackId: string;
  participationType: ParticipationType;
  teamSize?: number;
  teamName: string;
  teamMembers: string;
  previousExperience: string;
  relevantSkills: string;
  motivation: string;
  additionalInfo: string;
  acceptedTerms: boolean;
  declarationAccurate: boolean;
};

export type NormalizedRegistration = Omit<RegistrationPayload, "teamName" | "teamMembers" | "previousExperience" | "additionalInfo"> & {
  trackTitle: string;
  emailKey: string;
  collegeKey: string;
  studentIdKey: string;
  teamName: string | null;
  teamSize: number;
  teamMembers: string | null;
  previousExperience: string | null;
  additionalInfo: string | null;
};

export type ValidationResult =
  | { valid: true; data: NormalizedRegistration; errors: Record<string, string> }
  | { valid: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_RE = /^[+\d()\s-]+$/;

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

function cleanMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

export function validateRegistrationInput(raw: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  const quickRegister = input.quickRegister === true;
  const fullName = cleanString(input.fullName, 140);
  const collegeName =
    cleanString(input.collegeName, 200) || "Spark Innovation Centre";
  const department = cleanString(input.department, 140);
  const yearOfStudy = cleanString(input.yearOfStudy, 40);
  const studentId = cleanString(input.studentId, 70);
  const email = cleanString(input.email, 180).toLowerCase();
  const mobileNumber =
    cleanString(input.mobileNumber, 30) || (quickRegister ? "0000000000" : "");
  const trackId = cleanString(input.trackId, 60);
  const participationRaw = cleanString(input.participationType, 20).toLowerCase();
  const participationType: ParticipationType = participationRaw === "team" ? "team" : "individual";
  const parsedTeamSize = Number(input.teamSize);
  const teamSize =
    participationType === "team"
      ? Number.isFinite(parsedTeamSize) && parsedTeamSize >= 2 && parsedTeamSize <= 10
        ? Math.round(parsedTeamSize)
        : 0
      : 1;
  const teamName =
    cleanString(input.teamName, 120) ||
    (quickRegister && participationType === "team" && fullName
      ? `${fullName.split(" ")[0]}'s Team`
      : "");
  const teamMembers =
    cleanMultiline(input.teamMembers, 600) ||
    (quickRegister && participationType === "team" && teamSize >= 2
      ? `${teamSize} teammates`
      : "");
  const previousExperience = cleanMultiline(input.previousExperience, 1200);
  const relevantSkills =
    cleanMultiline(input.relevantSkills, 600) || "Student Participant";
  const motivation =
    cleanMultiline(input.motivation, 1800) || "Registered for Sparkverse 2027.";
  const additionalInfo = cleanMultiline(input.additionalInfo, 1200);
  const acceptedTerms = true;
  const declarationAccurate = true;

  if (fullName.length < 2) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  } else if (fullName.length > 120) {
    errors.fullName = "Full name must be 120 characters or fewer.";
  }

  if (collegeName.length > 180) {
    errors.collegeName = "College name must be 180 characters or fewer.";
  }

  if (department.length < 2) {
    errors.department = "Please enter your department or branch.";
  } else if (department.length > 120) {
    errors.department = "Department must be 120 characters or fewer.";
  }

  if (!(yearOptions as readonly string[]).includes(yearOfStudy)) {
    errors.yearOfStudy = "Please select your year of study.";
  }

  if (studentId.length < 2) {
    errors.studentId = "Please enter your roll number or student ID.";
  } else if (studentId.length > 60) {
    errors.studentId = "Roll number / student ID must be 60 characters or fewer.";
  }

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_RE.test(email) || email.length > 160) {
    errors.email = "Please enter a valid email address (for example, name@college.edu).";
  }

  const digits = mobileNumber.replace(/\D/g, "");
  if (!mobileNumber) {
    errors.mobileNumber = "Please enter your mobile number.";
  } else if (!PHONE_CHARS_RE.test(mobileNumber) || digits.length < 10 || digits.length > 15) {
    errors.mobileNumber = "Please enter a valid mobile number with 10 to 15 digits.";
  }

  const matchedTrack = tracks.find((t) => t.id === trackId);
  if (!matchedTrack) {
    errors.trackId = "Please select one of the five official event tracks.";
  }

  if (participationRaw !== "individual" && participationRaw !== "team") {
    errors.participationType = "Please choose Individual or Team participation.";
  }

  if (participationType === "team") {
    if (teamSize < 2 || teamSize > 10) {
      errors.teamSize = "Please enter the number of teammates (between 2 and 10).";
    }
    if (!quickRegister && teamName.length < 2) {
      errors.teamName = "Please enter a team name for team participation.";
    }
    if (!quickRegister && teamMembers.length < 2) {
      errors.teamMembers = "Please list your team members' names (comma or line separated).";
    }
  }

  if (previousExperience.length > 1000) {
    errors.previousExperience = "Previous experience must be 1000 characters or fewer.";
  }

  if (Object.keys(errors).length > 0 || !matchedTrack) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      fullName,
      collegeName,
      department,
      yearOfStudy,
      studentId,
      email,
      mobileNumber,
      trackId: matchedTrack.id,
      trackTitle: matchedTrack.title,
      participationType,
      teamSize,
      teamName: participationType === "team" ? teamName : null,
      teamMembers: participationType === "team" ? teamMembers : null,
      previousExperience: previousExperience || null,
      relevantSkills,
      motivation,
      additionalInfo: additionalInfo || null,
      acceptedTerms: true,
      declarationAccurate: true,
      emailKey: email.toLowerCase(),
      collegeKey: collegeName.toLowerCase(),
      studentIdKey: studentId.toUpperCase(),
    },
  };
}

