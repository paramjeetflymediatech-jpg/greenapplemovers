import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

const IMAGES_DIR = path.resolve(process.cwd(), "public", "assets", "images");
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"]);
const ALLOWED_UPLOAD_FOLDERS = new Set(["uploads", "gallery", "blog"]);

export interface MediaItem {
  url: string;
  name: string;
  folder: string;
  size: number;
}

async function listImagesRecursive(dir: string, relBase = "/assets/images"): Promise<MediaItem[]> {
  const items: MediaItem[] = [];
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
        const folder = relBase.replace("/assets/images", "") || "/";
        const publicUrl =
          folder === "/uploads" || folder === "/blog"
            ? `/api/media${folder}/${entry.name}`
            : urlPath;
        items.push({
          url: publicUrl,
          name: entry.name,
          folder,
          size: st.size,
        });
      }
    }
  }
  return items;
}

function resolveSafeImagePath(urlPath: string): string | null {
  const clean = urlPath.split("?")[0].trim();
  let rel = "";
  if (clean.startsWith("/assets/images/")) {
    rel = clean.slice("/assets/images/".length);
  } else if (clean.startsWith("/api/media/")) {
    rel = clean.slice("/api/media/".length);
  } else {
    return null;
  }
  if (!rel || rel.includes("\0")) return null;
  const resolved = path.resolve(IMAGES_DIR, rel);
  if (!resolved.startsWith(IMAGES_DIR + path.sep)) return null;
  const ext = path.extname(resolved).toLowerCase();
  if (!IMAGE_EXTS.has(ext)) return null;
  return resolved;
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
    const rawFolder = String(formData.get("folder") || "uploads").trim().replace(/^\/+|\/+$/g, "");
    const targetFolder = ALLOWED_UPLOAD_FOLDERS.has(rawFolder) ? rawFolder : "uploads";

    const rawFiles = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((f): f is File => f instanceof File && f.size > 0);

    if (rawFiles.length === 0) {
      return NextResponse.json({ error: "At least one image file is required" }, { status: 400 });
    }

    const destDir = path.join(IMAGES_DIR, targetFolder);
    await fs.mkdir(destDir, { recursive: true });

    const uploaded: MediaItem[] = [];
    const skipped: Array<{ name: string; reason: string }> = [];
    const stamp = Date.now();

    for (let i = 0; i < rawFiles.length; i++) {
      const file = rawFiles[i];
      const ext = path.extname(file.name).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) {
        skipped.push({ name: file.name, reason: "Unsupported image format" });
        continue;
      }
      const safeName = file.name
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const suffix = rawFiles.length > 1 ? `-${stamp}-${i + 1}` : `-${stamp}`;
      const filename = `${safeName || "upload"}${suffix}${ext}`;
      const bytes = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(path.join(destDir, filename), bytes);
      uploaded.push({
        url: `/api/media/${targetFolder}/${filename}`,
        name: filename,
        folder: `/${targetFolder}`,
        size: bytes.length,
      });
    }

    if (uploaded.length === 0) {
      return NextResponse.json(
        { error: skipped[0]?.reason || "No valid image files uploaded", skipped },
        { status: 400 }
      );
    }

    return NextResponse.json({
      file: uploaded[0],
      files: uploaded,
      skipped,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    let urls: string[] = [];
    const urlParam = req.nextUrl.searchParams.get("url");
    if (urlParam) {
      urls = [urlParam];
    } else {
      const body = (await req.json().catch(() => ({}))) as { urls?: string[] };
      if (Array.isArray(body.urls)) {
        urls = body.urls.filter((u): u is string => typeof u === "string");
      }
    }

    if (urls.length === 0) {
      return NextResponse.json({ error: "Image url(s) required" }, { status: 400 });
    }

    const deleted: string[] = [];
    const failed: Array<{ url: string; reason: string }> = [];

    for (const u of urls) {
      const target = resolveSafeImagePath(u);
      if (!target) {
        failed.push({ url: u, reason: "Invalid or protected path" });
        continue;
      }
      try {
        await fs.unlink(target);
        deleted.push(u);
      } catch (err) {
        failed.push({
          url: u,
          reason: err instanceof Error ? err.message : "Delete failed",
        });
      }
    }

    return NextResponse.json({ deleted, failed });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
