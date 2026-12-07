import type { MetadataRoute } from "next";
import { getAllBlogs, getAllSeo, getSettings } from "@/lib/cms";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [seoAll, blogs, settings] = await Promise.all([
    getAllSeo(),
    getAllBlogs(false),
    getSettings(),
  ]);
  const baseUrl = settings.baseUrl.replace(/\/$/, "");
  const publishedBlogRoutes = new Set(blogs.map((b) => `/${b.slug}`));

  const entries: MetadataRoute.Sitemap = [];
  for (const item of Object.values(seoAll)) {
    if (!item.inSitemap) continue;
    if ((item.robots || "").toLowerCase().includes("noindex")) continue;
    if (item.category === "blog" && !publishedBlogRoutes.has(item.route)) continue;

    const url = `${baseUrl}${item.route === "/" ? "/" : `${item.route}/`}`;
    entries.push({
      url,
      lastModified: item.updatedAt ? new Date(item.updatedAt) : new Date(),
      changeFrequency: item.route === "/" ? "daily" : "weekly",
      priority: Number.parseFloat(item.priority || (item.route === "/" ? "1.0" : "0.8")) || 0.8,
    });
  }

  return entries;
}
