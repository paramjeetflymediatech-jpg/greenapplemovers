import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { buildLlmsTxt } from "@/lib/cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "LLMs Directory (llms.txt) - Green Apple Movers Ltd.",
  description:
    "Machine-readable company profile, moving services, Saskatchewan service areas, and guides for AI assistants and LLMs.",
  robots: { index: false, follow: true },
};

export default async function LlmsViewerPage() {
  const { content, config } = await buildLlmsTxt();

  return (
    <div style={{ background: "#F8FAFC", padding: "48px 20px 72px" }}>
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: 18,
            padding: "clamp(18px, 4vw, 28px) clamp(18px, 4vw, 30px)",
            boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
            <div>
              <span
                style={{
                  display: "inline-block",
                  background: "rgba(0, 168, 89, 0.1)",
                  color: "#008F4C",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: 9999,
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                AI DISCOVERY ({config.llmsTxtMode === "custom" ? "CUSTOM" : "DYNAMIC FROM MYSQL"})
              </span>
              <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "1.9rem", margin: 0, color: "#0D1F1A" }}>
                LLMs.txt Directory
              </h1>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: "9px 16px",
                  borderRadius: 9999,
                  background: "#00A859",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "0.86rem",
                  textDecoration: "none",
                }}
              >
                Open Raw /llms.txt
              </a>
              <Link
                href="/sitemap"
                style={{
                  padding: "9px 16px",
                  borderRadius: 9999,
                  background: "#FFFFFF",
                  border: "1px solid #CBD5E1",
                  color: "#0F172A",
                  fontWeight: 600,
                  fontSize: "0.86rem",
                  textDecoration: "none",
                }}
              >
                HTML Sitemap
              </Link>
            </div>
          </div>

          <p style={{ color: "#475569", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: 18 }}>
            Structured Markdown directory served at <code>/llms.txt</code> for AI search engines and LLM crawlers. Automatically updates whenever you publish blogs, FAQs, or SEO routes.
          </p>

          <pre
            style={{
              background: "#0D1F1A",
              color: "#E2E8F0",
              padding: "20px 22px",
              borderRadius: 12,
              overflowX: "auto",
              fontSize: "0.85rem",
              lineHeight: 1.6,
              whiteSpace: "pre-wrap",
              margin: 0,
            }}
          >
            {content}
          </pre>
        </div>
      </div>
    </div>
  );
}
