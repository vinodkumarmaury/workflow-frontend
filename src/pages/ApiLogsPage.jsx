import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchApiLogs, fetchApiLogStats } from "../api";

const PAGE_SIZE = 8;

function fmt(ts) {
  const d = new Date(ts);
  return d.toLocaleString("en-US", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

export default function ApiLogsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [expandedRow, setExpandedRow] = useState(null);

  const { data: logs, loading } = useFetch(() => fetchApiLogs({ status: statusFilter !== "all" ? statusFilter : undefined, search: search || undefined }), [statusFilter, search], []);
  const { data: stats } = useFetch(fetchApiLogStats, [], {});
  const filtered = logs || [];

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = { all: stats?.total || filtered.length, success: stats?.success || 0, failed: stats?.failed || 0 };
  const successRate = counts.all > 0 ? Math.round((counts.success / counts.all) * 100) + "%" : "0%";

  const handleFilterChange = (f) => { setStatusFilter(f); setPage(1); };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">API Logs</h1>
          <p className="page-subtitle">Execution logs for all API data point calls made during task runs</p>
        </div>
      </div>

      {/* Summary stats */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Total Calls", value: counts.all, color: "#4f46e5", bg: "#eef2ff" },
          { label: "Successful", value: counts.success, color: "#16a34a", bg: "#dcfce7" },
          { label: "Failed", value: counts.failed, color: "#dc2626", bg: "#fee2e2" },
          { label: "Success Rate", value: successRate, color: "#0891b2", bg: "#e0f2fe" },
        ].map((s) => (
          <div key={s.label} className="card" style={{ flex: 1, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: "#6b7280" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: "14px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {["all", "success", "failed"].map((f) => (
            <button
              key={f}
              onClick={() => handleFilterChange(f)}
              className={statusFilter === f ? "btn-primary" : "btn-outlined-sm"}
              style={{ textTransform: "capitalize", fontSize: 12 }}
            >
              {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
              <span style={{ marginLeft: 4, opacity: 0.7 }}>({counts[f]})</span>
            </button>
          ))}
        </div>
        <div style={{ marginLeft: "auto" }}>
          <input
            className="search-input"
            placeholder="Search API name or task..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ width: 240 }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: "hidden" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>API Name</th>
              <th>Method</th>
              <th>Status</th>
              <th>Code</th>
              <th>Duration</th>
              <th>Task</th>
              <th>Timestamp</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((log) => (
              <React.Fragment key={log.id}>
                <tr
                  onClick={() => setExpandedRow(expandedRow === log._id ? null : log._id)}
                  style={{ cursor: "pointer" }}
                >
                  <td style={{ fontWeight: 500 }}>{log.apiName}</td>
                  <td>
                    <span style={{
                      fontSize: 11, fontWeight: 700, borderRadius: 4, padding: "2px 7px",
                      background: log.method === "GET" ? "#dbeafe" : "#ede9fe",
                      color: log.method === "GET" ? "#1d4ed8" : "#7c3aed",
                    }}>{log.method}</span>
                  </td>
                  <td>
                    <span style={{
                      fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "3px 10px",
                      background: log.status === "success" ? "#dcfce7" : "#fee2e2",
                      color: log.status === "success" ? "#16a34a" : "#dc2626",
                    }}>{log.status}</span>
                  </td>
                  <td style={{ color: log.statusCode >= 400 ? "#dc2626" : "#374151", fontFamily: "monospace", fontWeight: 600 }}>{log.statusCode}</td>
                  <td style={{ fontFamily: "monospace", fontSize: 12, color: log.duration > 2000 ? "#dc2626" : "#374151" }}>{log.duration}ms</td>
                  <td style={{ color: "#6b7280", fontSize: 12 }}>{log.task}</td>
                  <td style={{ color: "#9ca3af", fontSize: 12, whiteSpace: "nowrap" }}>{fmt(log.timestamp)}</td>
                  <td>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      style={{ transform: expandedRow === log._id ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                      <path d="M6 9l6 6 6-6"/>
                    </svg>
                  </td>
                </tr>
                {expandedRow === log._id && (
                  <tr>
                    <td colSpan={8} style={{ background: "#f8fafc", padding: "16px 20px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>Request Body</div>
                          <pre style={{ margin: 0, fontSize: 12, background: "#1e293b", color: "#e2e8f0", padding: 12, borderRadius: 6, overflow: "auto" }}>
                            {typeof log.request === "string" ? (() => { try { return JSON.stringify(JSON.parse(log.request), null, 2); } catch { return log.request; } })() : JSON.stringify(log.request, null, 2)}
                          </pre>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>Response Body</div>
                          <pre style={{ margin: 0, fontSize: 12, background: "#1e293b", color: "#e2e8f0", padding: 12, borderRadius: 6, overflow: "auto" }}>
                            {typeof log.response === "string" ? (() => { try { return JSON.stringify(JSON.parse(log.response), null, 2); } catch { return log.response; } })() : JSON.stringify(log.response, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: 40, color: "#9ca3af" }}>No logs found</td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderTop: "1px solid #f3f4f6" }}>
            <span style={{ fontSize: 13, color: "#6b7280" }}>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="ant-pagination">
              <button className="ant-pagination-item" disabled={page === 1} onClick={() => setPage(p => p - 1)}>&lsaquo;</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button key={p} className={"ant-pagination-item" + (p === page ? " ant-pagination-item-active" : "")} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button className="ant-pagination-item" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>&rsaquo;</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
