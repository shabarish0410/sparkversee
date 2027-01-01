import { NextResponse } from "next/server";
import { getAdminBySessionToken, type PublicAdmin } from "@/lib/db";

export const ADMIN_SESSION_COOKIE_NAME = "sv_admin_session";

function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return decodeURIComponent(trimmed.slice(name.length + 1));
    }
  }
  return null;
}

export function readAdminSessionToken(request: Request): string | null {
  return parseCookieValue(request.headers.get("cookie"), ADMIN_SESSION_COOKIE_NAME);
}

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function attachAdminSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: string,
  request: Request,
): void {
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    expires: new Date(expiresAt),
  });
}

export function clearAdminSessionCookie(response: NextResponse, request: Request): void {
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
}

export function requireAdmin(request: Request): { admin: PublicAdmin } | { errorResponse: NextResponse } {
  const token = readAdminSessionToken(request);
  const admin = getAdminBySessionToken(token);
  if (!admin) {
    return {
      errorResponse: NextResponse.json(
        { error: "Coordinator authentication required." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }
  return { admin };
}
