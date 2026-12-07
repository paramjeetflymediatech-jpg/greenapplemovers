import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  BlogPost,
  SeoEntry,
  deleteBlogPost,
  getAllBlogs,
  getAllSeo,
  saveBlogPost,
  slugify,
} from "@/lib/cms";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [blogs, seoAll] = await Promise.all([getAllBlogs(true), getAllSeo()]);
  const enriched = blogs.map((b) => ({
    ...b,
    seo: seoAll[`/${b.slug}`] ?? null,
  }));
  return NextResponse.json({ blogs: enriched });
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
        featuredImage: body.featuredImage?.trim() || "/assets/images/about-canada-boxes.png",
        contentHtml: body.contentHtml || "",
        faqs: Array.isArray(body.faqs) ? body.faqs : [],
        status: body.status === "draft" ? "draft" : "published",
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
