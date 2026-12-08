import type { FaqItem } from "./cms";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatAnswerHtml(answer: string): string {
  const trimmed = answer.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("<") ? trimmed : `<p>${escapeHtml(trimmed)}</p>`;
}

/**
 * Replaces a <div> container's inner HTML by tracking nested <div> depth.
 */
function replaceDivInnerByMarker(html: string, openMarkerRegex: RegExp, newInner: string): string | null {
  const m = openMarkerRegex.exec(html);
  if (!m) return null;
  const startInner = m.index + m[0].length;
  let depth = 1;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = startInner;

  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(html)) !== null) {
    if (match[0].startsWith("</")) {
      depth--;
      if (depth === 0) {
        return html.slice(0, startInner) + "\n" + newInner + "\n" + html.slice(match.index);
      }
    } else {
      depth++;
    }
  }
  return null;
}

export function injectDynamicPageFaqs(
  route: string,
  mainHtml: string,
  seoJsonLd: unknown[] | undefined,
  faqs: FaqItem[]
): { html: string; jsonLd: unknown[] } {
  const baseSchemas = (seoJsonLd || []).filter(
    (b) => !(typeof b === "object" && b !== null && (b as Record<string, unknown>)["@type"] === "FAQPage")
  );

  if (!faqs || faqs.length === 0) {
    return { html: mainHtml, jsonLd: seoJsonLd || [] };
  }

  const faqSchema = {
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

  const jsonLd = [...baseSchemas, faqSchema];

  // 1. Homepage FAQ container
  if (route === "/") {
    const itemsHtml = faqs
      .map((faq, idx) => {
        const isFirst = idx === 0;
        return `
      <div class="faq-item-row${isFirst ? " active" : ""}">
        <button type="button" class="faq-trigger-btn" aria-expanded="${isFirst ? "true" : "false"}">
          <span>${idx + 1}. ${escapeHtml(faq.question)}</span>
          <span class="faq-icon-cross" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </span>
        </button>
        <div class="faq-body-drawer"${isFirst ? ' style="max-height: 600px;"' : ""}>
          <div class="faq-body-content">
            ${formatAnswerHtml(faq.answer)}
          </div>
        </div>
      </div>`;
      })
      .join("\n");

    const updated = replaceDivInnerByMarker(mainHtml, /<div\s+class="faq-accordion-wrap"[^>]*>/i, itemsHtml);
    if (updated) return { html: updated, jsonLd };
  }

  // 2. About Us FAQ container
  if (route === "/about-us") {
    const itemsHtml = faqs
      .map((faq, idx) => {
        const isFirst = idx === 0;
        return `
      <div class="about-faq-item${isFirst ? " active" : ""}">
        <button type="button" class="about-faq-trigger" aria-expanded="${isFirst ? "true" : "false"}">
          <span>${escapeHtml(faq.question)}</span>
          <span class="about-faq-icon" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </span>
        </button>
        <div class="about-faq-drawer"${isFirst ? ' style="max-height: 600px;"' : ""}>
          <div class="about-faq-body">
            ${formatAnswerHtml(faq.answer)}
          </div>
        </div>
      </div>`;
      })
      .join("\n");

    const updated = replaceDivInnerByMarker(mainHtml, /<div\s+class="about-faq-accordion-wrap"[^>]*>/i, itemsHtml);
    if (updated) return { html: updated, jsonLd };
  }

  // 3. Service pages (.hm-faq-list)
  if (/<div\s+class="hm-faq-list"[^>]*>/i.test(mainHtml)) {
    const itemsHtml = faqs
      .map(
        (faq, idx) => `
          <details class="hm-faq-item"${idx === 0 ? " open" : ""}>
            <summary>
              <span>${escapeHtml(faq.question)}</span>
              <span class="hm-faq-toggle" aria-hidden="true"></span>
            </summary>
            <div class="hm-faq-answer">
              ${formatAnswerHtml(faq.answer)}
            </div>
          </details>`
      )
      .join("\n");

    const updated = replaceDivInnerByMarker(mainHtml, /<div\s+class="hm-faq-list"[^>]*>/i, itemsHtml);
    if (updated) return { html: updated, jsonLd };
  }

  // 4. Location pages (.hm-accordion)
  if (/<div\s+class="hm-accordion"[^>]*>/i.test(mainHtml)) {
    const itemsHtml = faqs
      .map(
        (faq, idx) => `
          <details class="hm-accordion-item"${idx === 0 ? " open" : ""} style="margin-bottom: 12px; background: #ffffff !important; border: 1px solid rgba(15,23,42,0.1) !important; border-radius: 12px;">
            <summary class="hm-accordion-trigger" style="color: #0d1f1a !important; font-weight: 700 !important;">
              <span style="color: #0d1f1a !important;">${escapeHtml(faq.question)}</span>
              <span class="hm-accordion-icon" aria-hidden="true" style="background: #f1f5f9 !important; color: #0d1f1a !important;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </span>
            </summary>
            <div class="hm-accordion-body">
              <div class="hm-accordion-content">
                ${formatAnswerHtml(faq.answer)}
              </div>
            </div>
          </details>`
      )
      .join("\n");

    const updated = replaceDivInnerByMarker(mainHtml, /<div\s+class="hm-accordion"[^>]*>/i, itemsHtml);
    if (updated) return { html: updated, jsonLd };
  }

  // 5. Fallback for pages without an existing FAQ container (e.g. /contact-us, /location, /license, etc.)
  const appendedSection = `
<section style="padding: clamp(48px, 6vw, 72px) 20px; background: #f8faf9; border-top: 1px solid rgba(15,23,42,0.08);" id="faqs">
  <div style="max-width: 920px; margin: 0 auto;">
    <div style="text-align: center; margin-bottom: 28px;">
      <span style="display: inline-block; color: #008f4c; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 8px;">CLEAR ANSWERS</span>
      <h2 style="font-family: var(--font-heading); font-size: clamp(1.6rem, 2.5vw, 2.2rem); color: #0d1f1a; margin: 0;">Frequently Asked Questions</h2>
    </div>
    <div style="display: flex; flex-direction: column; gap: 10px;">
      ${faqs
        .map(
          (faq, idx) => `
      <details${idx === 0 ? " open" : ""} style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <summary style="padding: 18px 20px; font-family: var(--font-heading); font-size: 1.05rem; font-weight: 600; color: #0d1f1a; cursor: pointer;">
          ${escapeHtml(faq.question)}
        </summary>
        <div style="padding: 0 20px 18px; color: #475569; font-size: 0.95rem; line-height: 1.75; border-top: 1px solid #f1f5f9;">
          ${formatAnswerHtml(faq.answer)}
        </div>
      </details>`
        )
        .join("\n")}
    </div>
  </div>
</section>`;

  return { html: mainHtml + "\n" + appendedSection, jsonLd };
}
