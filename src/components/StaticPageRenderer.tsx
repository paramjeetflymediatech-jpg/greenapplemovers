"use client";

import React, { useEffect, useRef } from "react";

interface StaticPageRendererProps {
  stylesheets: string[];
  inlineStyles: string[];
  inlineScripts: string[];
  mainHtml: string;
}

export function StaticPageRenderer({
  stylesheets,
  inlineStyles,
  inlineScripts,
  mainHtml,
}: StaticPageRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Execute page-specific inline scripts (e.g., gallery lightbox, testimonial expanders)
    const injected: HTMLScriptElement[] = [];
    inlineScripts.forEach((code) => {
      if (!code.trim()) return;
      const s = document.createElement("script");
      // Wrap in IIFE unless it defines global onclick handlers like openLightbox/closeLightbox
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
      {stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
      {inlineStyles.map((css, i) => (
        <style key={i} dangerouslySetInnerHTML={{ __html: css }} />
      ))}
      <div dangerouslySetInnerHTML={{ __html: mainHtml }} />
    </div>
  );
}
