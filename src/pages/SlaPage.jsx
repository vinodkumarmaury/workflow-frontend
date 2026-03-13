import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchSlaStats } from "../api";

const prioColor = (p) => ({ Urgent: "#dc2626", High: "#ea580c", Medium: "#d97706", Low: "#16a34a" }[p] || "#6b7280");

export default function SlaPage() {
  const [period, setPeriod] = useState("7d");
  const { data, loading } = useFetch(fetchSlaStats, [], {});
  const { total = 0, firstResponseRate = 0, resolutionRate = 0, breached = [], byPriority = [] } = data || {};

  const SLA_STATS = [
    { label: "First Response Rate", value: firstResponseRate + "%", color: "#16a34a", sub: "Target: 95%" },
    { label: "Breached Tickets", value: String(breached.length), color: "#dc2626", sub: `of ${total} total` },
    { label: "Resolution Rate", value: resolutionRate + "%", color: "#4f46e5", sub: "SLA: <24h" },
    { label: "Total Tickets", value: String(total), color: "#0284c7", sub: "All time" },
  ];

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">SLA</h1>
          <p className="page-subtitle">Service Level Agreement compliance tracking</p>
        </div>
        <select className="filter-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option>
        </select>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {SLA_STATS.map((s, i) => (
          <div key={i} className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", marginTop: 4 }}>{s.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Compliance by Priority</h3>
          <table style={{ width: "100%", fontSize: 13 }}>
            <thead><tr>
              <th style={{ textAlign: "left", fontSize: 11, color: "rgba(0,0,0,0.45)", padding: "4px 0" }}>Priority</th>
              <th style={{ textAlign: "center", fontSize: 11, color: "rgba(0,0,0,0.45)", padding: "4px 0" }}>Total</th>
            </tr></thead>
            <tbody>
              {byPriority.map((r) => (
                <tr key={r._id}>
                  <td style={{ padding: "8px 0", fontWeight: 600, color: prioColor(r._id) }}>{r._id}</td>
                  <td style={{ textAlign: "center", padding: "8px 0" }}>{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: "#dc2626" }}>Recent Breaches</h3>
          {breached.length === 0 && <div style={{ color: "#9ca3af", fontSize: 13 }}>No SLA breaches found</div>}
          {breached.slice(0, 10).map((b) => (
            <div key={b._id} style={{ padding: "10px 12px", background: "#fef2f2", borderRadius: 6, marginBottom: 8, borderLeft: "3px solid #dc2626" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{b.ticketId}</span>
                <span style={{ fontSize: 11, color: prioColor(b.priority), fontWeight: 600 }}>{b.priority}</span>
              </div>
              <div style={{ fontSize: 12, color: "rgba(0,0,0,0.65)" }}>{b.subject}</div>
              <div style={{ fontSize: 11, color: "#dc2626", marginTop: 4 }}>
                {b.frBreached && "First Response breached"}{b.frBreached && b.resBreached && " · "}{b.resBreached && "Resolution breached"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
