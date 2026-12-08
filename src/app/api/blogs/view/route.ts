import { NextRequest, NextResponse } from "next/server";
import { incrementBlogViews } from "@/lib/cms";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { slug?: unknown };
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }
    const result = await incrementBlogViews(slug);
    if (!result) {
      return NextResponse.json({ error: "Published blog post not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
