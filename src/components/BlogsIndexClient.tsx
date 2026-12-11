"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { BlogPost } from "@/lib/cms";
import { Pagination } from "./Pagination";

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function BlogsIndexClient({
  blogs,
  showViews = true,
}: {
  blogs: BlogPost[];
  showViews?: boolean;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 9;
  const gridRef = useRef<HTMLElement>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    blogs.forEach((b) => {
      if (b.category) set.add(b.category);
    });
    return Array.from(set);
  }, [blogs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blogs.filter((b) => {
      const catOk = selectedCategory === "All" || b.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.excerpt.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [blogs, selectedCategory, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedBlogs = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      {/* Hero Header */}
      <section
        style={{
          background: "linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)",
          padding: "clamp(48px, 6vw, 76px) 0 36px",
          borderBottom: "1px solid rgba(15, 23, 42, 0.06)",
        }}
      >
        <div className="container" style={{ maxWidth: 1200, margin: "0 auto", padding: "0 20px" }}>
          <div style={{ textAlign: "center", maxWidth: 760, margin: "0 auto" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(0, 168, 89, 0.1)",
                color: "#008F4C",
                fontSize: "0.78rem",
                fontWeight: 700,
                padding: "6px 14px",
                borderRadius: 9999,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: 16,
              }}
            >
              MOVING INSIGHTS &amp; GUIDES
            </span>
            <h1
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: "clamp(2.1rem, 4vw, 3rem)",
                color: "#0D1F1A",
                fontWeight: 700,
                lineHeight: 1.18,
                marginBottom: 14,
              }}
            >
              Relocation Guides &amp; Moving Advice
            </h1>
            <p style={{ fontSize: "1.05rem", color: "#475569", lineHeight: 1.65, marginBottom: 28 }}>
              Practical tips, checklists, and long-distance moving guides curated by Green Apple Movers Ltd. in Regina, Saskatchewan.
            </p>

            {/* Search & Category Filter */}
            <search>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 12,
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 18,
                }}
              >
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search moving guides, cities, or tips..."
                  aria-label="Search blog articles"
                  style={{
                    width: "100%",
                    maxWidth: 420,
                    padding: "12px 18px",
                    borderRadius: 9999,
                    border: "1px solid #CBD5E1",
                    background: "#FFFFFF",
                    fontSize: "0.95rem",
                    color: "#0F172A",
                    outline: "none",
                  }}
                />
              </div>
            </search>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setPage(1);
                    }}
                    style={{
                      padding: "8px 16px",
                      borderRadius: 9999,
                      border: active ? "1px solid #00A859" : "1px solid #E2E8F0",
                      background: active ? "#00A859" : "#FFFFFF",
                      color: active ? "#FFFFFF" : "#334155",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Blog Cards Grid */}
      <section ref={gridRef} style={{ padding: "48px 0 80px", background: "#FFFFFF" }}>
        <div className="container" style={{ maxWidth: 1240, margin: "0 auto", padding: "0 20px" }}>
          {filtered.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "60px 20px",
                background: "#F8FAFC",
                borderRadius: 16,
                border: "1px solid #E2E8F0",
              }}
            >
              <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.4rem", color: "#0D1F1A", marginBottom: 8 }}>
                No matching guides found
              </h2>
              <p style={{ color: "#64748B", marginBottom: 16 }}>
                Try another search term or clear your category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedCategory("All");
                  setPage(1);
                }}
                style={{
                  background: "#00A859",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: 9999,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
                  gap: 28,
                }}
              >
                {pagedBlogs.map((post) => (
                <article
                  key={post.id}
                  style={{
                    background: "#FAFCFB",
                    border: "1px solid rgba(15, 23, 42, 0.08)",
                    borderRadius: 14,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    boxShadow: "0 4px 16px rgba(13, 31, 26, 0.04)",
                  }}
                >
                  <Link
                    href={`/${post.slug}/`}
                    style={{
                      display: "block",
                      position: "relative",
                      height: 210,
                      overflow: "hidden",
                      background: "#E2E8F0",
                    }}
                  >
                    <img
                      src={post.featuredImage || "/assets/images/about-canada-boxes.png"}
                      alt={post.title}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      loading="lazy"
                    />
                    <span
                      style={{
                        position: "absolute",
                        top: 12,
                        left: 12,
                        background: "rgba(7, 31, 22, 0.85)",
                        color: "#34D399",
                        fontSize: "0.725rem",
                        fontWeight: 700,
                        padding: "4px 10px",
                        borderRadius: 9999,
                        textTransform: "uppercase",
                      }}
                    >
                      {post.category}
                    </span>
                  </Link>

                  <div style={{ padding: 24, display: "flex", flexDirection: "column", flex: 1 }}>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "#64748B",
                        marginBottom: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span>{formatDate(post.publishedAt)}</span>
                      <span>&bull;</span>
                      <span>By {post.author}</span>
                      {post.faqs && post.faqs.length > 0 && (
                        <>
                          <span>&bull;</span>
                          <span style={{ color: "#059669", fontWeight: 600 }}>+ FAQs</span>
                        </>
                      )}
                    </div>

                    <h2
                      style={{
                        fontFamily: "var(--font-heading)",
                        fontSize: "1.25rem",
                        fontWeight: 600,
                        color: "#0D1F1A",
                        lineHeight: 1.35,
                        marginBottom: 12,
                      }}
                    >
                      <Link href={`/${post.slug}/`} style={{ color: "inherit", textDecoration: "none" }}>
                        {post.title}
                      </Link>
                    </h2>

                    <p
                      style={{
                        fontSize: "0.875rem",
                        color: "#64748B",
                        lineHeight: 1.6,
                        marginBottom: 20,
                        flex: 1,
                      }}
                    >
                      {post.excerpt}
                    </p>

                    <div
                      style={{
                        paddingTop: 14,
                        borderTop: "1px solid rgba(15, 23, 42, 0.06)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Link
                        href={`/${post.slug}/`}
                        style={{
                          color: "#00A859",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        Read Complete Guide &rarr;
                      </Link>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 10, fontSize: "0.75rem", color: "#64748B" }}>
                        {showViews && post.showViews !== false && (
                          <span
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600 }}
                            title={`${(post.views ?? 0).toLocaleString()} ${(post.views ?? 0) === 1 ? "view" : "views"}`}
                          >
                            <svg
                              width="13"
                              height="13"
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
                            {(post.views ?? 0).toLocaleString()}
                          </span>
                        )}
                        <span style={{ color: "#94A3B8" }}>{post.readTime}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
              </div>
              <div style={{ marginTop: 18 }}>
                <Pagination
                  currentPage={safePage}
                  totalItems={filtered.length}
                  pageSize={pageSize}
                  onPageChange={handlePageChange}
                  itemLabel="moving guides"
                />
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
