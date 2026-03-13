import React from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchMyOverview } from "../api";

const pColor = (p) => ({ Urgent: "#dc2626", High: "#ea580c", Medium: "#d97706", Low: "#16a34a" }[p] || "#6b7280");
const sColor = (s) => ({ Open: "#d97706", "In Progress": "#0284c7" }[s] || "#6b7280");

export default function MyOverviewPage() {
  const { data, loading } = useFetch(fetchMyOverview, [], {});
  const { stats = {}, recentTickets = [] } = data || {};
  const { openTickets = 0, resolvedToday = 0, avgResponseMin = 0, activeAgents = 0 } = stats;

  const MY_STATS = [
    { label: "Open Tickets", value: String(openTickets), color: "#d97706" },
    { label: "Resolved Today", value: String(resolvedToday), color: "#4f46e5" },
    { label: "Avg Response", value: avgResponseMin + "m", color: "#16a34a" },
    { label: "Active Agents", value: String(activeAgents), color: "#0284c7" },
  ];

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;

  return (
    <div className="page-container">
      <div style={{ marginBottom: 20, paddingTop: 20 }}>
        <h1 className="page-title">My Overview</h1>
        <p className="page-subtitle">Your personal dashboard and activity</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {MY_STATS.map((s, i) => (
          <div key={i} className="card" style={{ padding: 18, textAlign: "center" }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Recent Tickets</h3>
        {recentTickets.length === 0 && <div style={{ color: "#9ca3af", fontSize: 13 }}>No tickets yet</div>}
        {recentTickets.map((t) => (
          <div key={t._id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid #f0f0f0" }}>
            <span style={{ fontFamily: "monospace", fontSize: 11, color: "rgba(0,0,0,0.45)", width: 80 }}>{t.ticketId}</span>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{t.subject}</span>
            <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: 10, fontWeight: 600, color: pColor(t.priority), background: pColor(t.priority) + "15" }}>{t.priority}</span>
            <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: 10, fontWeight: 600, color: sColor(t.status), background: sColor(t.status) + "15" }}>{t.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
