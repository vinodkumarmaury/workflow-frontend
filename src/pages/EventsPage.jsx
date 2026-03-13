import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchEvents, createEvent, updateEvent, deleteEvent } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusColor = (s) => s === "Active" ? "#16a34a" : s === "Paused" ? "#d97706" : "#6b7280";
const typeBg = (t) => t === "Webhook" ? "#ede9fe" : t === "API" ? "#e0f2fe" : "#fef3c7";
const typeColor = (t) => t === "Webhook" ? "#7c3aed" : t === "API" ? "#0284c7" : "#d97706";

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const { data, loading, error, refetch } = useFetch(
    () => fetchEvents({ type: filterType !== "All" ? filterType : undefined, search: search || undefined }),
    [filterType, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", type: "Webhook", status: "Active" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (ev) => { setEditItem(ev); setForm({ name: ev.name, type: ev.type, status: ev.status }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name) return alert("Event name is required");
    if (editItem) { await updateEvent(editItem._id || editItem.id, form); }
    else { await createEvent(form); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (ev) => {
    if (!window.confirm("Delete this event?")) return;
    await deleteEvent(ev._id || ev.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Event" : "Create Event"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Event Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Type</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option>Webhook</option><option>API</option><option>Schedule</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option>Active</option><option>Paused</option>
                </select>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Event"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Events</h1>
          <p className="page-subtitle">Manage webhook and API events that trigger broadcasts</p>
        </div>
        <button className="btn-primary" onClick={openCreate} style={{ display: "flex", alignItems: "center", gap: 6 }}>+ Create Event</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search events…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 260 }} />
        <select className="filter-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option>All</option><option>Webhook</option><option>API</option><option>Schedule</option>
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Event Name</th><th>Type</th><th>Status</th><th>Trigger Count</th><th>Last Triggered</th><th></th></tr></thead>
        <tbody>
          {paginated.map((e) => (
            <tr key={e._id || e.id}>
              <td style={{ fontWeight: 600 }}>{e.name}</td>
              <td><span style={{ background: typeBg(e.type), color: typeColor(e.type), padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{e.type}</span></td>
              <td><span style={{ color: statusColor(e.status), fontWeight: 500 }}>● {e.status}</span></td>
              <td>{e.count.toLocaleString()}</td>
              <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{e.lastTriggered ? new Date(e.lastTriggered).toLocaleString() : "—"}</td>
              <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(e)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(e)}>Delete</button></div></td>
            </tr>
          ))}
          {filtered.length === 0 && <tr><td colSpan={6} className="no-data-text" style={{ textAlign: "center", padding: 40 }}>No events found</td></tr>}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
