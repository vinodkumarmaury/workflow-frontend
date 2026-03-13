import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchSegments, createSegment, updateSegment, deleteSegment } from "../api";

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function SegmentsPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refetch } = useFetch(
    () => fetchSegments({ search: search || undefined }),
    [search]
  );
  const filtered = data || [];

  const emptyForm = { name: "", description: "", criteria: "", count: 0 };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (s) => { setEditItem(s); setForm({ name: s.name, description: s.description || "", criteria: s.criteria || "", count: s.count || 0 }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name) return alert("Segment name is required");
    const payload = { ...form, count: Number(form.count) || 0 };
    if (editItem) { await updateSegment(editItem._id || editItem.id, payload); }
    else { await createSegment(payload); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (s) => {
    if (!window.confirm("Delete this segment?")) return;
    await deleteSegment(s._id || s.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Segment" : "Create Segment"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Segment Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Description</label>
            <textarea className="search-input" style={{ width: "100%", minHeight: 60, marginBottom: 12, resize: "vertical" }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Criteria</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} placeholder='e.g. orders > 5 AND region = "North"' value={form.criteria} onChange={(e) => setForm({ ...form, criteria: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Contact Count</label>
            <input className="search-input" type="number" style={{ width: "100%", marginBottom: 16 }} value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Segment"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Segments</h1>
          <p className="page-subtitle">Audience segments for targeted broadcasts</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Create Segment</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search segments…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 260 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {filtered.map((s) => (
          <div key={s._id || s.id} className="card" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>{s.name}</h3>
              <span style={{ background: "#ede9fe", color: "#4f46e5", padding: "2px 10px", borderRadius: 100, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>{s.count.toLocaleString()} contacts</span>
            </div>
            <p style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", margin: "0 0 10px" }}>{s.description}</p>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.45)", background: "#f9fafb", padding: "6px 10px", borderRadius: 6, fontFamily: "monospace", marginBottom: 10 }}>{s.criteria}</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, color: "rgba(0,0,0,0.4)" }}>Updated {s.updatedAt ? new Date(s.updatedAt).toLocaleDateString() : "—"}</span>
              <button className="btn-outlined-sm" onClick={() => openEdit(s)}>Edit</button>
              <button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(s)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
