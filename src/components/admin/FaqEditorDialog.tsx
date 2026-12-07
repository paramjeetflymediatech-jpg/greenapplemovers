"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import type { FaqItem } from "@/lib/cms";

const FAQ_CATEGORIES = [
  "General Moving",
  "Booking & Pricing",
  "Insurance & Safety",
  "Packing & Specialty",
  "Services & Fleet",
];

export function FaqEditorDialog({
  faq,
  isNew,
  onClose,
  onSave,
}: {
  faq: FaqItem | null;
  isNew: boolean;
  onClose: () => void;
  onSave: (item: Partial<FaqItem>) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("General Moving");
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!faq) return;
    setQuestion(faq.question || "");
    setAnswer(faq.answer || "");
    setCategory(faq.category || "General Moving");
    setPublished(faq.published ?? true);
  }, [faq]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (faq && !dlg.open) dlg.showModal();
    else if (!faq && dlg.open) dlg.close();
  }, [faq]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!faq) return;
    setSaving(true);
    try {
      await onSave({
        id: isNew ? undefined : faq.id,
        order: faq.order,
        question,
        answer,
        category,
        published,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialogRef} className="adm-dialog adm-dialog-sm" style={{ maxWidth: 620 }} aria-labelledby="faq-dialog-title" onClose={onClose}>
      <div className="adm-dialog-head">
        <h2 id="faq-dialog-title" className="adm-dialog-title">
          {isNew ? "Add New FAQ" : "Edit FAQ"}
        </h2>
        <button type="button" className="adm-btn adm-btn-sm" onClick={onClose} aria-label="Close FAQ editor">
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="adm-dialog-body">
          <div className="adm-field">
            <label htmlFor="faq-cat" className="adm-label">Category</label>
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
            <label htmlFor="faq-a" className="adm-label">Answer * (plain text or HTML)</label>
            <textarea
              id="faq-a"
              rows={5}
              className="adm-textarea"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              required
            />
          </div>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.88rem", fontWeight: 600 }}>
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published on /faqs page &amp; included in FAQPage Schema
          </label>
        </div>

        <div className="adm-dialog-foot">
          <button type="button" className="adm-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className="adm-btn adm-btn-primary">
            <Check size={16} />
            {saving ? "Saving..." : "Save FAQ"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
