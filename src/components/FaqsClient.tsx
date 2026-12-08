"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { FaqItem } from "@/lib/cms";
import { Pagination } from "./Pagination";

export function FaqsClient({ faqs }: { faqs: FaqItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;
  const listTopRef = useRef<HTMLDivElement>(null);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const first = faqs[0]?.id;
    return first ? { [first]: true } : {};
  });

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    faqs.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return Array.from(set);
  }, [faqs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      const catOk = selectedCategory === "All" || f.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [faqs, selectedCategory, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFaqs = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  const allExpanded = pagedFaqs.length > 0 && pagedFaqs.every((f) => Boolean(openIds[f.id]));

  function toggleAll() {
    if (allExpanded) {
      setOpenIds((prev) => {
        const next = { ...prev };
        pagedFaqs.forEach((f) => {
          delete next[f.id];
        });
        return next;
      });
    } else {
      setOpenIds((prev) => {
        const next = { ...prev };
        pagedFaqs.forEach((f) => {
          next[f.id] = true;
        });
        return next;
      });
    }
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <section className="faqs-page-header">
        <div className="container">
          <nav className="faqs-breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              Home
            </Link>
            <span className="faqs-breadcrumb-separator">/</span>
            <span className="faqs-breadcrumb-current">FAQs</span>
          </nav>

          <div>
            <span className="faqs-title-badge">
              <span className="faqs-pulse-dot" aria-hidden="true" />
              HERE TO MAKE YOUR MOVE EASIER
            </span>
          </div>

          <h1 className="faqs-header-title">
            Frequently Asked <em>Questions</em>
          </h1>
          <p className="faqs-header-sub">
            Helpful answers to common questions about planning, packing, and moving with Green Apple Movers.
          </p>
        </div>
      </section>

      <div className="faqs-content-section">
        <div className="container">
          <div className="faqs-section-heading">
            <span className="faqs-section-kicker">MOVING WITH CONFIDENCE</span>
            <h2>How can we help?</h2>
            <p>Browse our answers below, or contact our team if you need a hand with your move.</p>

            {/* Search & category filters */}
            <search>
              <div style={{ marginTop: 22, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search FAQs (e.g. insurance, piano, storage, fees)..."
                  aria-label="Search frequently asked questions"
                  style={{
                    width: "100%",
                    maxWidth: 460,
                    padding: "12px 18px",
                    borderRadius: 9999,
                    border: "1px solid #CBD5E1",
                    background: "#FFFFFF",
                    fontSize: "0.95rem",
                    color: "#0F172A",
                    outline: "none",
                  }}
                />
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
                          padding: "7px 15px",
                          borderRadius: 9999,
                          border: active ? "1px solid #00A859" : "1px solid #E2E8F0",
                          background: active ? "#00A859" : "#FFFFFF",
                          color: active ? "#FFFFFF" : "#334155",
                          fontSize: "0.84rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            </search>
          </div>

          {filtered.length > 0 && (
            <div
              ref={listTopRef}
              style={{
                maxWidth: 940,
                margin: "0 auto 14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: "0.84rem", color: "#64748B", fontWeight: 500 }}>
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(filtered.length, safePage * pageSize)} of {filtered.length}{" "}
                {filtered.length === 1 ? "question" : "questions"}
              </span>
              <button
                type="button"
                aria-expanded={allExpanded}
                onClick={toggleAll}
                style={{
                  padding: "7px 14px",
                  borderRadius: 9999,
                  border: "1px solid #CBD5E1",
                  background: "#FFFFFF",
                  color: "#0F172A",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {allExpanded ? "Collapse all" : "Expand all"}
              </button>
            </div>
          )}

          <div className="faqs-list">
            {pagedFaqs.map((faq, idx) => {
              const globalNum = (safePage - 1) * pageSize + idx + 1;
              const isOpen = Boolean(openIds[faq.id]);
              return (
                <details
                  key={faq.id}
                  className="faqs-item"
                  open={isOpen}
                  onToggle={(e) => {
                    const nextOpen = e.currentTarget.open;
                    setOpenIds((prev) => ({ ...prev, [faq.id]: nextOpen }));
                  }}
                >
                  <summary>
                    <span className="faqs-question-number">{String(globalNum).padStart(2, "0")}</span>
                    <span className="faqs-question">{faq.question}</span>
                    <span className="faqs-toggle" aria-hidden="true" />
                  </summary>
                  <div className="faqs-answer">
                    <div
                      dangerouslySetInnerHTML={{
                        __html: faq.answer.trim().startsWith("<") ? faq.answer : `<p>${faq.answer}</p>`,
                      }}
                    />
                  </div>
                </details>
              );
            })}
          </div>

          {filtered.length > 0 && (
            <div style={{ maxWidth: 940, margin: "0 auto" }}>
              <Pagination
                currentPage={safePage}
                totalItems={filtered.length}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                itemLabel="questions"
              />
            </div>
          )}

          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "36px 20px", color: "#64748B" }}>
              No FAQs matched your search. Try clearing your filter.
            </div>
          )}

          <aside className="faqs-contact-note">
            <div>
              <h2>Still have a question?</h2>
              <p>Our moving team is available 24/7 and ready to help you plan.</p>
            </div>
            <Link href="/contact-us/" className="faqs-contact-link">
              Contact our team
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </aside>
        </div>
      </div>
    </>
  );
}
