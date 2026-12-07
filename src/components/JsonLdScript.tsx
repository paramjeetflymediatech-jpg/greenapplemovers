import React from "react";
import { getBaseUrl, rebaseUrl } from "@/lib/cms";

function rebaseJsonValue(val: unknown, baseUrl: string): unknown {
  if (typeof val === "string") {
    if (val.startsWith("https://greenapplemovers.ca") || val.startsWith("http://greenapplemovers.ca")) {
      return rebaseUrl(val, baseUrl);
    }
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => rebaseJsonValue(item, baseUrl));
  }
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = rebaseJsonValue(v, baseUrl);
    }
    return out;
  }
  return val;
}

export async function JsonLdScript({ blocks }: { blocks: unknown[] | undefined }) {
  if (!blocks || blocks.length === 0) return null;
  const baseUrl = await getBaseUrl();
  return (
    <>
      {blocks.map((block, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(rebaseJsonValue(block, baseUrl)) }}
        />
      ))}
    </>
  );
}
