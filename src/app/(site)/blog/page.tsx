import React from "react";
import type { Metadata } from "next";
import { buildNextMetadata, getAllBlogs, getBlogViewConfig, getRouteHeadData } from "@/lib/cms";
import { HeadAssetsSync } from "@/components/HeadAssetsSync";
import { BlogsIndexClient } from "@/components/BlogsIndexClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildNextMetadata("/blog", {
    title: "Blog - Green Apple Movers",
    description:
      "Check out our moving blog for smart move tips and a step-by-step guide to make your move easier, more organized, and completely stress-free.",
  });
}

export default async function BlogIndexPage() {
  const [blogs, headData, viewConfig] = await Promise.all([
    getAllBlogs(false),
    getRouteHeadData("/blog"),
    getBlogViewConfig(),
  ]);

  return (
    <>
      <HeadAssetsSync jsonLd={headData.jsonLd} stylesheets={headData.stylesheets} />
      <BlogsIndexClient blogs={blogs} showViews={viewConfig.showViewsOnPage} />
    </>
  );
}
