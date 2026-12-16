import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const IMAGES_DIR = path.resolve(process.cwd(), "public", "assets", "images");

const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    if (!Array.isArray(segments) || segments.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const decoded = segments.map((s) => decodeURIComponent(s));
    if (decoded.some((s) => !s || s === "." || s === ".." || s.includes("\0") || s.includes("/") || s.includes("\\"))) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    const resolved = path.resolve(IMAGES_DIR, ...decoded);
    if (!resolved.startsWith(IMAGES_DIR + path.sep)) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext];
    if (!contentType) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 404 });
    }

    const data = await fs.readFile(resolved);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(data.length),
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to read image" }, { status: 500 });
  }
}
