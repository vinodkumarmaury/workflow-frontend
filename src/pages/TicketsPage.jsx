import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchTickets, createTicket, updateTicket, deleteTicket } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Open: { bg: "#fef3c7", color: "#d97706" }, "In Progress": { bg: "#e0f2fe", color: "#0284c7" },
  Resolved: { bg: "#f0fdf4", color: "#16a34a" }, Closed: { bg: "#f3f4f6", color: "#6b7280" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

const prioStyle = (p) => ({
  Urgent: { bg: "#fef2f2", color: "#dc2626" }, High: { bg: "#fff7ed", color: "#ea580c" },
  Medium: { bg: "#fef3c7", color: "#d97706" }, Low: { bg: "#f0fdf4", color: "#16a34a" },
}[p] || { bg: "#f3f4f6", color: "#6b7280" });

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function TicketsPage() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");
  const { data, loading, error, refetch } = useFetch(
    () => fetchTickets({
      status: filterStatus !== "All" ? filterStatus : undefined,
      priority: filterPriority !== "All" ? filterPriority : undefined,
      search: search || undefined,
    }),
    [filterStatus, filterPriority, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const counts = { Open: 0, "In Progress": 0, Resolved: 0, Closed: 0 };
  filtered.forEach((t) => { if (counts[t.status] !== undefined) counts[t.status]++; });

  const emptyForm = { subject: "", customer: "", status: "Open", priority: "Medium", assignee: "", channel: "WhatsApp" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (t) => { setEditItem(t); setForm({ subject: t.subject, customer: t.customer, status: t.status, priority: t.priority, assignee: t.assignee || "", channel: t.channel }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.subject || !form.customer) return alert("Subject and Customer are required");
    if (editItem) { await updateTicket(editItem._id || editItem.ticketId, form); }
    else { await createTicket(form); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (t) => {
    if (!window.confirm("Delete this ticket?")) return;
    await deleteTicket(t._id || t.ticketId);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Ticket" : "Create Ticket"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Subject *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Customer *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Priority</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  <option>Urgent</option><option>High</option><option>Medium</option><option>Low</option>
                </select>
              </div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Assignee</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Channel</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 16 }} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              <option>WhatsApp</option><option>Email</option><option>Phone</option><option>LiveChat</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Ticket"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Tickets</h1>
          <p className="page-subtitle">Manage customer support tickets</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Create Ticket</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        {Object.entries(counts).map(([k, v]) => {
          const ss = statusStyle(k);
          return (
            <div key={k} className="card" style={{ padding: 14, textAlign: "center", cursor: "pointer", borderLeft: `3px solid ${ss.color}` }}
              onClick={() => setFilterStatus(filterStatus === k ? "All" : k)}>
              <div style={{ fontSize: 11, color: "rgba(0,0,0,0.5)", textTransform: "uppercase", fontWeight: 600 }}>{k}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: ss.color }}>{v}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search tickets…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
        <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option>All</option><option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
        </select>
        <select className="filter-select" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
          <option>All</option><option>Urgent</option><option>High</option><option>Medium</option><option>Low</option>
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>#</th><th>Subject</th><th>Customer</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Channel</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((t) => {
            const ss = statusStyle(t.status); const ps = prioStyle(t.priority);
            return (
              <tr key={t._id || t.ticketId}>
                <td style={{ fontFamily: "monospace", fontSize: 12 }}>{t.ticketId}</td>
                <td style={{ fontWeight: 600 }}>{t.subject}</td>
                <td>{t.customer}</td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{t.status}</span></td>
                <td><span style={{ background: ps.bg, color: ps.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{t.priority}</span></td>
                <td>{t.assignee || <span style={{ color: "#9ca3af" }}>Unassigned</span>}</td>
                <td style={{ fontSize: 12 }}>{t.channel}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{t.createdAt ? new Date(t.createdAt).toLocaleString() : "—"}</td>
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
