import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchECommerceIntegrations, createECommerceIntegration, deleteECommerceIntegration } from "../api";

const statusBadge = (s) => s === "Connected" ? { bg: "#f0fdf4", color: "#16a34a" } : { bg: "#fef2f2", color: "#dc2626" };
const platformIcon = { Shopify: "🛒", WooCommerce: "🔧", Magento: "🏪", BigCommerce: "📦", Custom: "🛍️" };

export default function ECommercePage() {
  const [search, setSearch] = useState("");
  const { data: integrations, loading, refetch } = useFetch(fetchECommerceIntegrations, [], []);
  const filtered = (integrations || []).filter((i) => i.platform.toLowerCase().includes(search.toLowerCase()) || (i.storeUrl || "").toLowerCase().includes(search.toLowerCase()));

  const handleCreate = async () => {
    const platform = prompt("Platform (Shopify, WooCommerce, Magento, BigCommerce, Custom):");
    if (!platform) return;
    const storeUrl = prompt("Store URL:");
    await createECommerceIntegration({ platform, storeUrl, status: "Connected" });
    refetch();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this integration?")) return;
    await deleteECommerceIntegration(id);
    refetch();
  };

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">E-Commerce</h1>
          <p className="page-subtitle">Manage e-commerce platform integrations</p>
        </div>
        <button className="btn-primary" onClick={handleCreate}>+ Connect Store</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search integrations…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
      </div>
      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        {filtered.map((i) => {
          const sb = statusBadge(i.status);
          return (
            <div key={i._id} className="card" style={{ padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 24 }}>{platformIcon[i.platform] || "🛍️"}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{i.platform}</div>
                    <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>{i.storeUrl}</div>
                  </div>
                </div>
                <span style={{ background: sb.bg, color: sb.color, padding: "3px 12px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{i.status}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, borderTop: "1px solid #f0f0f0", paddingTop: 12 }}>
                <span style={{ color: "rgba(0,0,0,0.45)" }}>Created: {new Date(i.createdAt).toLocaleDateString()}</span>
                <button className="btn-link-danger" style={{ fontSize: 11 }} onClick={() => handleDelete(i._id)}>Delete</button>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <div className="card" style={{ gridColumn: "span 2", padding: 40, textAlign: "center", color: "#9ca3af" }}>No integrations found. Click "+ Connect Store" to add one.</div>}
      </div>
      )}
    </div>
  );
}
