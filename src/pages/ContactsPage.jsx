import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchContacts, createContact, updateContact, deleteContact } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const tagColor = (t) => ({ VIP: "#7c3aed", Repeat: "#0284c7", New: "#16a34a", Inactive: "#9ca3af", Wholesale: "#d97706", Referral: "#ec4899" }[t] || "#6b7280");

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function ContactsPage() {
  const [search, setSearch] = useState("");
  const [filterSeg, setFilterSeg] = useState("All");
  const { data, loading, error, refetch } = useFetch(
    () => fetchContacts({ segment: filterSeg !== "All" ? filterSeg : undefined, search: search || undefined }),
    [filterSeg, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const segments = [...new Set(filtered.map((c) => c.segment).filter(Boolean))];

  const emptyForm = { name: "", phone: "", email: "", tags: "", segment: "" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c) => { setEditItem(c); setForm({ name: c.name, phone: c.phone, email: c.email || "", tags: (c.tags || []).join(", "), segment: c.segment || "" }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name || !form.phone) return alert("Name and Phone are required");
    const payload = { ...form, tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [] };
    if (editItem) { await updateContact(editItem._id || editItem.id, payload); }
    else { await createContact(payload); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (c) => {
    if (!window.confirm("Delete this contact?")) return;
    await deleteContact(c._id || c.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Contact" : "Add Contact"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Phone *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Email</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Tags (comma-separated)</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} placeholder="VIP, Repeat, New" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Segment</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 16 }} value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Add Contact"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle">{filtered.length} contacts total</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-outlined-sm">Import</button>
          <button className="btn-outlined-sm">Export</button>
          <button className="btn-primary" onClick={openCreate}>+ Add Contact</button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search by name, phone, email…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 300 }} />
        <select className="filter-select" value={filterSeg} onChange={(e) => setFilterSeg(e.target.value)}>
          <option>All</option>
          {segments.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Tags</th><th>Segment</th><th>Last Activity</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((c) => (
            <tr key={c._id || c.id}>
              <td style={{ fontWeight: 600 }}>{c.name}</td>
              <td style={{ fontFamily: "monospace", fontSize: 12 }}>{c.phone}</td>
              <td style={{ fontSize: 12 }}>{c.email}</td>
              <td>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {c.tags.map((t) => (
                    <span key={t} style={{ background: tagColor(t) + "18", color: tagColor(t), padding: "1px 8px", borderRadius: 100, fontSize: 10, fontWeight: 600 }}>{t}</span>
                  ))}
                </div>
              </td>
              <td><span className="tag-pill">{c.segment}</span></td>
              <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{new Date(c.lastActivity).toLocaleDateString()}</td>
              <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(c)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(c)}>Delete</button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
