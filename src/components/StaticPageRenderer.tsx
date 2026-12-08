"use client";

import React, { useEffect, useRef } from "react";
import { HeadAssetsSync } from "./HeadAssetsSync";

interface StaticPageRendererProps {
  stylesheets: string[];
  inlineStyles: string[];
  inlineScripts: string[];
  mainHtml: string;
  jsonLd?: unknown[];
}

export function StaticPageRenderer({
  stylesheets,
  inlineStyles,
  inlineScripts,
  mainHtml,
  jsonLd,
}: StaticPageRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const injected: HTMLScriptElement[] = [];
    inlineScripts.forEach((code) => {
      if (!code.trim()) return;
      const s = document.createElement("script");
      s.textContent = code;
      document.body.appendChild(s);
      injected.push(s);
    });
    return () => {
      injected.forEach((s) => s.remove());
    };
  }, [inlineScripts, mainHtml]);

  return (
    <div ref={containerRef}>
      <HeadAssetsSync
        jsonLd={jsonLd}
        stylesheets={stylesheets}
        inlineStyles={inlineStyles}
      />
      <div dangerouslySetInnerHTML={{ __html: mainHtml }} />
    </div>
  );
}
