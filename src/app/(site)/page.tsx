import React from "react";
import type { Metadata } from "next";
import { buildNextMetadata, getSeoForRoute, getStaticPageByRoute } from "@/lib/cms";
import { JsonLdScript } from "@/components/JsonLdScript";
import { StaticPageRenderer } from "@/components/StaticPageRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildNextMetadata("/");
}

export default async function HomePage() {
  const [page, seo] = await Promise.all([
    getStaticPageByRoute("/"),
    getSeoForRoute("/"),
  ]);

  if (!page) {
    return (
      <div style={{ padding: "80px 20px", textAlign: "center" }}>
        <h1>Green Apple Movers Ltd.</h1>
        <p>Homepage content not found.</p>
      </div>
    );
  }

  return (
    <>
      <JsonLdScript blocks={seo?.jsonLd} />
      <StaticPageRenderer
        stylesheets={page.stylesheets}
        inlineStyles={page.inlineStyles}
        inlineScripts={page.inlineScripts}
        mainHtml={page.mainHtml}
      />
    </>
  );
}
