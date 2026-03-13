import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTopProducts } from "../api";

export default function SalesPage() {
  const [period, setPeriod] = useState("30d");
  const { data: topProducts, loading, error } = useFetch(fetchTopProducts, [], []);

  const totalOrders = (topProducts || []).reduce((a, p) => a + (p.ordersCount || 0), 0);
  const totalRevenue = (topProducts || []).reduce((a, p) => a + (p.price || 0) * (p.ordersCount || 0), 0);
  const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  const dynamicStats = [
    { label: "Top Products Revenue", value: `₹${totalRevenue.toLocaleString()}`, color: "#16a34a", change: `${totalOrders} total orders` },
    { label: "Orders (Top 5)", value: totalOrders.toLocaleString(), color: "#4f46e5", change: "top 5 products" },
    { label: "Avg Order Value", value: `₹${aov.toLocaleString()}`, color: "#0284c7", change: "across top products" },
    { label: "Products Tracked", value: String(topProducts.length), color: "#d97706", change: "top by orders" },
  ];

  const maxOrders = Math.max(...topProducts.map((p) => p.ordersCount || 0), 1);

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Sales Insights</h1>
          <p className="page-subtitle">Revenue, orders, and product performance</p>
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
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Orders by Product</h3>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 120 }}>
            {topProducts.map((p) => (
              <div key={p._id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ width: "100%", height: ((p.ordersCount || 0) / maxOrders) * 100, background: "#4f46e5", borderRadius: "4px 4px 0 0", minHeight: 8 }} title={`${p.ordersCount} orders`} />
                <span style={{ fontSize: 9, color: "rgba(0,0,0,0.45)", textAlign: "center", lineHeight: 1.2 }}>{p.name.split(" ").slice(0, 2).join(" ")}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Top Products</h3>
          <table style={{ width: "100%", fontSize: 12 }}>
            <thead><tr><th style={{ textAlign: "left", padding: "4px 0", color: "rgba(0,0,0,0.45)", fontSize: 11 }}>Product</th><th style={{ textAlign: "right", padding: "4px 0", color: "rgba(0,0,0,0.45)", fontSize: 11 }}>Orders</th><th style={{ textAlign: "right", padding: "4px 0", color: "rgba(0,0,0,0.45)", fontSize: 11 }}>Revenue</th></tr></thead>
            <tbody>
              {topProducts.map((p) => (
                <tr key={p._id}>
                  <td style={{ padding: "6px 0", fontWeight: 500 }}>{p.name}</td>
                  <td style={{ textAlign: "right", padding: "6px 0" }}>{p.ordersCount}</td>
                  <td style={{ textAlign: "right", padding: "6px 0" }}>₹{((p.price || 0) * (p.ordersCount || 0)).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
