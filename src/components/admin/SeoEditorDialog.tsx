"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Code2, Image as ImageIcon, Trash2, X } from "lucide-react";
import type { SeoEntry } from "@/lib/cms";

export function SeoEditorDialog({
  entry,
  isNew,
  onClose,
  onSave,
  onDelete,
  onPickImage,
}: {
  entry: SeoEntry | null;
  isNew: boolean;
  onClose: () => void;
  onSave: (entry: SeoEntry) => Promise<void>;
  onDelete?: (route: string) => void;
  onPickImage: (cb: (url: string) => void) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<SeoEntry | null>(entry);
  const [jsonLdText, setJsonLdText] = useState("[]");
  const [jsonErr, setJsonErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(entry);
    setJsonLdText(entry ? JSON.stringify(entry.jsonLd || [], null, 2) : "[]");
    setJsonErr("");
  }, [entry]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (entry && !dlg.open) {
      dlg.showModal();
    } else if (!entry && dlg.open) {
      dlg.close();
    }
  }, [entry]);

  if (!form) return <dialog ref={dialogRef} className="adm-dialog" />;

  const titleLen = form.title.length;
  const descLen = form.description.length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    let parsedLd: unknown[] = [];
    try {
      const parsed = JSON.parse(jsonLdText);
      parsedLd = Array.isArray(parsed) ? parsed : [parsed];
      setJsonErr("");
    } catch {
      setJsonErr("Invalid JSON-LD syntax. Please fix before saving.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        jsonLd: parsedLd,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="adm-dialog"
      aria-labelledby="seo-dialog-title"
      onClose={onClose}
    >
      <div className="adm-dialog-head">
        <div>
          <h2 id="seo-dialog-title" className="adm-dialog-title">
            {isNew ? "Add Route SEO" : `Edit SEO: ${form.route}`}
          </h2>
        </div>
        <button type="button" className="adm-btn adm-btn-sm" onClick={onClose} aria-label="Close SEO editor">
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="adm-dialog-body">
          {/* Live Google SERP & Social Card Preview */}
          <div className="adm-grid-2" style={{ marginBottom: 20 }}>
            <div>
              <div className="adm-label">Live Google Search Preview</div>
              <div className="adm-serp-preview">
                <div className="adm-serp-url">
                  {form.canonical ||
                    `${typeof window !== "undefined" ? window.location.origin : ""}${form.route}`}
                </div>
                <div className="adm-serp-title">{form.title || "Page Title Preview"}</div>
                <p className="adm-serp-desc">
                  {form.description || "Meta description preview will appear here as searchers see it."}
                </p>
              </div>
            </div>

            <div>
              <div className="adm-label">Live OpenGraph Card Preview</div>
              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  overflow: "hidden",
                  background: "#ffffff",
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  padding: 10,
                }}
              >
                <img
                  src={form.ogImage || "/assets/images/logo.png"}
                  alt="OG preview"
                  style={{ width: 92, height: 68, objectFit: "cover", borderRadius: 8, background: "#f1f5f9", flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.7rem", color: "#64748b", textTransform: "uppercase" }}>
                    {typeof window !== "undefined" ? window.location.host : ""}
                  </div>
                  <div
                    style={{
                      fontSize: "0.86rem",
                      fontWeight: 700,
                      color: "#0f172a",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {form.ogTitle || form.title || "OpenGraph Title"}
                  </div>
                  <div
                    style={{
                      fontSize: "0.76rem",
                      color: "#475569",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {form.ogDescription || form.description}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="seo-route" className="adm-label">Route Path *</label>
              <input
                id="seo-route"
                className="adm-input"
                value={form.route}
                disabled={!isNew}
                onChange={(e) => setForm({ ...form, route: e.target.value })}
                placeholder="/example-route"
                required
              />
            </div>

            <div className="adm-field">
              <label htmlFor="seo-category" className="adm-label">Page Category</label>
              <select
                id="seo-category"
                className="adm-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as SeoEntry["category"] })}
              >
                <option value="core">Core</option>
                <option value="service">Service</option>
                <option value="location">Location</option>
                <option value="blog">Blog</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="adm-field">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label htmlFor="seo-title" className="adm-label">Meta Title *</label>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: titleLen >= 30 && titleLen <= 65 ? "#059669" : "#d97706",
                }}
              >
                {titleLen} chars (optimal 50–60)
              </span>
            </div>
            <input
              id="seo-title"
              className="adm-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              autoFocus
            />
          </div>

          <div className="adm-field">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <label htmlFor="seo-desc" className="adm-label">Meta Description</label>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: descLen >= 80 && descLen <= 165 ? "#059669" : "#d97706",
                }}
              >
                {descLen} chars (optimal 140–160)
              </span>
            </div>
            <textarea
              id="seo-desc"
              rows={3}
              className="adm-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="seo-keywords" className="adm-label">Meta Keywords</label>
              <input
                id="seo-keywords"
                className="adm-input"
                value={form.keywords}
                onChange={(e) => setForm({ ...form, keywords: e.target.value })}
              />
            </div>

            <div className="adm-field">
              <label htmlFor="seo-canonical" className="adm-label">Canonical URL</label>
              <input
                id="seo-canonical"
                className="adm-input"
                value={form.canonical}
                onChange={(e) => setForm({ ...form, canonical: e.target.value })}
              />
            </div>
          </div>

          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="seo-robots" className="adm-label">Robots Directive</label>
              <select
                id="seo-robots"
                className="adm-select"
                value={form.robots}
                onChange={(e) => setForm({ ...form, robots: e.target.value })}
              >
                <option value="index, follow">index, follow</option>
                <option value="noindex, follow">noindex, follow</option>
                <option value="noindex, nofollow">noindex, nofollow</option>
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="seo-og-img" className="adm-label">OpenGraph / Social Image</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="seo-og-img"
                  className="adm-input"
                  value={form.ogImage}
                  onChange={(e) =>
                    setForm({ ...form, ogImage: e.target.value, twitterImage: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() =>
                    onPickImage((url) =>
                      setForm((prev) => (prev ? { ...prev, ogImage: url, twitterImage: url } : prev))
                    )
                  }
                >
                  <ImageIcon size={15} />
                  Pick
                </button>
              </div>
            </div>
          </div>

          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="seo-og-title" className="adm-label">OpenGraph Title</label>
              <input
                id="seo-og-title"
                className="adm-input"
                value={form.ogTitle}
                onChange={(e) => setForm({ ...form, ogTitle: e.target.value, twitterTitle: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label htmlFor="seo-priority" className="adm-label">Sitemap Priority &amp; Inclusion</label>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <select
                  id="seo-priority"
                  className="adm-select"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  <option value="1.0">1.0 (Highest)</option>
                  <option value="0.9">0.9</option>
                  <option value="0.8">0.8 (Default)</option>
                  <option value="0.7">0.7</option>
                  <option value="0.5">0.5</option>
                </select>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", fontSize: "0.85rem" }}>
                  <input
                    type="checkbox"
                    checked={form.inSitemap}
                    onChange={(e) => setForm({ ...form, inSitemap: e.target.checked })}
                  />
                  In Sitemap
                </label>
              </div>
            </div>
          </div>

          <div className="adm-field">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <label htmlFor="seo-jsonld" className="adm-label" style={{ marginBottom: 0 }}>
                <Code2 size={14} style={{ verticalAlign: "middle", marginRight: 5 }} />
                JSON-LD Structured Data (Array of Schema.org objects)
              </label>
              <button
                type="button"
                className="adm-btn adm-btn-sm"
                onClick={() => {
                  try {
                    const p = JSON.parse(jsonLdText);
                    setJsonLdText(JSON.stringify(Array.isArray(p) ? p : [p], null, 2));
                    setJsonErr("");
                  } catch {
                    setJsonErr("Invalid JSON syntax");
                  }
                }}
              >
                Format JSON
              </button>
            </div>
            <textarea
              id="seo-jsonld"
              rows={8}
              className="adm-textarea"
              style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.8rem" }}
              value={jsonLdText}
              onChange={(e) => setJsonLdText(e.target.value)}
            />
            {jsonErr && <div style={{ color: "#dc2626", fontSize: "0.82rem", marginTop: 4 }}>{jsonErr}</div>}
          </div>
        </div>

        <div className="adm-dialog-foot" style={{ justifyContent: "space-between" }}>
          <div>
            {!isNew && onDelete && (
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                onClick={() => {
                  const targetRoute = form.route;
                  onClose();
                  onDelete(targetRoute);
                }}
              >
                <Trash2 size={15} />
                Delete SEO
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" className="adm-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="adm-btn adm-btn-primary">
              <Check size={16} />
              {saving ? "Saving..." : "Save SEO Changes"}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
