import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { buildRobotsTxt } from "@/lib/cms";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Robots.txt Directives - Green Apple Movers Ltd.",
  description: "Search engine crawler directives and indexing rules for Green Apple Movers Ltd.",
  robots: { index: false, follow: true },
};

export default async function RobotsViewerPage() {
  const { content, config } = await buildRobotsTxt();

  return (
    <div style={{ background: "#F8FAFC", padding: "48px 20px 72px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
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
                CRAWLER POLICY ({config.robotsTxtMode === "custom" ? "CUSTOM" : "DYNAMIC"})
              </span>
              <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "1.9rem", margin: 0, color: "#0D1F1A" }}>
                Robots.txt Directives
              </h1>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a
                href="/robots.txt"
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
                Open Raw /robots.txt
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
            Live crawler directives served at <code>/robots.txt</code>. Editable directly from the Admin Panel.
          </p>

          <pre
            style={{
              background: "#0D1F1A",
              color: "#E2E8F0",
              padding: "20px 22px",
              borderRadius: 12,
              overflowX: "auto",
              fontSize: "0.9rem",
              lineHeight: 1.65,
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
