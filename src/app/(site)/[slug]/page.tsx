import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  buildNextMetadata,
  getAllBlogs,
  getAllFaqs,
  getBlogBySlug,
  getBlogViewConfig,
  getRouteHeadData,
  getStaticPageByRoute,
} from "@/lib/cms";
import { injectDynamicPageFaqs } from "@/lib/faq-injector";
import { getPublicTurnstileConfig } from "@/lib/turnstile";
import { HeadAssetsSync } from "@/components/HeadAssetsSync";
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
    const [allBlogs, headData, viewConfig, turnstile] = await Promise.all([
      getAllBlogs(false),
      getRouteHeadData(route),
      getBlogViewConfig(),
      getPublicTurnstileConfig(),
    ]);
    const related = allBlogs.filter((b) => b.slug !== blog.slug).slice(0, 3);
    return (
      <>
        <HeadAssetsSync jsonLd={headData.jsonLd} stylesheets={headData.stylesheets} />
        <BlogDetailClient
          post={blog}
          relatedPosts={related}
          countViews={viewConfig.countViews}
          showViews={viewConfig.showViewsOnPage && blog.showViews !== false}
          turnstile={turnstile}
        />
      </>
    );
  }

  // 2. Check static/service/location/core page
  const [staticPage, headData, pageFaqs] = await Promise.all([
    getStaticPageByRoute(route),
    getRouteHeadData(route),
    getAllFaqs(true, route),
  ]);

  if (!staticPage) {
    notFound();
  }

  const { html } = injectDynamicPageFaqs(
    route,
    staticPage.mainHtml,
    headData.jsonLd,
    pageFaqs
  );

  return (
    <StaticPageRenderer
      stylesheets={staticPage.stylesheets}
      inlineStyles={staticPage.inlineStyles}
      inlineScripts={staticPage.inlineScripts}
      mainHtml={html}
      jsonLd={headData.jsonLd}
    />
  );
}
