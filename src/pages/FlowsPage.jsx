import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchFlows, createFlow, updateFlow, deleteFlow } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusColor = (s) => s === "Active" ? "#16a34a" : s === "Paused" ? "#d97706" : "#6b7280";

const modalOverlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalBox = { background: "#fff", borderRadius: 12, padding: 28, width: 460, maxHeight: "90vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,0.15)" };

export default function FlowsPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refetch } = useFetch(
    () => fetchFlows({ search: search || undefined }),
    [search]
  );
  const filtered = data || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [data]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const emptyForm = { name: "", trigger: "", status: "Active" };
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [configItem, setConfigItem] = useState(null);
  const [configForm, setConfigForm] = useState({ trigger: "", status: "Active", description: "", steps: "" });
  const openCreate = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (f) => { setEditItem(f); setForm({ name: f.name, trigger: f.trigger, status: f.status }); setShowModal(true); };
  const handleSave = async () => {
    if (!form.name || !form.trigger) return alert("Name and Trigger are required");
    if (editItem) { await updateFlow(editItem._id || editItem.id, form); }
    else { await createFlow(form); }
    setShowModal(false);
    refetch();
  };
  const handleDelete = async (f) => {
    if (!window.confirm("Delete this flow?")) return;
    await deleteFlow(f._id || f.id);
    refetch();
  };
  const openConfigure = (f) => { setConfigItem(f); setConfigForm({ trigger: f.trigger || "", status: f.status || "Active", description: f.description || "", steps: (f.steps || []).join("\n") }); };
  const handleConfigSave = async () => {
    const payload = { trigger: configForm.trigger, status: configForm.status, description: configForm.description, steps: configForm.steps ? configForm.steps.split("\n").map(s => s.trim()).filter(Boolean) : [] };
    await updateFlow(configItem._id || configItem.id, payload);
    setConfigItem(null);
    refetch();
  };

  if (loading) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>;
  if (error) return <div className="page-container" style={{ paddingTop: 40, textAlign: "center", color: "#dc2626" }}>Error: {error}</div>;

  return (
    <div className="page-container">
      {showModal && (
        <div style={modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalBox} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>{editItem ? "Edit Flow" : "Create Flow"}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Flow Name *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Trigger *</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} placeholder="e.g. message.received" value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 16 }} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Active</option><option>Paused</option>
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editItem ? "Save Changes" : "Create Flow"}</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Flows</h1>
          <p className="page-subtitle">Automated conversation flows triggered by events</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ Create Flow</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search flows…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 260 }} />
      </div>
      <table className="data-table">
        <thead><tr><th>Flow Name</th><th>Trigger</th><th>Status</th><th>Total Runs</th><th>Last Run</th><th>Created</th><th></th></tr></thead>
        <tbody>
          {paginated.map((f) => (
            <tr key={f._id || f.id}>
              <td style={{ fontWeight: 600 }}>{f.name}</td>
              <td><code style={{ fontSize: 12, background: "#f3f4f6", padding: "2px 8px", borderRadius: 4 }}>{f.trigger}</code></td>
              <td><span style={{ color: statusColor(f.status), fontWeight: 500 }}>● {f.status}</span></td>
              <td>{f.runs.toLocaleString()}</td>
              <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{f.lastRun ? new Date(f.lastRun).toLocaleString() : "—"}</td>
              <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{f.createdAt ? new Date(f.createdAt).toLocaleDateString() : "—"}</td>
              <td><div style={{ display: "flex", gap: 6 }}><button className="btn-outlined-sm" onClick={() => openConfigure(f)}>Configure</button><button className="btn-outlined-sm" onClick={() => openEdit(f)}>Edit</button><button className="btn-outlined-sm" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDelete(f)}>Delete</button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
      {configItem && (
        <div style={modalOverlay} onClick={() => setConfigItem(null)}>
          <div style={{ ...modalBox, width: 520 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: "0 0 18px", fontSize: 18 }}>Configure: {configItem.name}</h2>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Trigger</label>
            <input className="search-input" style={{ width: "100%", marginBottom: 12 }} value={configForm.trigger} onChange={(e) => setConfigForm({ ...configForm, trigger: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Status</label>
            <select className="filter-select" style={{ width: "100%", marginBottom: 12 }} value={configForm.status} onChange={(e) => setConfigForm({ ...configForm, status: e.target.value })}>
              <option>Active</option><option>Paused</option>
            </select>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Description</label>
            <textarea className="search-input" style={{ width: "100%", minHeight: 60, marginBottom: 12, resize: "vertical" }} value={configForm.description} onChange={(e) => setConfigForm({ ...configForm, description: e.target.value })} />
            <label style={{ fontSize: 12, fontWeight: 600 }}>Steps (one per line)</label>
            <textarea className="search-input" style={{ width: "100%", minHeight: 100, marginBottom: 16, resize: "vertical", fontFamily: "monospace", fontSize: 12 }} placeholder={"Send welcome message\nWait 5 minutes\nCheck response\nRoute to agent"} value={configForm.steps} onChange={(e) => setConfigForm({ ...configForm, steps: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-outlined-sm" onClick={() => setConfigItem(null)}>Cancel</button>
              <button className="btn-primary" onClick={handleConfigSave}>Save Configuration</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
