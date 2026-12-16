import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  BlogPost,
  BlogViewConfig,
  SeoEntry,
  deleteBlogPost,
  getAllBlogs,
  getAllSeo,
  getBlogViewConfig,
  saveBlogPost,
  saveBlogViewConfig,
  slugify,
} from "@/lib/cms";

function normalizeFeaturedImage(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "/assets/images/about-canada-boxes.png";
  if (/^(?:https?:)?\/\//i.test(trimmed) || trimmed.startsWith("data:")) return trimmed;
  const withoutPublic = trimmed.replace(/^\/?public\//i, "/");
  return withoutPublic.startsWith("/") ? withoutPublic : `/${withoutPublic}`;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [blogs, seoAll, viewConfig] = await Promise.all([
    getAllBlogs(true),
    getAllSeo(),
    getBlogViewConfig(),
  ]);
  const enriched = blogs.map((b) => ({
    ...b,
    seo: seoAll[`/${b.slug}`] ?? null,
  }));
  return NextResponse.json({ blogs: enriched, viewConfig });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<BlogPost> & {
      previousSlug?: string;
      seo?: Partial<SeoEntry>;
    };
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    const slug = slugify(body.slug?.trim() || body.title);
    if (!slug) {
      return NextResponse.json({ error: "Valid slug is required" }, { status: 400 });
    }
    const plainExcerpt = (body.contentHtml || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 175);

    const saved = await saveBlogPost(
      {
        id: body.id || slug,
        slug,
        title: body.title.trim(),
        category: body.category?.trim() || "Moving Tips",
        author: body.author?.trim() || "Moving Coordinator",
        publishedAt: body.publishedAt || new Date().toISOString().slice(0, 10),
        readTime:
          body.readTime ||
          `${Math.max(2, Math.round((body.contentHtml || "").replace(/<[^>]+>/g, " ").split(/\s+/).length / 200))} min read`,
        excerpt: body.excerpt?.trim() || plainExcerpt,
        featuredImage: normalizeFeaturedImage(body.featuredImage),
        contentHtml: body.contentHtml || "",
        faqs: Array.isArray(body.faqs) ? body.faqs : [],
        status: body.status === "draft" ? "draft" : "published",
        views:
          typeof body.views === "number" && Number.isFinite(body.views) && body.views >= 0
            ? Math.floor(body.views)
            : undefined,
        showViews: body.showViews !== false,
      },
      body.previousSlug,
      body.seo
    );

    const seoAll = await getAllSeo();
    return NextResponse.json({ blog: { ...saved, seo: seoAll[`/${saved.slug}`] ?? null } });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<BlogViewConfig>;
    const saved = await saveBlogViewConfig({
      ...(typeof body.countViews === "boolean" ? { countViews: body.countViews } : {}),
      ...(typeof body.showViewsOnPage === "boolean"
        ? { showViewsOnPage: body.showViewsOnPage }
        : {}),
    });
    return NextResponse.json({ viewConfig: saved });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "Slug is required" }, { status: 400 });
  }
  const deleted = await deleteBlogPost(slug);
  return NextResponse.json({ deleted });
}
