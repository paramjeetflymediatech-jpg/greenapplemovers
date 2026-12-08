"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Eye, Image as ImageIcon, Plus, Trash2, X } from "lucide-react";
import type { ClassicEditor } from "ckeditor5";
import type { BlogFaq, BlogPost, SeoEntry } from "@/lib/cms";

const CkEditorField = dynamic(() => import("./CkEditorField"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        border: "1px solid #cbd5e1",
        borderRadius: 10,
        padding: 24,
        minHeight: 320,
        background: "#f8fafc",
        color: "#64748b",
      }}
    >
      Loading CKEditor 5...
    </div>
  ),
});

export type AdminBlogRecord = BlogPost & { seo?: SeoEntry | null };

function makeSlug(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function BlogEditorDialog({
  blog,
  isNew,
  onClose,
  onSave,
  onPickImage,
}: {
  blog: AdminBlogRecord | null;
  isNew: boolean;
  onClose: () => void;
  onSave: (payload: Partial<BlogPost> & { previousSlug?: string; seo?: Partial<SeoEntry> }) => Promise<void>;
  onPickImage: (cb: (url: string) => void) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ckEditorRef = useRef<ClassicEditor | null>(null);

  const [tab, setTab] = useState<"content" | "faqs" | "seo">("content");
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState("Moving Tips");
  const [author, setAuthor] = useState("Moving Coordinator");
  const [publishedAt, setPublishedAt] = useState("");
  const [status, setStatus] = useState<"published" | "draft">("published");
  const [featuredImage, setFeaturedImage] = useState("/assets/images/about-canada-boxes.png");
  const [excerpt, setExcerpt] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [faqs, setFaqs] = useState<BlogFaq[]>([]);
  const [views, setViews] = useState(0);
  const [showViews, setShowViews] = useState(true);

  // SEO fields
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDesc, setSeoDesc] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [seoRobots, setSeoRobots] = useState("index, follow");

  useEffect(() => {
    if (!blog) return;
    setTab("content");
    setPreviewMode(false);
    setTitle(blog.title || "");
    setSlug(blog.slug || "");
    setSlugTouched(!isNew);
    setCategory(blog.category || "Moving Tips");
    setAuthor(blog.author || "Moving Coordinator");
    setPublishedAt(blog.publishedAt || new Date().toISOString().slice(0, 10));
    setStatus(blog.status || "published");
    setFeaturedImage(blog.featuredImage || "/assets/images/about-canada-boxes.png");
    setExcerpt(blog.excerpt || "");
    setContentHtml(blog.contentHtml || "");
    setFaqs(blog.faqs || []);
    setViews(Math.max(0, Number(blog.views ?? 0) || 0));
    setShowViews(blog.showViews !== false);
    setSeoTitle(blog.seo?.title || (blog.title ? `${blog.title} - Green Apple Movers` : ""));
    setSeoDesc(blog.seo?.description || blog.excerpt || "");
    setSeoKeywords(blog.seo?.keywords || "movers regina, moving tips, green apple movers");
    setSeoRobots(blog.seo?.robots || "index, follow");
  }, [blog, isNew]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (blog && !dlg.open) dlg.showModal();
    else if (!blog && dlg.open) dlg.close();
  }, [blog]);

  function insertImageIntoEditor(url: string) {
    if (ckEditorRef.current && !previewMode) {
      ckEditorRef.current.execute("insertImage", { source: url });
      setContentHtml(ckEditorRef.current.getData());
    } else {
      setContentHtml((prev) => `${prev}\n<p><img src="${url}" alt="Moving guide" /></p>`);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!blog) return;
    setSaving(true);
    try {
      await onSave({
        id: isNew ? undefined : blog.id,
        previousSlug: isNew ? undefined : blog.slug,
        title,
        slug: slug || makeSlug(title),
        category,
        author,
        publishedAt,
        status,
        featuredImage,
        excerpt,
        contentHtml,
        faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
        views: Math.max(0, Math.floor(Number(views) || 0)),
        showViews,
        seo: {
          title: seoTitle || `${title} - Green Apple Movers`,
          description: seoDesc || excerpt,
          keywords: seoKeywords,
          robots: seoRobots,
          ogImage: featuredImage,
        },
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="adm-dialog" aria-labelledby="blog-editor-title" onClose={onClose}>
      <div className="adm-dialog-head">
        <div>
          <h2 id="blog-editor-title" className="adm-dialog-title">
            {isNew ? "Create New Blog Post" : `Edit Blog Post`}
          </h2>
        </div>
        <button type="button" className="adm-btn adm-btn-sm" onClick={onClose} aria-label="Close blog editor">
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="adm-dialog-body">
          {/* Sub-tabs */}
          <div style={{ display: "flex", gap: 8, marginBottom: 18, borderBottom: "1px solid #e2e8f0", paddingBottom: 12 }}>
            <button
              type="button"
              className={`adm-pill ${tab === "content" ? "active" : ""}`}
              onClick={() => setTab("content")}
            >
              1. Article &amp; Content
            </button>
            <button
              type="button"
              className={`adm-pill ${tab === "faqs" ? "active" : ""}`}
              onClick={() => setTab("faqs")}
            >
              2. Article FAQs ({faqs.length})
            </button>
            <button
              type="button"
              className={`adm-pill ${tab === "seo" ? "active" : ""}`}
              onClick={() => setTab("seo")}
            >
              3. SEO Metadata
            </button>
          </div>

          {tab === "content" && (
            <>
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label htmlFor="blog-title" className="adm-label">Article Title *</label>
                  <input
                    id="blog-title"
                    className="adm-input"
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!slugTouched) setSlug(makeSlug(val));
                      if (isNew) setSeoTitle(`${val} - Green Apple Movers`);
                    }}
                    required
                    autoFocus
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="blog-slug" className="adm-label">URL Slug *</label>
                  <input
                    id="blog-slug"
                    className="adm-input"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(makeSlug(e.target.value));
                    }}
                    required
                  />
                </div>
              </div>

              <div className="adm-grid-2">
                <div className="adm-field">
                  <label htmlFor="blog-cat" className="adm-label">Category</label>
                  <input
                    id="blog-cat"
                    className="adm-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Moving Tips"
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="blog-status" className="adm-label">Publish Status</label>
                  <select
                    id="blog-status"
                    className="adm-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "published" | "draft")}
                  >
                    <option value="published">Published (Live + Sitemap)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="adm-grid-2">
                <div className="adm-field">
                  <label htmlFor="blog-author" className="adm-label">Author</label>
                  <input id="blog-author" className="adm-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
                </div>
                <div className="adm-field">
                  <label htmlFor="blog-date" className="adm-label">Publish Date</label>
                  <input
                    id="blog-date"
                    type="date"
                    className="adm-input"
                    value={publishedAt}
                    onChange={(e) => setPublishedAt(e.target.value)}
                  />
                </div>
              </div>

              <div className="adm-grid-2">
                <div className="adm-field">
                  <label htmlFor="blog-views" className="adm-label">View Count</label>
                  <input
                    id="blog-views"
                    type="number"
                    min={0}
                    className="adm-input"
                    value={views}
                    onChange={(e) => setViews(Math.max(0, parseInt(e.target.value || "0", 10) || 0))}
                  />
                </div>
                <div className="adm-field" style={{ display: "flex", alignItems: "flex-end", paddingBottom: 8 }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.9rem", fontWeight: 600, color: "#0f172a" }}>
                    <input
                      type="checkbox"
                      checked={showViews}
                      onChange={(e) => setShowViews(e.target.checked)}
                    />
                    Show view count on this blog page
                  </label>
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="blog-img" className="adm-label">Featured Image</label>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <img
                    src={featuredImage || "/assets/images/about-canada-boxes.png"}
                    alt="Featured preview"
                    style={{ width: 52, height: 42, objectFit: "cover", borderRadius: 8, border: "1px solid #e2e8f0" }}
                  />
                  <input
                    id="blog-img"
                    className="adm-input"
                    value={featuredImage}
                    onChange={(e) => setFeaturedImage(e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-btn"
                    onClick={() => onPickImage((url) => setFeaturedImage(url))}
                  >
                    <ImageIcon size={15} />
                    Choose
                  </button>
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="blog-excerpt" className="adm-label">Excerpt / Summary</label>
                <textarea
                  id="blog-excerpt"
                  rows={2}
                  className="adm-textarea"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Brief 1-2 sentence summary shown on the Blog listing..."
                />
              </div>

              <div className="adm-field">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                  <span className="adm-label" style={{ marginBottom: 0 }}>
                    Article Content (CKEditor 5)
                  </span>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm"
                      onClick={() => onPickImage((url) => insertImageIntoEditor(url))}
                    >
                      <ImageIcon size={14} /> Insert from Media Library
                    </button>
                    <button
                      type="button"
                      className={`adm-btn adm-btn-sm ${previewMode ? "adm-btn-primary" : ""}`}
                      onClick={() => setPreviewMode((v) => !v)}
                    >
                      <Eye size={14} />
                      {previewMode ? "Back to CKEditor" : "Rendered Preview"}
                    </button>
                  </div>
                </div>

                {previewMode ? (
                  <div
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 12,
                      padding: 20,
                      maxHeight: 420,
                      overflowY: "auto",
                      background: "#ffffff",
                      lineHeight: 1.75,
                    }}
                    dangerouslySetInnerHTML={{ __html: contentHtml }}
                  />
                ) : (
                  <CkEditorField
                    key={`${blog?.id || "new"}-${isNew ? "new" : "edit"}`}
                    value={contentHtml}
                    onChange={setContentHtml}
                    mountTarget={dialogRef.current}
                    onReady={(editor) => {
                      ckEditorRef.current = editor;
                    }}
                  />
                )}
              </div>
            </>
          )}

          {tab === "faqs" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <p style={{ margin: 0, color: "#64748b", fontSize: "0.88rem" }}>
                  Optional FAQs shown at the bottom of this article and included in its FAQPage JSON-LD schema.
                </p>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm adm-btn-primary"
                  onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
                >
                  <Plus size={14} /> Add Question
                </button>
              </div>
              {faqs.length === 0 ? (
                <div className="adm-card" style={{ textAlign: "center", color: "#64748b" }}>
                  No FAQs added to this article yet.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {faqs.map((faq, idx) => (
                    <div key={idx} className="adm-card" style={{ padding: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <strong style={{ fontSize: "0.84rem" }}>FAQ #{idx + 1}</strong>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm adm-btn-danger"
                          onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                      <div className="adm-field">
                        <label className="adm-label">Question</label>
                        <input
                          className="adm-input"
                          value={faq.question}
                          onChange={(e) =>
                            setFaqs((prev) => prev.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f)))
                          }
                        />
                      </div>
                      <div className="adm-field" style={{ marginBottom: 0 }}>
                        <label className="adm-label">Answer</label>
                        <textarea
                          rows={2}
                          className="adm-textarea"
                          value={faq.answer}
                          onChange={(e) =>
                            setFaqs((prev) => prev.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f)))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "seo" && (
            <div>
              <div className="adm-serp-preview" style={{ marginBottom: 18 }}>
                <div className="adm-serp-url">{`${typeof window !== "undefined" ? window.location.origin : ""}/${slug || "post-slug"}/`}</div>
                <div className="adm-serp-title">{seoTitle || title}</div>
                <p className="adm-serp-desc">{seoDesc || excerpt}</p>
              </div>
              <div className="adm-field">
                <label className="adm-label">SEO Title</label>
                <input className="adm-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
              </div>
              <div className="adm-field">
                <label className="adm-label">SEO Description</label>
                <textarea rows={3} className="adm-textarea" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} />
              </div>
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Keywords</label>
                  <input className="adm-input" value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Robots</label>
                  <select className="adm-select" value={seoRobots} onChange={(e) => setSeoRobots(e.target.value)}>
                    <option value="index, follow">index, follow</option>
                    <option value="noindex, follow">noindex, follow</option>
                    <option value="noindex, nofollow">noindex, nofollow</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="adm-dialog-foot">
          <button type="button" className="adm-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="adm-btn adm-btn-primary">
            <Check size={16} />
            {saving ? "Saving..." : isNew ? "Publish / Save Blog" : "Save Blog Changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
