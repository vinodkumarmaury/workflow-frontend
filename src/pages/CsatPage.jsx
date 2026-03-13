import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchCsatStats } from "../api";

const scoreColor = (s) => s >= 4.5 ? "#16a34a" : s >= 4.0 ? "#0284c7" : s >= 3.0 ? "#d97706" : "#dc2626";
const barColor = (s) => s >= 4 ? "#16a34a" : s >= 3 ? "#d97706" : "#dc2626";

export default function CsatPage() {
  const [period, setPeriod] = useState("30d");
  const { data, loading } = useFetch(fetchCsatStats, [], {});
  const { avg = 0, total = 0, satisfactionRate = 0, distribution = [], byAgent = [] } = data || {};
  const promoterPct = total > 0 ? Math.round((distribution.filter(d => d.score >= 4).reduce((a, d) => a + d.count, 0) / total) * 100) : 0;
  const detractorPct = total > 0 ? Math.round((distribution.filter(d => d.score <= 2).reduce((a, d) => a + d.count, 0) / total) * 100) : 0;
  const totalDist = distribution.reduce((a, d) => a + d.count, 0) || 1;

  const STATS = [
    { label: "Overall CSAT", value: String(avg), sub: "/ 5.0", color: "#16a34a" },
    { label: "Satisfaction Rate", value: satisfactionRate + "%", sub: "of tickets", color: "#4f46e5" },
    { label: "Promoters", value: promoterPct + "%", sub: "score 4-5", color: "#0284c7" },
    { label: "Detractors", value: detractorPct + "%", sub: "score 1-2", color: "#dc2626" },
  ];

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">CSAT</h1>
          <p className="page-subtitle">Customer Satisfaction scores and trends</p>
        </div>
        <select className="filter-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option>
        </select>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {STATS.map((s, i) => (
          <div key={i} className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.5)", marginBottom: 4 }}>{s.label}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</span>
              <span style={{ fontSize: 13, color: "rgba(0,0,0,0.4)" }}>{s.sub}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Score Distribution</h3>
          {distribution.map((d) => {
            const pct = Math.round((d.count / totalDist) * 100);
            return (
              <div key={d.score} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <span style={{ width: 20, fontSize: 13, fontWeight: 600, textAlign: "center" }}>{"★".repeat(d.score)}</span>
                <span style={{ width: 20, fontSize: 13, fontWeight: 600, textAlign: "center" }}>{d.score}</span>
                <div style={{ flex: 1, height: 10, background: "#f3f4f6", borderRadius: 5, overflow: "hidden" }}>
                  <div style={{ width: pct + "%", height: "100%", background: barColor(d.score), borderRadius: 5 }} />
                </div>
                <span style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", width: 60, textAlign: "right" }}>{d.count} ({pct}%)</span>
              </div>
            );
          })}
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>By Agent</h3>
          <table style={{ width: "100%", fontSize: 13 }}>
            <thead><tr>
              <th style={{ textAlign: "left", padding: "4px 0", fontSize: 11, color: "rgba(0,0,0,0.45)" }}>Agent</th>
              <th style={{ textAlign: "center", padding: "4px 0", fontSize: 11, color: "rgba(0,0,0,0.45)" }}>Score</th>
              <th style={{ textAlign: "center", padding: "4px 0", fontSize: 11, color: "rgba(0,0,0,0.45)" }}>Responses</th>
            </tr></thead>
            <tbody>
              {byAgent.map((a) => (
                <tr key={a.agent}>
                  <td style={{ padding: "8px 0", fontWeight: 500 }}>{a.agent}</td>
                  <td style={{ textAlign: "center", padding: "8px 0", fontWeight: 700, color: scoreColor(a.avg) }}>{a.avg}</td>
                  <td style={{ textAlign: "center", padding: "8px 0" }}>{a.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
