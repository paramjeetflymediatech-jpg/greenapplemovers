import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  buildNextMetadata,
  getAllBlogs,
  getBlogBySlug,
  getSeoForRoute,
  getStaticPageByRoute,
} from "@/lib/cms";
import { JsonLdScript } from "@/components/JsonLdScript";
import { StaticPageRenderer } from "@/components/StaticPageRenderer";
import { BlogDetailClient } from "@/components/BlogDetailClient";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const route = `/${slug}`;
  const blog = await getBlogBySlug(slug);
  if (blog && blog.status === "published") {
    return buildNextMetadata(route, {
      title: `${blog.title} - Green Apple Movers`,
      description: blog.excerpt,
      image: blog.featuredImage,
      type: "article",
    });
  }
  const staticPage = await getStaticPageByRoute(route);
  if (staticPage) {
    return buildNextMetadata(route);
  }
  return { title: "Page Not Found - Green Apple Movers" };
}

export default async function DynamicSlugPage({ params }: PageProps) {
  const { slug } = await params;
  const route = `/${slug}`;

  // 1. Check dynamic blog post first
  const blog = await getBlogBySlug(slug);
  if (blog && blog.status === "published") {
    const [allBlogs, seo] = await Promise.all([
      getAllBlogs(false),
      getSeoForRoute(route),
    ]);
    const related = allBlogs.filter((b) => b.slug !== blog.slug).slice(0, 3);
    return (
      <>
        <JsonLdScript blocks={seo?.jsonLd} />
        <BlogDetailClient post={blog} relatedPosts={related} />
      </>
    );
  }

  // 2. Check static/service/location/core page
  const [staticPage, seo] = await Promise.all([
    getStaticPageByRoute(route),
    getSeoForRoute(route),
  ]);

  if (!staticPage) {
    notFound();
  }

  return (
    <>
      <JsonLdScript blocks={seo?.jsonLd} />
      <StaticPageRenderer
        stylesheets={staticPage.stylesheets}
        inlineStyles={staticPage.inlineStyles}
        inlineScripts={staticPage.inlineScripts}
        mainHtml={staticPage.mainHtml}
      />
    </>
  );
}
