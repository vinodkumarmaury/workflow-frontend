import React from "react";

const PAGE_SIZE = 10;

/**
 * Pagination — reusable client-side pagination component.
 *
 * Props:
 *   page        : current 1-based page number
 *   totalItems  : total number of items (after filtering)
 *   pageSize    : items per page (default 10)
 *   onPageChange: (newPage) => void
 */
export default function Pagination({ page, totalItems, pageSize = PAGE_SIZE, onPageChange }) {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  /* Build visible page numbers with ellipsis for large page counts */
  const getPages = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = [];
    pages.push(1);
    if (page > 3) pages.push("…l");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push("…r");
    pages.push(totalPages);
    return pages;
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderTop: "1px solid #f3f4f6" }}>
      <span style={{ fontSize: 13, color: "#6b7280" }}>
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="ant-pagination">
        <button className="ant-pagination-item" disabled={page === 1} onClick={() => onPageChange(page - 1)}>&lsaquo;</button>
        {getPages().map((p) =>
          typeof p === "string" ? (
            <span key={p} style={{ padding: "0 4px", color: "#9ca3af", fontSize: 12, userSelect: "none" }}>…</span>
          ) : (
            <button key={p} className={"ant-pagination-item" + (p === page ? " ant-pagination-item-active" : "")} onClick={() => onPageChange(p)}>{p}</button>
          )
        )}
        <button className="ant-pagination-item" disabled={page === totalPages} onClick={() => onPageChange(page + 1)}>&rsaquo;</button>
      </div>
    </div>
  );
}

export { PAGE_SIZE };
