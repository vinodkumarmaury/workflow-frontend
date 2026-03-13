import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchApiConfigs, createApiConfig, updateApiConfig, deleteApiConfig } from "../api";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const AUTH_TYPES = ["None", "Bearer Token", "API Key", "Basic Auth", "Webhook Secret"];
const EMPTY_FORM = { name: "", baseUrl: "", method: "POST", auth: "Bearer Token", headers: '{"Content-Type":"application/json"}', body: "", description: "" };

function TestResultBadge({ r }) {
  if (!r) return null;
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 8px",
      background: r === "Success" ? "#dcfce7" : "#fee2e2",
      color: r === "Success" ? "#16a34a" : "#dc2626",
    }}>{r}</span>
  );
}

export default function ApiLibraryPage() {
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [testingId, setTestingId] = useState(null);
  const [testResult, setTestResult] = useState({});

  const { data: apis, loading, refetch } = useFetch(() => fetchApiConfigs({ method: methodFilter !== "all" ? methodFilter : undefined, search: search || undefined }), [methodFilter, search], []);
  const filtered = apis || [];

  const openAdd = () => { setForm(EMPTY_FORM); setEditTarget(null); setDrawerOpen(true); };
  const openEdit = (api) => { setForm({ name: api.name, baseUrl: api.baseUrl, method: api.method, auth: api.auth, headers: api.headers, body: api.body, description: api.description }); setEditTarget(api._id); setDrawerOpen(true); };
  const closeDrawer = () => { setDrawerOpen(false); setEditTarget(null); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.baseUrl.trim()) return;
    if (editTarget) {
      await updateApiConfig(editTarget, form);
    } else {
      await createApiConfig(form);
    }
    closeDrawer();
    refetch();
  };

  const handleDelete = async (id) => {
    await deleteApiConfig(id);
    setDeleteTarget(null);
    refetch();
  };

  const handleTest = (api) => {
    setTestingId(api._id);
    setTimeout(() => {
      const ok = Math.random() > 0.25;
      setTestingId(null);
      setTestResult((prev) => ({ ...prev, [api._id]: ok ? "Success" : "Failed" }));
    }, 1200);
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 className="page-title">API Library</h1>
          <p className="page-subtitle">Store and manage reusable API endpoint configurations for your AI workflows</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add API
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {["all", ...METHODS].map((m) => (
            <button key={m} onClick={() => setMethodFilter(m)} className={methodFilter === m ? "btn-primary" : "btn-outlined-sm"} style={{ textTransform: "uppercase", fontSize: 11 }}>
              {m === "all" ? "All" : m}
            </button>
          ))}
        </div>
        <input className="search-input" placeholder="Search by name or URL..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginLeft: "auto", width: 240 }} />
      </div>

      {/* API Cards */}
      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {filtered.map((api) => (
          <div key={api._id} className="card" style={{ padding: "16px 20px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, borderRadius: 4, padding: "2px 7px", background: api.method === "GET" ? "#dbeafe" : api.method === "DELETE" ? "#fee2e2" : "#ede9fe", color: api.method === "GET" ? "#1d4ed8" : api.method === "DELETE" ? "#dc2626" : "#7c3aed" }}>
                    {api.method}
                  </span>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{api.name}</span>
                  {testResult[api._id] && <TestResultBadge r={testResult[api._id]} />}
                </div>
                <div style={{ fontFamily: "monospace", fontSize: 12, color: "#4f46e5", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{api.baseUrl}</div>
                {api.description && <div style={{ fontSize: 12, color: "#6b7280" }}>{api.description}</div>}
                <div style={{ display: "flex", gap: 16, marginTop: 8, fontSize: 12, color: "#9ca3af" }}>
                  <span>Auth: <span style={{ color: "#374151" }}>{api.auth}</span></span>
                  <span>Added: {new Date(api.createdAt).toLocaleDateString()}</span>
                  {api.lastTested && <span>Last test: <TestResultBadge r={api.lastTested} /></span>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0, alignItems: "center" }}>
                <button
                  className="btn-outlined-sm"
                  onClick={() => handleTest(api)}
                  disabled={testingId === api._id}
                  style={{ fontSize: 12, minWidth: 64 }}
                >
                  {testingId === api._id ? "Testing…" : "Test API"}
                </button>
                <button className="btn-outlined-sm" style={{ fontSize: 12 }} onClick={() => openEdit(api)}>Edit</button>
                <button className="btn-link-danger" style={{ fontSize: 12 }} onClick={() => setDeleteTarget(api._id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="card" style={{ padding: 48, textAlign: "center", color: "#9ca3af", fontSize: 14 }}>
            No APIs found. Click "Add API" to create your first endpoint.
          </div>
        )}
      </div>
      )}

      {/* Add/Edit Drawer */}
      {drawerOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex" }}>
          <div style={{ flex: 1, background: "rgba(0,0,0,0.35)" }} onClick={closeDrawer} />
          <div style={{ width: 520, background: "#fff", height: "100%", overflowY: "auto", boxShadow: "-4px 0 24px rgba(0,0,0,0.12)", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #f3f4f6", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editTarget ? "Edit API" : "Add New API"}</h3>
              <button onClick={closeDrawer} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280", padding: 4 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div style={{ padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
              {[
                { field: "name", label: "API Name *", placeholder: "e.g. Order Status API" },
                { field: "baseUrl", label: "Base URL *", placeholder: "https://api.example.com/endpoint" },
                { field: "description", label: "Description", placeholder: "What does this API do?" },
              ].map(({ field, label, placeholder }) => (
                <div key={field}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>{label}</label>
                  <input className="form-input" placeholder={placeholder} value={form[field]} onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))} />
                </div>
              ))}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Method</label>
                  <select className="filter-select" style={{ width: "100%" }} value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}>
                    {METHODS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Auth Type</label>
                  <select className="filter-select" style={{ width: "100%" }} value={form.auth} onChange={(e) => setForm((f) => ({ ...f, auth: e.target.value }))}>
                    {AUTH_TYPES.map((a) => <option key={a}>{a}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Headers (JSON)</label>
                <textarea className="form-input" rows={3} style={{ fontFamily: "monospace", fontSize: 12 }} value={form.headers} onChange={(e) => setForm((f) => ({ ...f, headers: e.target.value }))} />
              </div>
              {form.method !== "GET" && (
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Request Body Template (JSON)</label>
                  <textarea className="form-input" rows={4} style={{ fontFamily: "monospace", fontSize: 12 }} placeholder='{"key":"{{variable}}"}' value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} />
                  <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>Use {"{{variableName}}"} syntax for dynamic values from task context</div>
                </div>
              )}
            </div>
            <div style={{ padding: "16px 24px", borderTop: "1px solid #f3f4f6", display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn-outlined-sm" onClick={closeDrawer}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editTarget ? "Save Changes" : "Create API"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)" }} onClick={() => setDeleteTarget(null)} />
          <div style={{ position: "relative", background: "#fff", borderRadius: 12, padding: 28, width: 380, boxShadow: "0 20px 40px rgba(0,0,0,0.15)" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>Delete API?</h3>
            <p style={{ margin: "0 0 20px", color: "#6b7280", fontSize: 14 }}>This action cannot be undone. Any tasks using this API will need to be updated.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn-outlined-sm" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn-primary" style={{ background: "#dc2626", border: "none" }} onClick={() => handleDelete(deleteTarget)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
