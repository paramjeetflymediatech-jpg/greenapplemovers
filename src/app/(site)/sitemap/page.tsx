import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { buildNextMetadata, getAllBlogs, getAllSeo } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return buildNextMetadata("/sitemap", {
    title: "HTML Sitemap - Green Apple Movers Ltd.",
    description:
      "Browse every moving service, Saskatchewan service location, and relocation guide offered by Green Apple Movers Ltd.",
  });
}

function cleanLabel(title: string, route: string) {
  if (route === "/") return "Home";
  const raw = (title || route).split("|")[0].split(" - ")[0].trim();
  return raw || route;
}

export default async function HtmlSitemapPage() {
  const [seoAll, blogs] = await Promise.all([getAllSeo(), getAllBlogs(false)]);
  const entries = Object.values(seoAll).filter(
    (s) => s.inSitemap && !(s.robots || "").toLowerCase().includes("noindex")
  );

  const core = entries.filter((s) => s.category === "core");
  const services = entries.filter((s) => s.category === "service");
  const locations = entries.filter((s) => s.category === "location");

  const cardStyle: React.CSSProperties = {
    background: "#FFFFFF",
    border: "1px solid #E2E8F0",
    borderRadius: 16,
    padding: "24px 26px",
    boxShadow: "0 4px 16px rgba(13, 31, 26, 0.04)",
  };

  return (
    <div style={{ background: "#F8FAFC", paddingBottom: 72 }}>
      <section
        style={{
          background: "linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)",
          padding: "clamp(42px, 5vw, 64px) 0 32px",
          borderBottom: "1px solid #E2E8F0",
        }}
      >
        <div className="container" style={{ maxWidth: 1200, margin: "0 auto", padding: "0 20px" }}>
          <span
            style={{
              display: "inline-block",
              background: "rgba(0, 168, 89, 0.1)",
              color: "#008F4C",
              fontSize: "0.76rem",
              fontWeight: 700,
              padding: "5px 12px",
              borderRadius: 9999,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              marginBottom: 12,
            }}
          >
            SITE DIRECTORY
          </span>
          <h1
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "clamp(2rem, 3.6vw, 2.8rem)",
              color: "#0D1F1A",
              margin: "0 0 12px",
            }}
          >
            Green Apple Movers Sitemap
          </h1>
          <p style={{ color: "#475569", fontSize: "1.02rem", maxWidth: 720, margin: "0 0 20px", lineHeight: 1.6 }}>
            Complete directory of all {core.length + services.length + locations.length + blogs.length} pages across Green Apple Movers Ltd.
          </p>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: "8px 16px",
                borderRadius: 9999,
                background: "#00A859",
                color: "#FFFFFF",
                fontWeight: 600,
                fontSize: "0.85rem",
                textDecoration: "none",
              }}
            >
              XML Sitemap (/sitemap.xml)
            </a>
            <Link
              href="/robots"
              style={{
                padding: "8px 16px",
                borderRadius: 9999,
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                color: "#0F172A",
                fontWeight: 600,
                fontSize: "0.85rem",
                textDecoration: "none",
              }}
            >
              Robots Directives (/robots)
            </Link>
            <Link
              href="/llms"
              style={{
                padding: "8px 16px",
                borderRadius: 9999,
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                color: "#0F172A",
                fontWeight: 600,
                fontSize: "0.85rem",
                textDecoration: "none",
              }}
            >
              LLMs Directory (/llms)
            </Link>
          </div>
        </div>
      </section>

      <div
        className="container"
        style={{
          maxWidth: 1200,
          margin: "36px auto 0",
          padding: "0 20px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          gap: 24,
        }}
      >
        <section style={cardStyle}>
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.25rem", color: "#0D1F1A", marginTop: 0 }}>
            Core Pages ({core.length})
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
            {core.map((s) => (
              <li key={s.route}>
                <Link href={s.route} style={{ color: "#008F4C", fontWeight: 500, textDecoration: "none" }}>
                  {cleanLabel(s.title, s.route)}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section style={cardStyle}>
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.25rem", color: "#0D1F1A", marginTop: 0 }}>
            Moving Services ({services.length})
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
            {services.map((s) => (
              <li key={s.route}>
                <Link href={s.route} style={{ color: "#008F4C", fontWeight: 500, textDecoration: "none" }}>
                  {cleanLabel(s.title, s.route)}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section style={cardStyle}>
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.25rem", color: "#0D1F1A", marginTop: 0 }}>
            Service Locations ({locations.length})
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
            {locations.map((s) => (
              <li key={s.route}>
                <Link href={s.route} style={{ color: "#008F4C", fontWeight: 500, textDecoration: "none" }}>
                  {cleanLabel(s.title, s.route)}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section style={cardStyle}>
          <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.25rem", color: "#0D1F1A", marginTop: 0 }}>
            Moving Guides &amp; Blog ({blogs.length})
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
            {blogs.map((b) => (
              <li key={b.id}>
                <Link href={`/${b.slug}/`} style={{ color: "#008F4C", fontWeight: 500, textDecoration: "none" }}>
                  {b.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
