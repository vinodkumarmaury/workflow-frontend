import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTaskRuns } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Success: { bg: "#f0fdf4", color: "#16a34a" }, Failed: { bg: "#fef2f2", color: "#dc2626" }, Running: { bg: "#fef3c7", color: "#d97706" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

function fmtDuration(ms) {
  if (!ms) return "—";
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default function TaskRunsPage() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const { data, loading, error } = useFetch(
    () => fetchTaskRuns({ status: filterStatus !== "All" ? filterStatus : undefined, search: search || undefined }),
    [filterStatus, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const success = filtered.filter((r) => r.status === "Success").length;
  const failed = filtered.filter((r) => r.status === "Failed").length;
  const running = filtered.filter((r) => r.status === "Running").length;

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Task Runs</h1>
          <p className="page-subtitle">History of task executions and their outcomes</p>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 20 }}>
        {[
          { label: "Total Runs", value: filtered.length, color: "#4f46e5" },
          { label: "Successful", value: success, color: "#16a34a" },
          { label: "Failed", value: failed, color: "#dc2626" },
          { label: "Running", value: running, color: "#d97706" },
        ].map((s, i) => (
          <div key={i} className="card" style={{ padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)" }}>{s.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search by task or customer…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
        <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option>All</option><option>Success</option><option>Failed</option><option>Running</option>
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Task</th><th>Customer</th><th>Status</th><th>Objectives</th><th>Duration</th><th>Started</th><th>Completed</th></tr></thead>
        <tbody>
          {paginated.map((r) => {
            const ss = statusStyle(r.status);
            return (
              <tr key={r._id || r.id}>
                <td style={{ fontWeight: 600 }}>{r.taskName}</td>
                <td>{r.customer}</td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{r.status}</span></td>
                <td>{r.objectivesDone}/{r.objectivesTotal}</td>
                <td style={{ fontFamily: "monospace", fontSize: 12 }}>{fmtDuration(r.durationMs)}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{r.startedAt ? new Date(r.startedAt).toLocaleTimeString() : "—"}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{r.completedAt ? new Date(r.completedAt).toLocaleTimeString() : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
