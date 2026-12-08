import React from "react";
import type { Metadata } from "next";
import { buildNextMetadata, getAllFaqs, getRouteHeadData } from "@/lib/cms";
import { HeadAssetsSync } from "@/components/HeadAssetsSync";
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
  const [faqs, headData] = await Promise.all([
    getAllFaqs(true, "/faqs"),
    getRouteHeadData("/faqs"),
  ]);

  return (
    <>
      <HeadAssetsSync jsonLd={headData.jsonLd} stylesheets={headData.stylesheets} />
      <FaqsClient faqs={faqs} />
    </>
  );
}
