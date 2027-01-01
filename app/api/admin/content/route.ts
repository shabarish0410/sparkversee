import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { DEFAULT_SITE_CONTENT, type SiteSectionKey } from "@/lib/cms";
import { getSiteContent, saveSiteContentSection } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_SECTIONS = new Set<SiteSectionKey>(
  Object.keys(DEFAULT_SITE_CONTENT) as SiteSectionKey[],
);

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  return NextResponse.json(
    { content: getSiteContent() },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = (await request.json()) as {
      section?: string;
      data?: unknown;
    };

    const section = body.section as SiteSectionKey | undefined;
    if (!section || !ALLOWED_SECTIONS.has(section)) {
      return NextResponse.json({ error: "Invalid CMS section key." }, { status: 400 });
    }
    if (!body.data || typeof body.data !== "object") {
      return NextResponse.json({ error: "Section payload is required." }, { status: 400 });
    }

    const content = saveSiteContentSection(section, body.data);
    return NextResponse.json(
      { content },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Save CMS content error:", error);
    return NextResponse.json({ error: "Unable to save site content." }, { status: 500 });
  }
}
