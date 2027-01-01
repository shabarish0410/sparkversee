import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { saveUpload } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/svg+xml",
]);

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request) {
  const auth = requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const contentType = request.headers.get("content-type") || "";
    let filename = "image";
    let mimeType = "";
    let bytes: Uint8Array | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: "No image file provided." }, { status: 400 });
      }
      filename = file.name || "upload";
      mimeType = file.type;
      const arr = await file.arrayBuffer();
      bytes = new Uint8Array(arr);
    } else {
      const body = (await request.json()) as {
        filename?: string;
        mimeType?: string;
        dataUrl?: string;
      };
      const dataUrl = String(body.dataUrl ?? "");
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ error: "Invalid image payload." }, { status: 400 });
      }
      filename = body.filename || "upload";
      mimeType = body.mimeType || match[1];
      bytes = new Uint8Array(Buffer.from(match[2], "base64"));
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use PNG, JPEG, WebP, or SVG." },
        { status: 400 },
      );
    }

    if (!bytes || bytes.byteLength === 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    if (bytes.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be 2 MB or smaller." },
        { status: 400 },
      );
    }

    const saved = saveUpload({
      filename: filename.slice(0, 120),
      mimeType,
      data: bytes,
    });

    return NextResponse.json(saved, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Unable to upload image." }, { status: 500 });
  }
}
