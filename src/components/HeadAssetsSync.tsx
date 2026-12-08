"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function HeadAssetsSync({
  jsonLd,
  stylesheets = [],
  inlineStyles = [],
}: {
  jsonLd?: unknown[];
  stylesheets?: string[];
  inlineStyles?: string[];
}) {
  const pathname = usePathname();

  useEffect(() => {
    // Skip redundant DOM rewrite if SSR already injected this exact route's <head> scripts
    const existingForRoute = document.head.querySelector(
      `script[data-gam-jsonld="1"][data-gam-route="${CSS.escape(pathname || "/")}"]`
    );

    if (!existingForRoute && jsonLd) {
      document.head.querySelectorAll('script[data-gam-jsonld="1"]').forEach((el) => el.remove());
      jsonLd.forEach((block) => {
        const script = document.createElement("script");
        script.type = "application/ld+json";
        script.setAttribute("data-gam-jsonld", "1");
        script.setAttribute("data-gam-route", pathname || "/");
        script.textContent = JSON.stringify(block);
        document.head.appendChild(script);
      });
    }

    // Sync page-specific stylesheets in <head> on client-side navigation
    const currentHrefs = Array.from(
      document.head.querySelectorAll<HTMLLinkElement>('link[data-gam-page-css="1"]')
    ).map((l) => l.getAttribute("href") || "");

    const desiredSet = new Set(stylesheets);
    const sameSheets =
      currentHrefs.length === stylesheets.length &&
      currentHrefs.every((h) => desiredSet.has(h));

    if (!sameSheets) {
      document.head.querySelectorAll('link[data-gam-page-css="1"]').forEach((el) => el.remove());
      stylesheets.forEach((href) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        link.setAttribute("data-gam-page-css", "1");
        document.head.appendChild(link);
      });
    }

    // Sync page-specific inline <style> in <head>
    const existingStyles = document.head.querySelectorAll('style[data-gam-page-style="1"]');
    const sameInline =
      existingStyles.length === inlineStyles.length &&
      Array.from(existingStyles).every((s, idx) => s.textContent === inlineStyles[idx]);

    if (!sameInline) {
      existingStyles.forEach((el) => el.remove());
      inlineStyles.forEach((css) => {
        const style = document.createElement("style");
        style.setAttribute("data-gam-page-style", "1");
        style.textContent = css;
        document.head.appendChild(style);
      });
    }
  }, [pathname, jsonLd, stylesheets, inlineStyles]);

  return null;
}
