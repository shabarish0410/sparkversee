import type { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "sv_session";
export const SIGNUP_YEAR_OPTIONS = [
  "First year",
  "Second year",
  "Third year",
  "Fourth year",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MEMBER_ID_RE = /^SV27\d{3,}$/i;
const PHONE_CHARS_RE = /^[+\d()\s-]+$/;

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function readSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return request.url.startsWith("https://");
}

export function attachSessionCookie(
  request: Request,
  response: NextResponse,
  token: string,
  expiresAtIso: string,
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAtIso),
    secure: isHttpsRequest(request),
  });
}

export function clearSessionCookie(request: Request, response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: isHttpsRequest(request),
  });
}

export function validateNewUser(raw: unknown) {
  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const errors: Record<string, string> = {};

  const fullName = cleanString(input.fullName, 140);
  const email = cleanString(input.email, 180).toLowerCase();
  const password = typeof input.password === "string" ? input.password : "";
  const department = cleanString(input.department, 140);
  const studentId = cleanString(input.studentId, 70);
  const yearOfStudy = cleanString(input.yearOfStudy, 40);
  const mobileNumber = cleanString(input.mobileNumber, 30);

  if (fullName.length < 2) errors.fullName = "Please enter your full name.";
  if (!email || !EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";
  if (password.length < 6) errors.password = "Password must be at least 6 characters.";
  if (department.length < 2) errors.department = "Please enter your department.";
  if (studentId.length < 2) errors.studentId = "Please enter your roll number.";
  if (!(SIGNUP_YEAR_OPTIONS as readonly string[]).includes(yearOfStudy)) {
    errors.yearOfStudy = "Please select your year of study (First to Fourth year).";
  }
  const phoneDigits = mobileNumber.replace(/\D/g, "");
  if (!mobileNumber || !PHONE_CHARS_RE.test(mobileNumber) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.mobileNumber = "Please enter a valid contact number (10 to 15 digits).";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false as const, errors };
  }

  return {
    valid: true as const,
    errors: {},
    data: {
      fullName,
      email,
      password,
      department,
      yearOfStudy,
      studentId,
      mobileNumber,
    },
  };
}

export function validateLogin(raw: unknown) {
  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const memberId = cleanString(input.memberId, 32).toUpperCase();
  const password = typeof input.password === "string" ? input.password : "";
  const errors: Record<string, string> = {};

  if (!memberId || !MEMBER_ID_RE.test(memberId)) {
    errors.memberId = "Please enter your Sparkverse ID starting with SV27 (e.g. SV27001).";
  }
  if (!password) errors.password = "Please enter your password.";

  if (Object.keys(errors).length > 0) {
    return { valid: false as const, errors };
  }
  return { valid: true as const, errors: {}, data: { memberId, password } };
}
