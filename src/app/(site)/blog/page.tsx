import React from "react";
import type { Metadata } from "next";
import { buildNextMetadata, getAllBlogs, getSeoForRoute } from "@/lib/cms";
import { JsonLdScript } from "@/components/JsonLdScript";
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
  const [blogs, seo] = await Promise.all([
    getAllBlogs(false),
    getSeoForRoute("/blog"),
  ]);

  return (
    <>
      <JsonLdScript blocks={seo?.jsonLd} />
      <BlogsIndexClient blogs={blogs} />
    </>
  );
}
