import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  SeoEntry,
  deleteSeoEntry,
  getAllSeo,
  getBaseUrl,
  normalizeRoute,
  upsertSeoEntry,
} from "@/lib/cms";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const seo = await getAllSeo();
  const list = Object.values(seo).sort((a, b) => a.route.localeCompare(b.route));
  return NextResponse.json({ entries: list });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<SeoEntry>;
    if (!body.route) {
      return NextResponse.json({ error: "Route is required" }, { status: 400 });
    }
    const route = normalizeRoute(body.route);
    const [all, baseUrl] = await Promise.all([getAllSeo(), getBaseUrl()]);
    const existing = all[route];
    const saved = await upsertSeoEntry({
      route,
      category: body.category || existing?.category || "other",
      title: body.title ?? existing?.title ?? "",
      description: body.description ?? existing?.description ?? "",
      keywords: body.keywords ?? existing?.keywords ?? "",
      robots: body.robots ?? existing?.robots ?? "index, follow",
      canonical: body.canonical ?? existing?.canonical ?? `${baseUrl}${route === "/" ? "/" : `${route}/`}`,
      ogTitle: body.ogTitle ?? existing?.ogTitle ?? body.title ?? "",
      ogDescription: body.ogDescription ?? existing?.ogDescription ?? body.description ?? "",
      ogImage: body.ogImage ?? existing?.ogImage ?? "/assets/images/logo.png",
      ogType: body.ogType ?? existing?.ogType ?? "website",
      twitterCard: body.twitterCard ?? existing?.twitterCard ?? "summary_large_image",
      twitterTitle: body.twitterTitle ?? existing?.twitterTitle ?? body.title ?? "",
      twitterDescription: body.twitterDescription ?? existing?.twitterDescription ?? body.description ?? "",
      twitterImage: body.twitterImage ?? existing?.twitterImage ?? body.ogImage ?? "/assets/images/logo.png",
      jsonLd: Array.isArray(body.jsonLd) ? body.jsonLd : existing?.jsonLd ?? [],
      inSitemap: body.inSitemap ?? existing?.inSitemap ?? true,
      priority: body.priority ?? existing?.priority ?? "0.8",
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ entry: saved });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const route = req.nextUrl.searchParams.get("route");
  if (!route) {
    return NextResponse.json({ error: "Route query param required" }, { status: 400 });
  }
  const deleted = await deleteSeoEntry(route);
  return NextResponse.json({ deleted });
}
