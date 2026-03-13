import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchStores, createStore, updateStore, deleteStore } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Open: { bg: "#f0fdf4", color: "#16a34a" }, Closed: { bg: "#fef2f2", color: "#dc2626" }, "Temporarily Closed": { bg: "#fef3c7", color: "#d97706" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function StoresPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refetch } = useFetch(fetchStores, []);
  const stores = data || [];
  const filtered = stores.filter((s) =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.business?.toLowerCase().includes(search.toLowerCase()) ||
    s.address?.toLowerCase().includes(search.toLowerCase())
  );
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [search]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", business: "", address: "", phone: "", hours: "", status: "Open" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (s) => { setEditItem(s); setForm({ name: s.name, business: s.business || "", address: s.address || "", phone: s.phone || "", hours: s.hours || "", status: s.status }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name || !form.business) return alert("Store name and Business are required");
    if (editItem) { await updateStore(editItem._id || editItem.id, form); }
    else { await createStore(form); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (s) => {
    if (!window.confirm("Delete this store?")) return;
    await deleteStore(s._id || s.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Store" : "Add Store"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Store Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Business *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.business} onChange={(e) => setForm({ ...form, business: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Address</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Phone</label>
                <input className="search-input" style={{ width: "100%" }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Hours</label>
                <input className="search-input" style={{ width: "100%" }} placeholder="e.g. 9AM-9PM" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
              </div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 16 }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Open</option><option>Closed</option><option>Temporarily Closed</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Add Store"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Stores</h1>
          <p className="page-subtitle">Manage store locations</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Add Store</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search stores…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
      </div>
      <table className="data-table">
        <thead><tr><th>Store</th><th>Business</th><th>Address</th><th>Phone</th><th>Hours</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((s) => {
            const ss = statusStyle(s.status);
            return (
              <tr key={s._id || s.id}>
                <td style={{ fontWeight: 600 }}>{s.name}</td>
                <td>{s.business}</td>
                <td style={{ fontSize: 12, maxWidth: 220 }}>{s.address}</td>
                <td style={{ fontSize: 12 }}>{s.phone}</td>
                <td style={{ fontSize: 12 }}>{s.hours}</td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{s.status}</span></td>
                <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(s)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(s)}>Delete</button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
