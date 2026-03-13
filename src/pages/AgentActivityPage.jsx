import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchAgents } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusDot = (s) => ({ Available: "#22c55e", Busy: "#ef4444", "On Break": "#eab308", Offline: "#9ca3af" }[s] || "#9ca3af");
const csatColor = (c) => c >= 4.5 ? "#16a34a" : c >= 4.0 ? "#0284c7" : c >= 3.0 ? "#d97706" : "#dc2626";

export default function AgentActivityPage() {
  const [filterStatus, setFilterStatus] = useState("All");
  const { data, loading, error } = useFetch(fetchAgents, []);
  const agents = data || [];
  const filtered = agents.filter((a) => filterStatus === "All" || a.status === filterStatus);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [filterStatus]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalConversations = agents.reduce((a, b) => a + (b.conversations || 0), 0);
  const totalTasksCompleted = agents.reduce((a, b) => a + (b.tasksCompleted || 0), 0);
  const avgCsat = agents.length > 0 ? (agents.reduce((a, b) => a + (b.csat || 0), 0) / agents.length).toFixed(1) : "—";

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Agent Activity</h1>
          <p className="page-subtitle">Performance metrics for all agents</p>
        </div>
        <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option>All</option><option>Available</option><option>Busy</option><option>On Break</option><option>Offline</option>
        </select>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Total Agents", value: agents.length, color: "#4f46e5" },
          { label: "Active Conversations", value: totalConversations, color: "#0284c7" },
          { label: "Tasks Completed Today", value: totalTasksCompleted, color: "#16a34a" },
          { label: "Avg CSAT", value: avgCsat, color: "#d97706" },
        ].map((s, i) => (
          <div key={i} className="card" style={{ padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)" }}>{s.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>
      <table className="data-table">
        <thead><tr><th>Agent</th><th>Status</th><th>Conversations</th><th>Avg Response</th><th>CSAT</th><th>Tasks Done</th><th>Tickets Resolved</th><th>Online Hours</th></tr></thead>
        <tbody>
          {paginated.map((a) => (
            <tr key={a._id || a.name}>
              <td style={{ fontWeight: 600 }}>{a.name}</td>
              <td><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: statusDot(a.status) }} />{a.status}</span></td>
              <td>{a.conversations}</td>
              <td style={{ fontFamily: "monospace", fontSize: 12 }}>{a.avgResponse}</td>
              <td style={{ fontWeight: 700, color: csatColor(a.csat) }}>{a.csat}</td>
              <td>{a.tasksCompleted}</td>
              <td>{a.ticketsResolved}</td>
              <td style={{ fontSize: 12 }}>{a.onlineHours}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
