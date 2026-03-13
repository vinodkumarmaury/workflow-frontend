import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchCampaigns, createCampaign, updateCampaign, deleteCampaign } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Active: { bg: "#f0fdf4", color: "#16a34a" }, Scheduled: { bg: "#fef3c7", color: "#d97706" },
  Draft: { bg: "#f3f4f6", color: "#6b7280" }, Completed: { bg: "#e0f2fe", color: "#0284c7" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

const channelBg = (c) => c === "WhatsApp" ? "#dcfce7" : c === "SMS" ? "#fef3c7" : "#ede9fe";
const channelColor = (c) => c === "WhatsApp" ? "#16a34a" : c === "SMS" ? "#d97706" : "#7c3aed";

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function CampaignsPage() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const { data, loading, error, refetch } = useFetch(
    () => fetchCampaigns({ status: filterStatus !== "All" ? filterStatus : undefined, search: search || undefined }),
    [filterStatus, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", channel: "WhatsApp", status: "Draft", audience: 0, scheduledAt: "" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c) => { setEditItem(c); setForm({ name: c.name, channel: c.channel, status: c.status, audience: c.audience || 0, scheduledAt: c.scheduledAt || "" }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name) return alert("Campaign name is required");
    const payload = { ...form, audience: Number(form.audience) || 0 };
    if (editItem) { await updateCampaign(editItem._id || editItem.id, payload); }
    else { await createCampaign(payload); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (c) => {
    if (!window.confirm("Delete this campaign?")) return;
    await deleteCampaign(c._id || c.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Campaign" : "New Campaign"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Campaign Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Channel</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                  <option>WhatsApp</option><option>SMS</option><option>Email</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option>Draft</option><option>Active</option><option>Scheduled</option><option>Completed</option>
                </select>
              </div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Audience Size</label>
            <input className="search-input" type="number" style={{ width: "100%", marginBottom: 12 }} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Scheduled At</label>
            <input className="search-input" type="datetime-local" style={{ width: "100%", marginBottom: 16 }} value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Campaign"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Campaigns</h1>
          <p className="page-subtitle">Create and manage broadcast campaigns across channels</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ New Campaign</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search campaigns…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 260 }} />
        <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option>All</option><option>Active</option><option>Scheduled</option><option>Draft</option><option>Completed</option>
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Campaign</th><th>Channel</th><th>Status</th><th>Audience</th><th>Sent</th><th>Delivered</th><th>Read</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((c) => {
            const ss = statusStyle(c.status);
            return (
              <tr key={c._id || c.id}>
                <td style={{ fontWeight: 600 }}>{c.name}</td>
                <td><span style={{ background: channelBg(c.channel), color: channelColor(c.channel), padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{c.channel}</span></td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{c.status}</span></td>
                <td>{c.audience.toLocaleString()}</td>
                <td>{c.sent.toLocaleString()}</td>
                <td>{c.delivered.toLocaleString()}</td>
                <td>{c.read.toLocaleString()}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{c.created}</td>
                <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(c)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(c)}>Delete</button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
