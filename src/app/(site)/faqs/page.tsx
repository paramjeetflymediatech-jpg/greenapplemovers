import React from "react";
import type { Metadata } from "next";
import { buildNextMetadata, getAllFaqs, getSeoForRoute } from "@/lib/cms";
import { JsonLdScript } from "@/components/JsonLdScript";
import { FaqsClient } from "@/components/FaqsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildNextMetadata("/faqs", {
    title: "Frequently Asked Questions - Green Apple Movers",
    description:
      "Get helpful answers to common questions about residential moving, commercial moving, pricing, insurance, and packing in Regina & across Canada.",
  });
}

export default async function FaqsPage() {
  const [faqs, seo] = await Promise.all([
    getAllFaqs(true),
    getSeoForRoute("/faqs"),
  ]);

  const dynamicFaqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      },
    })),
  };

  // Merge non-FAQPage schemas from seo.json with the live dynamic FAQPage schema
  const baseSchemas = (seo?.jsonLd || []).filter(
    (b) => !(typeof b === "object" && b !== null && (b as Record<string, unknown>)["@type"] === "FAQPage")
  );

  return (
    <>
      <JsonLdScript blocks={[...baseSchemas, dynamicFaqSchema]} />
      <FaqsClient faqs={faqs} />
    </>
  );
}
