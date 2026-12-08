"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image as ImageIcon, Trash2, Upload, X } from "lucide-react";
import { Pagination } from "../Pagination";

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
  const [folderFilter, setFolderFilter] = useState("all");
  const [uploadFolder, setUploadFolder] = useState<"uploads" | "gallery" | "blog">("uploads");
  const [page, setPage] = useState(1);
  const pageSize = 24;
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmUrl, setConfirmUrl] = useState<string | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      void loadFiles();
    } else if (!open && dlg.open) {
      dlg.close();
      setConfirmUrl(null);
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
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("folder", uploadFolder);
      selected.forEach((f) => fd.append("files", f));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { file?: MediaFileItem; files?: MediaFileItem[] };
      const added = data.files || (data.file ? [data.file] : []);
      if (res.ok && added.length > 0) {
        setFiles((prev) => [...added, ...prev]);
        if (added.length === 1) {
          onSelect(added[0].url);
          onClose();
        } else {
          setFolderFilter(`/${uploadFolder}`);
          setPage(1);
        }
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(url: string) {
    const res = await fetch(`/api/admin/media?url=${encodeURIComponent(url)}`, { method: "DELETE" });
    const data = (await res.json()) as { deleted?: string[] };
    if (res.ok && data.deleted?.includes(url)) {
      setFiles((prev) => prev.filter((f) => f.url !== url));
    }
    setConfirmUrl(null);
  }

  const folders = useMemo(() => {
    return ["all", ...Array.from(new Set(files.map((f) => f.folder))).sort()];
  }, [files]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((f) => {
      if (folderFilter !== "all" && f.folder !== folderFilter) return false;
      if (!q) return true;
      return f.url.toLowerCase().includes(q) || f.name.toLowerCase().includes(q);
    });
  }, [files, folderFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedFiles = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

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
          Select, Bulk Upload, or Remove Images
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
            style={{ maxWidth: 300 }}
            placeholder="Search images by filename..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            autoFocus
          />
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <select
              aria-label="Target upload folder"
              className="adm-select"
              style={{ width: "auto", padding: "8px 10px", fontSize: "0.84rem" }}
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value as "uploads" | "gallery" | "blog")}
            >
              <option value="uploads">Folder: /uploads</option>
              <option value="gallery">Folder: /gallery</option>
              <option value="blog">Folder: /blog</option>
            </select>
            <label className="adm-btn adm-btn-primary" style={{ cursor: "pointer" }}>
              <Upload size={15} />
              {uploading ? "Uploading..." : "Bulk Upload Images"}
              <input type="file" accept="image/*" multiple onChange={handleUpload} hidden />
            </label>
          </div>
        </div>

        <div className="adm-filters" style={{ marginBottom: 14 }}>
          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              className={`adm-pill ${folderFilter === folder ? "active" : ""}`}
              onClick={() => {
                setFolderFilter(folder);
                setPage(1);
              }}
            >
              {folder === "all" ? `All (${files.length})` : folder}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ color: "#64748b" }}>Loading media library...</p>
        ) : (
          <>
            <div className="adm-media-grid">
              {pagedFiles.map((f) => (
                <div key={f.url} className="adm-media-card">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(f.url);
                      onClose();
                    }}
                    style={{
                      padding: 0,
                      border: "none",
                      background: "transparent",
                      textAlign: "left",
                      cursor: "pointer",
                      width: "100%",
                    }}
                  >
                    <img src={f.url} alt={f.name} className="adm-media-thumb" loading="lazy" />
                  </button>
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, gap: 6 }}>
                      <span style={{ fontSize: "0.68rem", color: "#64748b" }}>{f.folder}</span>
                      {confirmUrl === f.url ? (
                        <div style={{ display: "flex", gap: 4 }}>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm adm-btn-danger"
                            style={{ padding: "3px 7px", fontSize: "0.7rem" }}
                            onClick={() => void handleDelete(f.url)}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            style={{ padding: "3px 7px", fontSize: "0.7rem" }}
                            onClick={() => setConfirmUrl(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm adm-btn-danger"
                          style={{ padding: "3px 7px" }}
                          aria-label={`Remove ${f.name}`}
                          onClick={() => setConfirmUrl(f.url)}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              currentPage={safePage}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
              itemLabel="images"
            />
          </>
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
