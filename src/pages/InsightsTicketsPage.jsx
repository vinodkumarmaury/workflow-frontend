import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTicketStats } from "../api";

function BarChart({ data, maxVal }) {
  if (!data || !data.length) return null;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 120, padding: "0 8px" }}>
      {data.map((d) => (
        <div key={d.day} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <div style={{ display: "flex", gap: 3, alignItems: "flex-end", width: "100%" }}>
            <div style={{ flex: 1, height: maxVal ? (d.created / maxVal) * 100 : 4, background: "#4f46e5", borderRadius: "3px 3px 0 0", minHeight: 4 }} title={`Created: ${d.created}`} />
            <div style={{ flex: 1, height: maxVal ? (d.resolved / maxVal) * 100 : 4, background: "#16a34a", borderRadius: "3px 3px 0 0", minHeight: 4 }} title={`Resolved: ${d.resolved}`} />
          </div>
          <span style={{ fontSize: 10, color: "rgba(0,0,0,0.45)" }}>{d.day}</span>
        </div>
      ))}
    </div>
  );
}

export default function InsightsTicketsPage() {
  const [period, setPeriod] = useState("7d");
  const { data: stats, loading, error } = useFetch(fetchTicketStats, [period]);

  const byStatus = stats?.byStatus || [];
  const byPriority = stats?.byPriority || [];
  const byDay = stats?.byDay || [];

  const totalOpen = byStatus.find((s) => s._id === "Open")?.count || 0;
  const totalAll = byStatus.reduce((a, s) => a + s.count, 0);
  const maxByStatus = Math.max(...byStatus.map((s) => s.count), 1);
  const maxByPriority = Math.max(...byPriority.map((p) => p.count), 1);
  const maxDayVal = Math.max(...byDay.map((d) => Math.max(d.created || 0, d.resolved || 0)), 1);

  const STATUS_COLORS = { Open: "#d97706", "In Progress": "#0284c7", Resolved: "#16a34a", Closed: "#6b7280" };
  const PRIO_COLORS = { Urgent: "#dc2626", High: "#ea580c", Medium: "#d97706", Low: "#16a34a" };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  const dynamicStats = [
    { label: "Total Open", value: String(totalOpen), color: "#d97706", change: `${totalAll} total` },
    { label: "Tickets (Total)", value: String(totalAll), color: "#4f46e5", change: "all-time" },
    { label: "By Status Groups", value: String(byStatus.length), color: "#16a34a", change: "status types" },
    { label: "By Priority Groups", value: String(byPriority.length), color: "#0284c7", change: "priority types" },
  ];

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Ticket Insights</h1>
          <p className="page-subtitle">Analytics and performance metrics for support tickets</p>
        </div>
        <select className="filter-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option>
        </select>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {dynamicStats.map((s, i) => (
          <div key={i} className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", marginTop: 4 }}>{s.change}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>By Status</h3>
          {byStatus.map((b) => (
            <div key={b._id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span style={{ width: 90, fontSize: 12, fontWeight: 500 }}>{b._id}</span>
              <div style={{ flex: 1, height: 8, background: "#f3f4f6", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: Math.round((b.count / maxByStatus) * 100) + "%", height: "100%", background: STATUS_COLORS[b._id] || "#6b7280", borderRadius: 4 }} />
              </div>
              <span style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", width: 40, textAlign: "right" }}>{b.count}</span>
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>By Priority</h3>
          {byPriority.map((b) => (
            <div key={b._id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span style={{ width: 80, fontSize: 12, fontWeight: 500 }}>{b._id}</span>
              <div style={{ flex: 1, height: 8, background: "#f3f4f6", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: Math.round((b.count / maxByPriority) * 100) + "%", height: "100%", background: PRIO_COLORS[b._id] || "#6b7280", borderRadius: 4 }} />
              </div>
              <span style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", width: 40, textAlign: "right" }}>{b.count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Created vs Resolved</h3>
          <div style={{ display: "flex", gap: 16, fontSize: 11 }}>
            <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#4f46e5", marginRight: 4 }} />Created</span>
            <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#16a34a", marginRight: 4 }} />Resolved</span>
          </div>
        </div>
        <BarChart data={byDay} maxVal={maxDayVal} />
      </div>
    </div>
  );
}
