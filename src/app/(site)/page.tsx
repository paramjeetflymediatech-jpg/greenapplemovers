import React from "react";
import type { Metadata } from "next";
import {
  buildNextMetadata,
  getAllFaqs,
  getRouteHeadData,
  getStaticPageByRoute,
} from "@/lib/cms";
import { injectDynamicPageFaqs } from "@/lib/faq-injector";
import { StaticPageRenderer } from "@/components/StaticPageRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildNextMetadata("/");
}

export default async function HomePage() {
  const [page, headData, faqs] = await Promise.all([
    getStaticPageByRoute("/"),
    getRouteHeadData("/"),
    getAllFaqs(true, "/"),
  ]);

  if (!page) {
    return (
      <div style={{ padding: "80px 20px", textAlign: "center" }}>
        <h1>Green Apple Movers Ltd.</h1>
        <p>Homepage content not found.</p>
      </div>
    );
  }

  const { html } = injectDynamicPageFaqs("/", page.mainHtml, headData.jsonLd, faqs);

  return (
    <StaticPageRenderer
      stylesheets={page.stylesheets}
      inlineStyles={page.inlineStyles}
      inlineScripts={page.inlineScripts}
      mainHtml={html}
      jsonLd={headData.jsonLd}
    />
  );
}
