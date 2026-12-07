"use client";

import React, { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, Upload, X } from "lucide-react";

export interface MediaFileItem {
  url: string;
  name: string;
  folder: string;
  size: number;
}

export function MediaPickerDialog({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState<MediaFileItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      void loadFiles();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  async function loadFiles() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media");
      const data = (await res.json()) as { files?: MediaFileItem[] };
      setFiles(data.files || []);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { file?: MediaFileItem };
      if (res.ok && data.file) {
        setFiles((prev) => [data.file!, ...prev]);
        onSelect(data.file.url);
        onClose();
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  const filtered = files.filter((f) => {
    const q = query.trim().toLowerCase();
    return !q || f.url.toLowerCase().includes(q) || f.name.toLowerCase().includes(q);
  });

  return (
    <dialog
      ref={dialogRef}
      className="adm-dialog"
      aria-labelledby="media-picker-title"
      onClose={onClose}
    >
      <div className="adm-dialog-head">
        <h2 id="media-picker-title" className="adm-dialog-title">
          <ImageIcon size={18} style={{ verticalAlign: "middle", marginRight: 8 }} />
          Select or Upload Image
        </h2>
        <button type="button" className="adm-btn adm-btn-sm" onClick={onClose} aria-label="Close media picker">
          <X size={16} />
        </button>
      </div>

      <div className="adm-dialog-body">
        <div className="adm-toolbar">
          <input
            type="search"
            className="adm-input"
            style={{ maxWidth: 340 }}
            placeholder="Search images by filename..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <label className="adm-btn adm-btn-primary" style={{ cursor: "pointer" }}>
            <Upload size={15} />
            {uploading ? "Uploading..." : "Upload New Image"}
            <input type="file" accept="image/*" onChange={handleUpload} hidden />
          </label>
        </div>

        {loading ? (
          <p style={{ color: "#64748b" }}>Loading media library...</p>
        ) : (
          <div className="adm-media-grid">
            {filtered.slice(0, 80).map((f) => (
              <button
                key={f.url}
                type="button"
                onClick={() => {
                  onSelect(f.url);
                  onClose();
                }}
                className="adm-media-card"
                style={{ padding: 0, textAlign: "left", cursor: "pointer" }}
              >
                <img src={f.url} alt={f.name} className="adm-media-thumb" loading="lazy" />
                <div style={{ padding: "8px 10px" }}>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "#0f172a",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={f.url}
                  >
                    {f.name}
                  </div>
                  <div style={{ fontSize: "0.68rem", color: "#64748b" }}>{f.folder}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="adm-dialog-foot">
        <button type="button" className="adm-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
