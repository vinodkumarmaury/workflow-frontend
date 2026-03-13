import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchProducts, createProduct, updateProduct, deleteProduct } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Active: { bg: "#f0fdf4", color: "#16a34a" }, "Out of Stock": { bg: "#fef2f2", color: "#dc2626" },
  "Low Stock": { bg: "#fef3c7", color: "#d97706" }, Discontinued: { bg: "#f3f4f6", color: "#6b7280" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const { data, loading, error, refetch } = useFetch(
    () => fetchProducts({ category: category !== "All" ? category : undefined, search: search || undefined }),
    [category, search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const cats = ["All", ...new Set(filtered.map((p) => p.category).filter(Boolean))];

  const emptyForm = { name: "", sku: "", price: "", stock: "", category: "", status: "Active" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (p) => { setEditItem(p); setForm({ name: p.name, sku: p.sku, price: String(p.price || ""), stock: String(p.stock || ""), category: p.category || "", status: p.status }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name || !form.sku || !form.price) return alert("Name, SKU and Price are required");
    const payload = { ...form, price: Number(form.price), stock: Number(form.stock) || 0 };
    if (editItem) { await updateProduct(editItem._id || editItem.id, payload); }
    else { await createProduct(payload); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (p) => {
    if (!window.confirm("Delete this product?")) return;
    await deleteProduct(p._id || p.id);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Product" : "Add Product"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Product Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>SKU *</label>
                <input className="search-input" style={{ width: "100%" }} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Price *</label>
                <input className="search-input" type="number" style={{ width: "100%" }} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Stock</label>
                <input className="search-input" type="number" style={{ width: "100%" }} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Category</label>
                <input className="search-input" style={{ width: "100%" }} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 16 }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Active</option><option>Out of Stock</option><option>Low Stock</option><option>Discontinued</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Add Product"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage your product catalog</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Add Product</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
        <select className="filter-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <table className="data-table">
        <thead><tr><th>Product</th><th>SKU</th><th>Price</th><th>Stock</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {paginated.map((p) => {
            const ss = statusStyle(p.status);
            return (
              <tr key={p._id || p.id}>
                <td style={{ fontWeight: 600 }}>{p.name}</td>
                <td style={{ fontFamily: "monospace", fontSize: 12 }}>{p.sku}</td>
                <td>₹{p.price?.toLocaleString()}</td>
                <td>{p.stock}</td>
                <td><span className="tag-pill">{p.category}</span></td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{p.status}</span></td>
                <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openEdit(p)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(p)}>Delete</button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
