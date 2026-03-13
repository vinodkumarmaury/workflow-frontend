import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchBusinesses, createBusiness, updateBusiness, deleteBusiness } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusColor = (s) => s === "Active" ? { bg: "#f0fdf4", color: "#16a34a" } : { bg: "#fef2f2", color: "#dc2626" };

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function BusinessesPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refetch } = useFetch(fetchBusinesses, []);
  const businesses = data || [];
  const filtered = businesses.filter((b) =>
    b.name?.toLowerCase().includes(search.toLowerCase()) || b.type?.toLowerCase().includes(search.toLowerCase())
  );
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", type: "", contact: "", phone: "", status: "Active" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (b) => { setEditItem(b); setForm({ name: b.name, type: b.type || "", contact: b.contact || "", phone: b.phone || "", status: b.status }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name) return alert("Business name is required");
    if (editItem) { await updateBusiness(editItem._id || editItem.id, form); }
    else { await createBusiness(form); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (b) => {
    if (!window.confirm("Delete this business?")) return;
    await deleteBusiness(b._id || b.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Business" : "Add Business"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Business Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Type</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} placeholder="e.g. Retail, SaaS, Manufacturing" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Contact Person</label>
                <input className="search-input" style={{ width: "100%" }} value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Phone</label>
                <input className="search-input" style={{ width: "100%" }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 16 }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Active</option><option>Inactive</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Add Business"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Businesses</h1>
          <p className="page-subtitle">Manage business entities and organizations</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Add Business</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search businesses…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
      </div>
      <table className="data-table">
        <thead><tr><th>Business</th><th>Type</th><th>Contact</th><th>Phone</th><th>Stores</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((b) => {
            const sc = statusColor(b.status);
            return (
              <tr key={b._id || b.id}>
                <td style={{ fontWeight: 600 }}>{b.name}</td>
                <td><span className="tag-pill">{b.type}</span></td>
                <td style={{ fontSize: 12 }}>{b.contact}</td>
                <td style={{ fontSize: 12 }}>{b.phone}</td>
                <td style={{ textAlign: "center" }}>{b.stores}</td>
                <td><span style={{ background: sc.bg, color: sc.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{b.status}</span></td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{b.createdAt ? new Date(b.createdAt).toLocaleDateString() : b.created}</td>
                <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(b)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(b)}>Delete</button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
