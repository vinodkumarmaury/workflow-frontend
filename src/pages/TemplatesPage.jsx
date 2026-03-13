import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTemplates, createTemplate, updateTemplate, deleteTemplate } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Approved: { bg: "#f0fdf4", color: "#16a34a" }, Pending: { bg: "#fef3c7", color: "#d97706" }, Rejected: { bg: "#fef2f2", color: "#dc2626" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

const catBg = (c) => c === "Marketing" ? "#ede9fe" : c === "Utility" ? "#e0f2fe" : "#fef3c7";
const catColor = (c) => c === "Marketing" ? "#7c3aed" : c === "Utility" ? "#0284c7" : "#d97706";

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function TemplatesPage() {
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const { data, loading, error, refetch } = useFetch(
    () => fetchTemplates({
      category: filterCat !== "All" ? filterCat : undefined,
      status: filterStatus !== "All" ? filterStatus : undefined,
      search: search || undefined,
    }),
    [filterCat, filterStatus, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", category: "Marketing", channel: "WhatsApp", status: "Pending", language: "en", body: "" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (t) => { setEditItem(t); setForm({ name: t.name, category: t.category, channel: t.channel, status: t.status, language: t.language || "en", body: t.body || "" }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name) return alert("Template name is required");
    if (editItem) { await updateTemplate(editItem._id || editItem.id, form); }
    else { await createTemplate(form); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (t) => {
    if (!window.confirm("Delete this template?")) return;
    await deleteTemplate(t._id || t.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Template" : "Create Template"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Template Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Category</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option>Marketing</option><option>Utility</option><option>Authentication</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Channel</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                  <option>WhatsApp</option><option>SMS</option>
                </select>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option>Pending</option><option>Approved</option><option>Rejected</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Language</label>
                <input className="search-input" style={{ width: "100%" }} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} />
              </div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Body</label>
            <textarea className="search-input" style={{ width: "100%", minHeight: 80, marginBottom: 16, resize: "vertical" }} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Template"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Templates</h1>
          <p className="page-subtitle">Manage WhatsApp & SMS message templates</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Create Template</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search templates…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 260 }} />
        <select className="filter-select" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option>All</option><option>Marketing</option><option>Utility</option><option>Authentication</option>
        </select>
        <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option>All</option><option>Approved</option><option>Pending</option><option>Rejected</option>
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Template Name</th><th>Category</th><th>Channel</th><th>Status</th><th>Language</th><th>Last Modified</th><th></th></tr></thead>
        <tbody>
          {paginated.map((t) => {
            const ss = statusStyle(t.status);
            return (
              <tr key={t._id || t.id}>
                <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{t.name}</td>
                <td><span style={{ background: catBg(t.category), color: catColor(t.category), padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{t.category}</span></td>
                <td>{t.channel}</td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{t.status}</span></td>
                <td>{t.language.toUpperCase()}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : "—"}</td>
                <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(t)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(t)}>Delete</button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
