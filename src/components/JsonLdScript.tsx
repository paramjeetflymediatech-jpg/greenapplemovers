import React from "react";

export function JsonLdScript({ blocks }: { blocks: unknown[] | undefined }) {
  if (!blocks || blocks.length === 0) return null;
  return (
    <>
      {blocks.map((block, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
        />
      ))}
    </>
  );
}
