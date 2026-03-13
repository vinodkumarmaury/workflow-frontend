import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTeams, createTeam, updateTeam, deleteTeam } from "../api";

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function TeamsPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refetch } = useFetch(fetchTeams, []);
  const teams = data || [];
  const filtered = teams.filter((t) =>
    t.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.lead?.toLowerCase().includes(search.toLowerCase())
  );

  const emptyForm = { name: "", lead: "", members: "", status: "Active" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (t) => { setEditItem(t); setForm({ name: t.name, lead: t.lead || "", members: (t.members || []).join(", "), status: t.status }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name || !form.lead) return alert("Team name and Lead are required");
    const payload = { ...form, members: form.members ? form.members.split(",").map((m) => m.trim()).filter(Boolean) : [] };
    if (editItem) { await updateTeam(editItem._id || editItem.id, payload); }
    else { await createTeam(payload); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (t) => {
    if (!window.confirm("Delete this team?")) return;
    await deleteTeam(t._id || t.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Team" : "Create Team"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Team Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Team Lead *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Members (comma-separated)</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} placeholder="Alice, Bob, Charlie" value={form.members} onChange={(e) => setForm({ ...form, members: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 16 }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Active</option><option>Inactive</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Team"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Teams</h1>
          <p className="page-subtitle">Manage agent teams and assignments</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Create Team</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search teams…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
        {filtered.map((t) => (
          <div key={t._id || t.id} className="card" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{t.name}</div>
              <span style={{ background: t.status === "Active" ? "#f0fdf4" : "#f3f4f6", color: t.status === "Active" ? "#16a34a" : "#6b7280", padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{t.status}</span>
            </div>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", marginBottom: 8 }}>Lead: <strong>{t.lead}</strong></div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 12 }}>
                {(t.members || []).map((m) => (
                <span key={m} style={{ background: "#f3f4f6", padding: "2px 8px", borderRadius: 4, fontSize: 11 }}>{m}</span>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, borderTop: "1px solid #f0f0f0", paddingTop: 10, color: "rgba(0,0,0,0.55)" }}>
              <span>Open Tickets: <strong>{t.tickets}</strong></span>
              <span>Avg Response: <strong>{t.avgResponse}</strong></span>
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <button className="btn-outlined-sm" onClick={() => openEdit(t)}>Edit</button>
              <button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(t)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
