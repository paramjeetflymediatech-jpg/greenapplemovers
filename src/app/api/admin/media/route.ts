import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

const IMAGES_DIR = path.join(process.cwd(), "public", "assets", "images");
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"]);

async function listImagesRecursive(dir: string, relBase = "/assets/images"): Promise<{ url: string; name: string; folder: string; size: number }[]> {
  const items: { url: string; name: string; folder: string; size: number }[] = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return items;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const urlPath = `${relBase}/${entry.name}`;
    if (entry.isDirectory()) {
      const sub = await listImagesRecursive(full, urlPath);
      items.push(...sub);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (IMAGE_EXTS.has(ext)) {
        const st = await fs.stat(full);
        items.push({
          url: urlPath,
          name: entry.name,
          folder: relBase.replace("/assets/images", "") || "/",
          size: st.size,
        });
      }
    }
  }
  return items;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const files = await listImagesRecursive(IMAGES_DIR);
  files.sort((a, b) => a.url.localeCompare(b.url));
  return NextResponse.json({ files });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }
    const ext = path.extname(file.name).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) {
      return NextResponse.json({ error: "Unsupported image format" }, { status: 400 });
    }
    const safeName = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const filename = `${safeName || "upload"}-${Date.now()}${ext}`;
    const uploadsDir = path.join(IMAGES_DIR, "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(uploadsDir, filename), bytes);
    return NextResponse.json({
      file: {
        url: `/assets/images/uploads/${filename}`,
        name: filename,
        folder: "/uploads",
        size: bytes.length,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
