import { NextResponse } from "next/server";
import { getUploadById } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const upload = getUploadById(id);

  if (!upload) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  return new NextResponse(Buffer.from(upload.data), {
    status: 200,
    headers: {
      "Content-Type": upload.mimeType,
      "Content-Length": String(upload.sizeBytes),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
