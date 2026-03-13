import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchCampaigns } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Delivered: { bg: "#f0fdf4", color: "#16a34a" }, Completed: { bg: "#f0fdf4", color: "#16a34a" },
  Sending: { bg: "#fef3c7", color: "#d97706" }, Failed: { bg: "#fef2f2", color: "#dc2626" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

const logStatus = (c) => c.status === "Completed" ? "Delivered" : c.status;

export default function BroadcastLogsPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error } = useFetch(
    () => fetchCampaigns(),
    []
  );
  const allLogs = data || [];
  const filtered = search
    ? allLogs.filter((l) => l.name.toLowerCase().includes(search.toLowerCase()))
    : allLogs;
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const totalSent = allLogs.reduce((a, l) => a + (l.sent || 0), 0);
  const totalDelivered = allLogs.reduce((a, l) => a + (l.delivered || 0), 0);
  const totalRead = allLogs.reduce((a, l) => a + (l.read || 0), 0);

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Broadcast Logs</h1>
          <p className="page-subtitle">Delivery status and analytics for all broadcasts</p>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 20 }}>
        {[
          { label: "Total Sent", value: totalSent.toLocaleString(), color: "#4f46e5" },
          { label: "Delivered", value: totalDelivered.toLocaleString(), color: "#16a34a" },
          { label: "Read", value: totalRead.toLocaleString(), color: "#0284c7" },
          { label: "Delivery Rate", value: ((totalDelivered / totalSent) * 100).toFixed(1) + "%", color: "#d97706" },
        ].map((s, i) => (
          <div key={i} className="card" style={{ padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search campaigns…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 260 }} />
      </div>
      <table className="data-table">
        <thead><tr><th>Campaign</th><th>Channel</th><th>Status</th><th>Sent</th><th>Delivered</th><th>Read</th><th>Failed</th><th>Date</th></tr></thead>
        <tbody>
          {paginated.map((l) => {
            const ss = statusStyle(logStatus(l));
            return (
              <tr key={l._id || l.id}>
                <td style={{ fontWeight: 600 }}>{l.name}</td>
                <td>{l.channel}</td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{logStatus(l)}</span></td>
                <td>{(l.sent || 0).toLocaleString()}</td>
                <td>{(l.delivered || 0).toLocaleString()}</td>
                <td>{(l.read || 0).toLocaleString()}</td>
                <td style={{ color: (l.failed || 0) > 0 ? "#dc2626" : "inherit" }}>{(l.failed || 0).toLocaleString()}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{l.createdAt ? new Date(l.createdAt).toLocaleDateString() : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
