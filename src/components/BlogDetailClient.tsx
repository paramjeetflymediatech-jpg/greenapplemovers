"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { BlogPost } from "@/lib/cms";
import type { PublicTurnstileConfig } from "@/lib/turnstile";
import { TurnstileWidget } from "./TurnstileWidget";

const recentViewHits = new Map<string, number>();

function EyeIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function BlogDetailClient({
  post,
  relatedPosts,
  countViews = true,
  showViews = true,
  turnstile,
}: {
  post: BlogPost;
  relatedPosts: BlogPost[];
  countViews?: boolean;
  showViews?: boolean;
  turnstile?: PublicTurnstileConfig;
}) {
  const [views, setViews] = useState<number>(post.views ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  useEffect(() => {
    setViews(post.views ?? 0);
    if (!countViews || !post.slug) return;

    const now = Date.now();
    const lastHit = recentViewHits.get(post.slug) ?? 0;
    if (now - lastHit < 2000) return;
    recentViewHits.set(post.slug, now);

    let cancelled = false;
    fetch("/api/blogs/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: post.slug }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { views?: number } | null) => {
        if (!cancelled && typeof data?.views === "number") {
          setViews(data.views);
        }
      })
      .catch(() => {
        // Non-blocking telemetry
      });

    return () => {
      cancelled = true;
    };
  }, [post.slug, post.views, countViews]);

  async function handleQuickQuote(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const requiresTurnstile = Boolean(turnstile?.enabled && turnstile.siteKey);
    if (requiresTurnstile && !turnstileToken) {
      setStatusMsg({ ok: false, text: "Please complete the security check before submitting." });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    const form = e.currentTarget;
    try {
      const fd = new FormData(form);
      fd.set("source", `blog:${post.slug}`);
      if (requiresTurnstile && turnstileToken) {
        fd.set("cf-turnstile-response", turnstileToken);
      }
      const res = await fetch("/api/leads", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (res.ok && data.ok) {
        setStatusMsg({ ok: true, text: data.message || "Quote request received!" });
        form.reset();
      } else {
        setStatusMsg({ ok: false, text: data.error || "Please check your inputs." });
      }
    } catch {
      setStatusMsg({ ok: false, text: "Network error. Please call +1 (639) 554-4990." });
    } finally {
      if (requiresTurnstile) {
        setTurnstileResetKey((k) => k + 1);
      }
      setSubmitting(false);
    }
  }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
.blog-detail-wrapper { background: #ffffff; }
.blog-detail-hero {
  background: linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%);
  padding: clamp(36px, 5vw, 60px) 0 30px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.06);
}
.blog-hero-inner { max-width: 1240px; margin: 0 auto; padding: 0 20px; }
.blog-breadcrumb {
  display: inline-flex; align-items: center; gap: 8px; font-size: 0.84rem; color: #64748b;
  background: #ffffff; padding: 6px 16px; border-radius: 9999px; border: 1px solid #e2e8f0; margin-bottom: 18px;
}
.blog-breadcrumb a { color: #64748b; text-decoration: none; }
.blog-breadcrumb a:hover { color: #00a859; }
.blog-hero-title {
  font-family: var(--font-heading, inherit); font-size: clamp(2rem, 3.6vw, 2.9rem);
  color: #0d1f1a; font-weight: 700; line-height: 1.22; margin: 0 0 16px; max-width: 980px;
}
.blog-hero-meta { display: flex; align-items: center; gap: 16px; font-size: 0.88rem; color: #64748b; flex-wrap: wrap; }
.blog-hero-pill {
  background: rgba(0, 168, 89, 0.1); color: #008f4c; font-weight: 700; padding: 4px 12px;
  border-radius: 999px; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em;
}
.blog-main-grid {
  max-width: 1240px; margin: 40px auto clamp(50px, 8vw, 80px); padding: 0 20px;
  display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 48px; align-items: start;
}
@media (max-width: 992px) {
  .blog-main-grid { grid-template-columns: 1fr; gap: 40px; }
  .blog-sticky-sidebar { position: static; }
}
.blog-content-area { min-width: 0; }
.blog-featured-banner {
  width: 100%; border-radius: 20px; overflow: hidden; background: #f8fafc;
  border: 1px solid #e2e8f0; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05); margin-bottom: 34px; text-align: center;
}
.blog-featured-banner img { width: 100%; max-height: 520px; object-fit: contain; display: block; margin: 0 auto; }
.blog-rendered-content { font-size: 1.05rem; line-height: 1.85; color: #334155; overflow-wrap: anywhere; }
.blog-rendered-content img { max-width: 100%; height: auto; }
.blog-rendered-content table { display: block; overflow-x: auto; max-width: 100%; }
.blog-rendered-content h2, .blog-rendered-content h3, .blog-rendered-content h4 {
  font-family: var(--font-heading, inherit); color: #0d1f1a; font-weight: 700; line-height: 1.3; margin: 36px 0 16px;
}
.blog-rendered-content h2 { font-size: clamp(1.5rem, 2.3vw, 1.95rem); padding-bottom: 8px; border-bottom: 2px solid #f1f5f9; }
.blog-rendered-content h3 { font-size: clamp(1.25rem, 1.8vw, 1.5rem); }
.blog-rendered-content p { margin: 0 0 20px; }
.blog-rendered-content ul, .blog-rendered-content ol { margin: 0 0 24px; padding-left: 24px; }
.blog-rendered-content li { margin-bottom: 8px; }
.blog-rendered-content blockquote {
  margin: 28px 0; padding: 18px 24px; background: #f8fafc; border-left: 4px solid #00a859;
  border-radius: 0 14px 14px 0; font-style: italic; color: #1e293b;
}
.blog-sticky-sidebar { position: sticky; top: 96px; display: flex; flex-direction: column; gap: 24px; }
.blog-sidebar-card {
  background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 26px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04);
}
.blog-sidebar-form-card {
  background: linear-gradient(145deg, #ffffff 0%, #f7fff9 100%);
  border: 1px solid rgba(0, 168, 89, 0.25); box-shadow: 0 16px 36px rgba(0, 168, 89, 0.08);
}
.blog-field-label { font-size: 0.78rem; font-weight: 600; color: #334155; display: block; margin-bottom: 4px; }
.blog-field-input {
  width: 100%; padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 10px;
  font-size: 0.92rem; background: #ffffff; color: #0f172a; outline: none; box-sizing: border-box;
}
.blog-field-input:focus { border-color: #00a859; box-shadow: 0 0 0 3px rgba(0, 168, 89, 0.12); }
.blog-submit-btn {
  width: 100%; background: #00a859; color: #ffffff; border: none; padding: 13px 18px;
  border-radius: 999px; font-weight: 700; font-size: 0.95rem; cursor: pointer;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  box-shadow: 0 8px 20px rgba(0, 168, 89, 0.25);
}
.blog-submit-btn:hover { background: #008f4c; }
          `,
        }}
      />

      <article className="blog-detail-wrapper">
        <header className="blog-detail-hero">
          <div className="blog-hero-inner">
            <nav className="blog-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span>/</span>
              <Link href="/blog/">Blog</Link>
              <span>/</span>
              <span style={{ color: "#00a859", fontWeight: 600 }}>{post.category}</span>
            </nav>

            <h1 className="blog-hero-title">{post.title}</h1>

            <div className="blog-hero-meta">
              <span className="blog-hero-pill">{post.category}</span>
              <span>{formatDate(post.publishedAt)}</span>
              <span>&bull;</span>
              <span>By {post.author}</span>
              <span>&bull;</span>
              <span>{post.readTime}</span>
              {showViews && (
                <>
                  <span>&bull;</span>
                  <span
                    data-testid="blog-view-count"
                    style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 600, color: "#0f172a" }}
                  >
                    <EyeIcon />
                    {views.toLocaleString()} {views === 1 ? "view" : "views"}
                  </span>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="blog-main-grid">
          <div className="blog-content-area">
            {post.featuredImage && (
              <div className="blog-featured-banner">
                <img src={post.featuredImage} alt={post.title} loading="eager" />
              </div>
            )}

            <div
              className="blog-rendered-content"
              dangerouslySetInnerHTML={{ __html: post.contentHtml }}
            />

            {post.faqs && post.faqs.length > 0 && (
              <section
                aria-labelledby="blog-faq-heading"
                style={{
                  marginTop: 44,
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: 18,
                  padding: "24px 26px",
                }}
              >
                <h2
                  id="blog-faq-heading"
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: "1.45rem",
                    color: "#0D1F1A",
                    margin: "0 0 18px",
                  }}
                >
                  Frequently Asked Questions
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {post.faqs.map((faq, idx) => (
                    <details
                      key={idx}
                      style={{
                        background: "#FFFFFF",
                        border: "1px solid #E2E8F0",
                        borderRadius: 12,
                        overflow: "hidden",
                      }}
                    >
                      <summary
                        style={{
                          color: "#0D1F1A",
                          fontWeight: 700,
                          padding: "16px 20px",
                          cursor: "pointer",
                          fontSize: "0.98rem",
                        }}
                      >
                        {faq.question}
                      </summary>
                      <div style={{ borderTop: "1px solid #F1F5F9", padding: "14px 20px 18px" }}>
                        <p style={{ color: "#475569", fontSize: "0.94rem", lineHeight: 1.7, margin: 0 }}>
                          {faq.answer}
                        </p>
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {/* Author Box */}
            <div
              style={{
                marginTop: 48,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 18,
                padding: 24,
                display: "flex",
                alignItems: "center",
                gap: 20,
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "#00a859",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.3rem",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                GA
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <h4 style={{ fontSize: "1.05rem", color: "#0d1f1a", margin: "0 0 4px", fontFamily: "var(--font-heading)" }}>
                  Written by {post.author}
                </h4>
                <p style={{ fontSize: "0.88rem", color: "#64748b", lineHeight: 1.5, margin: 0 }}>
                  Green Apple Movers relocation specialist providing verified moving procedures, packing advice, and logistics guidance for Saskatchewan and Canadian relocations.
                </p>
              </div>
            </div>
          </div>

          <aside className="blog-sticky-sidebar">
            <div className="blog-sidebar-card blog-sidebar-form-card">
              <h3 style={{ fontFamily: "var(--font-heading)", fontSize: "1.3rem", color: "#0D1F1A", margin: "0 0 6px" }}>
                Get a Free Moving Quote
              </h3>
              <p style={{ fontSize: "0.86rem", color: "#64748B", margin: "0 0 18px", lineHeight: 1.5 }}>
                24/7 dispatch across Regina, Saskatchewan &amp; cross-Canada. No hidden fees.
              </p>

              <form onSubmit={handleQuickQuote} data-native-submit="1" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label htmlFor="blog-q-name" className="blog-field-label">Full Name *</label>
                  <input id="blog-q-name" name="name" type="text" required className="blog-field-input" placeholder="Jane Doe" autoComplete="name" />
                </div>
                <div>
                  <label htmlFor="blog-q-phone" className="blog-field-label">Phone Number *</label>
                  <input id="blog-q-phone" name="phone" type="tel" required className="blog-field-input" placeholder="(639) 555-0123" autoComplete="tel" />
                </div>
                <div>
                  <label htmlFor="blog-q-email" className="blog-field-label">Email Address *</label>
                  <input id="blog-q-email" name="email" type="email" required className="blog-field-input" placeholder="you@example.com" autoComplete="email" />
                </div>
                <div>
                  <label htmlFor="blog-q-from" className="blog-field-label">Moving From</label>
                  <input id="blog-q-from" name="move_from" type="text" className="blog-field-input" placeholder="Regina, SK" />
                </div>
                <div>
                  <label htmlFor="blog-q-to" className="blog-field-label">Moving To</label>
                  <input id="blog-q-to" name="move_to" type="text" className="blog-field-input" placeholder="Destination city" />
                </div>
                <div>
                  <label htmlFor="blog-q-msg" className="blog-field-label">Move Details</label>
                  <textarea id="blog-q-msg" name="message" rows={3} className="blog-field-input" placeholder="Home size, preferred date..." />
                </div>
                {turnstile?.enabled && turnstile.siteKey && (
                  <TurnstileWidget
                    siteKey={turnstile.siteKey}
                    theme={turnstile.theme}
                    resetKey={turnstileResetKey}
                    onToken={setTurnstileToken}
                  />
                )}
                <button type="submit" disabled={submitting} className="blog-submit-btn">
                  {submitting ? "Sending..." : "Request Free Estimate"}
                </button>
                {statusMsg && (
                  <div
                    role="status"
                    aria-live="polite"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      fontSize: "0.84rem",
                      background: statusMsg.ok ? "#ECFDF5" : "#FEF2F2",
                      color: statusMsg.ok ? "#065F46" : "#991B1B",
                      border: `1px solid ${statusMsg.ok ? "#A7F3D0" : "#FECACA"}`,
                    }}
                  >
                    {statusMsg.text}
                  </div>
                )}
              </form>
            </div>

            <div className="blog-sidebar-card" style={{ padding: "22px 24px" }}>
              <h4 style={{ fontSize: "0.92rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#0d1f1a", margin: "0 0 12px" }}>
                Why Green Apple Movers
              </h4>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                <li style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.88rem", color: "#334155" }}>
                  <span style={{ color: "#00a859", fontWeight: 800 }}>✓</span> Full Cargo &amp; Liability Insurance
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.88rem", color: "#334155" }}>
                  <span style={{ color: "#00a859", fontWeight: 800 }}>✓</span> 24/7 Active Dispatch Telemetry
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.88rem", color: "#334155" }}>
                  <span style={{ color: "#00a859", fontWeight: 800 }}>✓</span> Transparent Guaranteed Pricing
                </li>
              </ul>
            </div>

            {relatedPosts.length > 0 && (
              <div className="blog-sidebar-card" style={{ padding: "20px 24px" }}>
                <h4 style={{ fontSize: "0.92rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#0d1f1a", margin: "0 0 14px" }}>
                  More Moving Guides
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {relatedPosts.map((rp) => (
                    <Link
                      key={rp.id}
                      href={`/${rp.slug}/`}
                      style={{ textDecoration: "none", display: "flex", gap: 12, alignItems: "center" }}
                    >
                      <img
                        src={rp.featuredImage || "/assets/images/about-canada-boxes.png"}
                        alt={rp.title}
                        style={{ width: 52, height: 52, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
                        loading="lazy"
                      />
                      <div>
                        <h5 style={{ fontSize: "0.88rem", color: "#0d1f1a", lineHeight: 1.35, margin: "0 0 3px", fontWeight: 600 }}>
                          {rp.title}
                        </h5>
                        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{formatDate(rp.publishedAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </article>
    </>
  );
}
