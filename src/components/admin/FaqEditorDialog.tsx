"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Check, X } from "lucide-react";
import type { FaqItem } from "@/lib/cms";

const CkEditorField = dynamic(() => import("./CkEditorField"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        border: "1px solid #cbd5e1",
        borderRadius: 10,
        padding: 18,
        minHeight: 220,
        background: "#f8fafc",
        color: "#64748b",
      }}
    >
      Loading CKEditor 5...
    </div>
  ),
});

const FAQ_CATEGORIES = [
  "General Moving",
  "Homepage",
  "About Us",
  "Service",
  "Location",
  "Booking & Pricing",
  "Insurance & Safety",
  "Packing & Specialty",
  "Services & Fleet",
];

export function FaqEditorDialog({
  faq,
  isNew,
  availableRoutes,
  onClose,
  onSave,
}: {
  faq: FaqItem | null;
  isNew: boolean;
  availableRoutes: string[];
  onClose: () => void;
  onSave: (item: Partial<FaqItem>) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pageRoute, setPageRoute] = useState("/faqs");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("General Moving");
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!faq) return;
    setPageRoute(faq.pageRoute || "/faqs");
    setQuestion(faq.question || "");
    const rawAns = faq.answer || "";
    setAnswer(rawAns && !rawAns.trim().startsWith("<") ? `<p>${rawAns}</p>` : rawAns);
    setCategory(faq.category || "General Moving");
    setPublished(faq.published ?? true);
    setError("");
  }, [faq]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (faq && !dlg.open) dlg.showModal();
    else if (!faq && dlg.open) dlg.close();
  }, [faq]);

  const routeOptions = Array.from(new Set(["/faqs", "/", ...availableRoutes, pageRoute])).sort((a, b) => {
    if (a === "/") return -1;
    if (b === "/") return 1;
    if (a === "/faqs") return -1;
    if (b === "/faqs") return 1;
    return a.localeCompare(b);
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!faq) return;
    const plainAnswer = answer.replace(/<[^>]+>/g, "").trim();
    if (!question.trim() || !plainAnswer) {
      setError("Both question and answer are required.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave({
        id: isNew ? undefined : faq.id,
        pageRoute,
        order: isNew ? undefined : faq.order,
        question: question.trim(),
        answer: answer.trim(),
        category,
        published,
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
      style={{ maxWidth: 820 }}
      aria-labelledby="faq-dialog-title"
      onClose={onClose}
    >
      <div className="adm-dialog-head">
        <h2 id="faq-dialog-title" className="adm-dialog-title">
          {isNew ? "Add New Page FAQ" : `Edit FAQ (${pageRoute})`}
        </h2>
        <button type="button" className="adm-btn adm-btn-sm" onClick={onClose} aria-label="Close FAQ editor">
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="adm-dialog-body">
          <div className="adm-grid-2">
            <div className="adm-field">
              <label htmlFor="faq-route" className="adm-label">Target Page *</label>
              <select
                id="faq-route"
                className="adm-select"
                value={pageRoute}
                onChange={(e) => setPageRoute(e.target.value)}
              >
                {routeOptions.map((r) => (
                  <option key={r} value={r}>
                    {r === "/" ? "/ (Homepage)" : r === "/faqs" ? "/faqs (Main FAQs Page)" : r}
                  </option>
                ))}
              </select>
            </div>

            <div className="adm-field">
              <label htmlFor="faq-cat" className="adm-label">Category Label</label>
              <input
                id="faq-cat"
                list="faq-categories-list"
                className="adm-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
              <datalist id="faq-categories-list">
                {FAQ_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="adm-field">
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.88rem", fontWeight: 600 }}>
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              Published on {pageRoute} &amp; included in FAQPage Schema
            </label>
          </div>

          <div className="adm-field">
            <label htmlFor="faq-q" className="adm-label">Question *</label>
            <input
              id="faq-q"
              className="adm-input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="adm-field">
            <span className="adm-label">Answer * (CKEditor 5)</span>
            <CkEditorField
              key={`${faq?.id || "new"}-${isNew ? "new" : "edit"}`}
              value={answer}
              onChange={setAnswer}
              mountTarget={dialogRef.current}
            />
          </div>

          {error && (
            <div style={{ color: "#dc2626", fontSize: "0.85rem", fontWeight: 600 }}>{error}</div>
          )}
        </div>

        <div className="adm-dialog-foot">
          <button type="button" className="adm-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="adm-btn adm-btn-primary">
            <Check size={16} />
            {saving ? "Saving..." : "Save Page FAQ"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
