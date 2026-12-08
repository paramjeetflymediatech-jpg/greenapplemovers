"use client";

import React from "react";

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}

function buildPageNumbers(current: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(totalPages - 1, current + 1);

  if (left > 2) pages.push("ellipsis");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions,
  itemLabel = "items",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  if (totalItems === 0) return null;

  const pageNums = buildPageNumbers(safePage, totalPages);

  const btnBase: React.CSSProperties = {
    minWidth: 36,
    height: 36,
    padding: "0 12px",
    borderRadius: 10,
    border: "1px solid #E2E8F0",
    background: "#FFFFFF",
    color: "#0F172A",
    fontSize: "0.85rem",
    fontWeight: 600,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.15s ease",
  };

  return (
    <nav
      aria-label="Pagination"
      style={{
        marginTop: 24,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 14,
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: 500 }}>
          Showing <strong style={{ color: "#0F172A" }}>{startIdx}</strong>–
          <strong style={{ color: "#0F172A" }}>{endIdx}</strong> of{" "}
          <strong style={{ color: "#0F172A" }}>{totalItems}</strong> {itemLabel}
        </span>

        {onPageSizeChange && pageSizeOptions && pageSizeOptions.length > 0 && (
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.82rem", color: "#64748B" }}>
            <span>Per page:</span>
            <select
              aria-label={`Items per page for ${itemLabel}`}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{
                padding: "5px 8px",
                borderRadius: 8,
                border: "1px solid #CBD5E1",
                background: "#FFFFFF",
                color: "#0F172A",
                fontSize: "0.82rem",
                fontWeight: 600,
              }}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Previous page"
            style={{
              ...btnBase,
              opacity: safePage <= 1 ? 0.45 : 1,
              cursor: safePage <= 1 ? "not-allowed" : "pointer",
            }}
          >
            &larr; Prev
          </button>

          {pageNums.map((p, idx) =>
            p === "ellipsis" ? (
              <span
                key={`el-${idx}`}
                style={{ padding: "0 4px", color: "#94A3B8", fontSize: "0.9rem" }}
              >
                &hellip;
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-current={p === safePage ? "page" : undefined}
                onClick={() => onPageChange(p)}
                style={{
                  ...btnBase,
                  background: p === safePage ? "#00A859" : "#FFFFFF",
                  borderColor: p === safePage ? "#00A859" : "#E2E8F0",
                  color: p === safePage ? "#FFFFFF" : "#0F172A",
                }}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Next page"
            style={{
              ...btnBase,
              opacity: safePage >= totalPages ? 0.45 : 1,
              cursor: safePage >= totalPages ? "not-allowed" : "pointer",
            }}
          >
            Next &rarr;
          </button>
        </div>
      )}
    </nav>
  );
}
