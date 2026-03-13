import React, { useState, useEffect } from "react";
import { fetchOverview } from "../api";

const DATE_RANGES = ["Last 7 days", "Last 14 days", "Last 30 days", "All time"];

function fmtCurrency(val) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val}`;
}

const STATUS_COLORS = {
  Delivered: "#16a34a",
  Shipped: "#0891b2",
  Pending: "#d97706",
  Cancelled: "#dc2626",
};


export default function OverviewPage() {
  const [dateRange, setDateRange] = useState("Last 14 days");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetchOverview()
      .then((d) => { setData(d); setError(null); })
      .catch((e) => setError(e.message || "Failed to load data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-container" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 300 }}>
        <div style={{ textAlign: "center", color: "#6b7280" }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
          <div>Loading overview data…</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-container" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 300 }}>
        <div style={{ textAlign: "center", color: "#dc2626" }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
          <div>{error || "No data available"}</div>
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 8 }}>Make sure the server is running on port 5000</div>
        </div>
      </div>
    );
  }

  const { tasks, orders, requests, datapoints } = data;
  const delivered = orders.byStatus?.Delivered || 0;

  const stats = [
    {
      label: "Total Orders", value: orders.total, color: "#4f46e5",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>,
    },
    {
      label: "Delivered", value: delivered, color: "#16a34a",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    },
    {
      label: "Active Workflows", value: tasks.active, color: "#7c3aed",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
    },
    {
      label: "Total Revenue", value: fmtCurrency(orders.totalRevenue), color: "#0891b2",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
    },
    {
      label: "Requests Submitted", value: requests.total, color: "#ea580c",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>,
    },
    {
      label: "Data Points", value: datapoints.total, color: "#d97706",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>,
    },
  ];

  const orderBarData = orders.byDate.map((d) => d.count);
  const requestBarData = requests.byDate.map((d) => d.count);
  const statusEntries = Object.entries(orders.byStatus);

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">Live analytics across orders, workflows, and requests</p>
        </div>
        <select
          className="filter-select"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          style={{ minWidth: 160 }}
        >
          {DATE_RANGES.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>

      {/* Stats cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16, marginBottom: 24 }}>
        {stats.map((stat) => (
          <div key={stat.label} className="card" style={{ padding: "20px 20px 16px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ color: stat.color, background: stat.color + "18", borderRadius: 8, padding: "6px 8px", display: "flex" }}>
                {stat.icon}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#16a34a", background: "#dcfce7", borderRadius: 20, padding: "2px 8px" }}>
                LIVE
              </span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: "#111827", lineHeight: 1.2 }}>{stat.value}</div>
            <div style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Orders — Last 14 Days</div>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 16 }}>Daily order volume</div>
          <BarChart data={orderBarData} color="#4f46e5" />
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Requests — Last 14 Days</div>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 16 }}>Daily request submissions</div>
          <BarChart data={requestBarData} color="#7c3aed" />
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16 }}>Order Status Breakdown</div>
          {statusEntries.length === 0 ? (
            <div style={{ color: "#6b7280", fontSize: 13 }}>No order data</div>
          ) : (
            statusEntries.map(([status, count]) => (
              <div key={status} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{status}</span>
                  <span style={{ color: "#6b7280" }}>{count} order{count !== 1 ? "s" : ""}</span>
                </div>
                <div style={{ background: "#f3f4f6", borderRadius: 4, height: 6, overflow: "hidden" }}>
                  <div style={{ width: `${(count / orders.total) * 100}%`, background: STATUS_COLORS[status] || "#4f46e5", height: "100%", borderRadius: 4 }} />
                </div>
              </div>
            ))
          )}
          <div style={{ marginTop: 8, fontSize: 12, color: "#6b7280" }}>
            Avg order value: {fmtCurrency(orders.avgOrderValue)}
          </div>
        </div>
      </div>

      {/* Workflow table + Recent Orders */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Workflow Summary</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                {["Workflow Name", "Objectives", "Data Fields", "Status"].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "6px 10px", color: "#6b7280", fontWeight: 600, fontSize: 12 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.list.map((task) => (
                <tr key={task.id} style={{ borderBottom: "1px solid #f9fafb" }}>
                  <td style={{ padding: "10px 10px", fontWeight: 500 }}>{task.name}</td>
                  <td style={{ padding: "10px 10px", color: "#374151" }}>{task.objectivesCount}</td>
                  <td style={{ padding: "10px 10px", color: "#374151" }}>{task.dataFieldsCount}</td>
                  <td style={{ padding: "10px 10px" }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 8px",
                      background: task.disabled ? "#fee2e2" : "#dcfce7",
                      color: task.disabled ? "#dc2626" : "#16a34a",
                    }}>
                      {task.disabled ? "Disabled" : "Active"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Recent Orders</div>
          {orders.recent.length === 0 ? (
            <div style={{ color: "#6b7280", fontSize: 13 }}>No recent orders</div>
          ) : (
            orders.recent.map((order) => (
              <div key={order.orderId} style={{ padding: "10px 0", borderBottom: "1px solid #f3f4f6" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{order.orderId}</div>
                    <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{order.customerName}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{fmtCurrency(order.totalAmount)}</div>
                    <span style={{
                      fontSize: 10, fontWeight: 600, borderRadius: 20, padding: "1px 6px",
                      background: (STATUS_COLORS[order.status] || "#4f46e5") + "20",
                      color: STATUS_COLORS[order.status] || "#4f46e5",
                    }}>
                      {order.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Request statistics */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Request Statistics</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 20 }}>
          <div>
            <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 4 }}>Total Requests</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#111827" }}>{requests.total}</div>
          </div>
          {Object.entries(requests.byStatus).length > 0 ? (
            Object.entries(requests.byStatus).map(([status, count]) => (
              <div key={status}>
                <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 4 }}>{status}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: "#111827" }}>{count}</div>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13, color: "#6b7280" }}>
              No request data yet. Requests submitted via the workflow chat will appear here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


/* SVG bar chart */
function BarChart({ data, color }) {
  const allZero = data.every((v) => v === 0);
  const max = allZero ? 1 : Math.max(...data);
  const W = 340, H = 100, pad = 4;
  const bw = (W - pad * (data.length + 1)) / data.length;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      {data.map((v, i) => {
        const bh = allZero ? 2 : Math.max(2, (v / max) * (H - 8));
        const x = pad + i * (bw + pad);
        const y = H - bh;
        return (
          <rect
            key={i}
            x={x} y={y} width={bw} height={bh}
            rx={2}
            fill={color}
            opacity={i === data.length - 1 ? 1 : 0.35 + (i / data.length) * 0.55}
          />
        );
      })}
    </svg>
  );
}

/* SVG line chart */
function LineChart({ data, color, min = 0, max }) {
  const mx = max ?? Math.max(...data);
  const mn = min;
  const W = 340, H = 100;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((v - mn) / (mx - mn)) * (H - 8) - 4;
    return `${x},${y}`;
  });
  const area = `M${pts[0]} ` + pts.slice(1).map((p) => `L${p}`).join(" ") + ` L${W},${H} L0,${H} Z`;
  const line = `M${pts[0]} ` + pts.slice(1).map((p) => `L${p}`).join(" ");
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`}>
      <path d={area} fill={color} opacity={0.12} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} />
      {data.map((v, i) => {
        const [x, y] = pts[i].split(",").map(Number);
        return <circle key={i} cx={x} cy={y} r={i === data.length - 1 ? 4 : 2.5} fill={color} />;
      })}
    </svg>
  );
}
