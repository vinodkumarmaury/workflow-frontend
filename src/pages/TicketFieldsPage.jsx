import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTicketFields, createTicketField, updateTicketField, deleteTicketField } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const typeColors = {
  Text: "#4f46e5", Dropdown: "#0284c7", Number: "#16a34a", Textarea: "#d97706", Checkbox: "#7c3aed", "File Upload": "#ea580c",
};

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function TicketFieldsPage() {
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("All");
  const { data, loading, error, refetch } = useFetch(fetchTicketFields, []);
  const fields = data || [];
  const groups = ["All", ...new Set(fields.map((f) => f.group).filter(Boolean))];
  const filtered = fields.filter((f) =>
    (groupFilter === "All" || f.group === groupFilter) &&
    (f.name?.toLowerCase().includes(search.toLowerCase()) || f.key?.toLowerCase().includes(search.toLowerCase()))
  );
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search, groupFilter]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", key: "", type: "Text", group: "", required: false, description: "", options: "" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (f) => { setEditItem(f); setForm({ name: f.name, key: f.key, type: f.type, group: f.group || "", required: f.required || false, description: f.description || "", options: (f.options || []).join(", ") }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name || !form.key) return alert("Field name and Key are required");
    const payload = { ...form, options: form.options ? form.options.split(",").map((o) => o.trim()).filter(Boolean) : [] };
    if (editItem) { await updateTicketField(editItem._id || editItem.id, payload); }
    else { await createTicketField(payload); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (f) => {
    if (!window.confirm("Delete this field?")) return;
    await deleteTicketField(f._id || f.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Ticket Field" : "Add Ticket Field"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Field Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Key *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} placeholder="e.g. custom_priority" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Type</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option>Text</option><option>Dropdown</option><option>Number</option><option>Textarea</option><option>Checkbox</option><option>File Upload</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Group</label>
                <input className="search-input" style={{ width: "100%" }} value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <input type="checkbox" id="tf-required" checked={form.required} onChange={(e) => setForm({ ...form, required: e.target.checked })} />
              <label htmlFor="tf-required" style={{ fontSize: 12, fontWeight: 600 }}>Required</label>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Description</label>
            <textarea className="search-input" style={{ width: "100%", minHeight: 50, marginBottom: 12, resize: "vertical" }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Options (comma-separated, for Dropdown)</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 16 }} placeholder="Option A, Option B, Option C" value={form.options} onChange={(e) => setForm({ ...form, options: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Add Field"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Ticket Fields</h1>
          <p className="page-subtitle">Configure custom fields for support tickets</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Add Field</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search fields…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
        <select className="filter-select" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Field Name</th><th>Key</th><th>Type</th><th>Group</th><th>Required</th><th>Description</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((f) => (
            <tr key={f._id || f.id}>
              <td style={{ fontWeight: 600 }}>{f.name}</td>
              <td style={{ fontFamily: "monospace", fontSize: 12, color: "rgba(0,0,0,0.55)" }}>{f.key}</td>
              <td><span style={{ background: (typeColors[f.type] || "#6b7280") + "15", color: typeColors[f.type] || "#6b7280", padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{f.type}</span></td>
              <td><span className="tag-pill">{f.group}</span></td>
              <td>{f.required ? <span style={{ color: "#dc2626", fontWeight: 600, fontSize: 12 }}>Required</span> : <span style={{ color: "#9ca3af", fontSize: 12 }}>Optional</span>}</td>
              <td style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", maxWidth: 220 }}>{f.description}</td>
              <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(f)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(f)}>Delete</button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
