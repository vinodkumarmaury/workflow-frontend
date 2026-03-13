import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchGoogleSheets, createGoogleSheet, updateGoogleSheet, deleteGoogleSheet } from "../api";

const SYNC_TRIGGERS = [
  { value: "on_ticket_resolve", label: "On Ticket Resolve" },
  { value: "on_refund_processed", label: "On Refund Processed" },
  { value: "on_csat_submit", label: "On CSAT Submit" },
  { value: "on_task_run", label: "On Every Task Run" },
  { value: "manual", label: "Manual Only" },
];

const EMPTY_FORM = { name: "", sheetId: "", sheetName: "Sheet1", syncTrigger: "on_ticket_resolve", columns: "" };

function timeSince(ts) {
  const diff = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function GoogleSheetsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [syncingId, setSyncingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: sheets, loading, refetch } = useFetch(fetchGoogleSheets, [], []);

  const openAdd = () => { setForm(EMPTY_FORM); setEditTarget(null); setModalOpen(true); };
  const openEdit = (s) => {
    setForm({ name: s.name, sheetId: s.sheetId, sheetName: s.sheetName, syncTrigger: s.syncTrigger, columns: (s.columns || []).join(", ") });
    setEditTarget(s._id); setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditTarget(null); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.sheetId.trim()) return;
    const cols = form.columns.split(",").map((c) => c.trim()).filter(Boolean);
    const payload = { ...form, columns: cols };
    if (editTarget) {
      await updateGoogleSheet(editTarget, payload);
    } else {
      await createGoogleSheet(payload);
    }
    closeModal();
    refetch();
  };

  const handleSync = (id) => {
    setSyncingId(id);
    setTimeout(() => { setSyncingId(null); refetch(); }, 1800);
  };

  const handleDisconnect = async (id) => {
    await deleteGoogleSheet(id);
    setDeleteTarget(null);
    refetch();
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 className="page-title">Google Sheets</h1>
          <p className="page-subtitle">Connect Google Sheets to automatically log ticket data, refunds, and task outcomes</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Connect Sheet
        </button>
      </div>

      {/* Info banner */}
      <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: "12px 16px", marginBottom: 20, display: "flex", gap: 10, alignItems: "flex-start" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <div style={{ fontSize: 13, color: "#1e40af" }}>
          Make sure to share each Google Sheet with <strong>service@flowcall.iam.gserviceaccount.com</strong> with Editor access before connecting.
        </div>
      </div>

      {/* Sheet cards */}
      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {(sheets || []).map((sheet) => (
          <div key={sheet._id} className="card" style={{ padding: "18px 20px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
              <div style={{ display: "flex", gap: 14, flex: 1, minWidth: 0 }}>
                {/* Google Sheets icon */}
                <div style={{ width: 40, height: 40, borderRadius: 8, background: "#e8f5e9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <rect x="3" y="3" width="18" height="18" rx="2" fill="#34a853" opacity="0.15"/>
                    <rect x="3" y="3" width="18" height="18" rx="2" stroke="#34a853" strokeWidth="1.5"/>
                    <path d="M3 9h18M3 15h18M9 3v18" stroke="#34a853" strokeWidth="1.5"/>
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{sheet.name}</span>
                    <span style={{
                      fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 8px",
                      background: sheet.status === "connected" ? "#dcfce7" : "#fee2e2",
                      color: sheet.status === "connected" ? "#16a34a" : "#dc2626",
                    }}>{sheet.status}</span>
                  </div>
                  <div style={{ fontFamily: "monospace", fontSize: 11, color: "#6b7280", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    Sheet ID: {sheet.sheetId}
                  </div>
                  {sheet.error && (
                    <div style={{ fontSize: 12, color: "#dc2626", background: "#fee2e2", borderRadius: 6, padding: "4px 8px", marginBottom: 6 }}>{sheet.error}</div>
                  )}
                  <div style={{ display: "flex", gap: 16, fontSize: 12, color: "#9ca3af", flexWrap: "wrap" }}>
                    <span>Tab: <span style={{ color: "#374151" }}>{sheet.sheetName}</span></span>
                    <span>Trigger: <span style={{ color: "#374151" }}>{SYNC_TRIGGERS.find(t => t.value === sheet.syncTrigger)?.label}</span></span>
                    <span>{(sheet.rows || 0).toLocaleString()} rows synced</span>
                    <span>Last synced: {timeSince(sheet.lastSynced)}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    {(sheet.columns || []).map((col) => (
                      <span key={col} style={{ fontSize: 11, background: "#f3f4f6", color: "#374151", borderRadius: 4, padding: "2px 6px" }}>{col}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexShrink: 0, alignItems: "center" }}>
                <button
                  className="btn-outlined-sm"
                  onClick={() => handleSync(sheet._id)}
                  disabled={syncingId === sheet._id}
                  style={{ fontSize: 12 }}
                >
                  {syncingId === sheet._id ? "Syncing…" : "Sync Now"}
                </button>
                <button className="btn-outlined-sm" style={{ fontSize: 12 }} onClick={() => openEdit(sheet)}>Edit</button>
                <button className="btn-link-danger" style={{ fontSize: 12 }} onClick={() => setDeleteTarget(sheet._id)}>Disconnect</button>
              </div>
            </div>
          </div>
        ))}
        {sheets.length === 0 && (
          <div className="card" style={{ padding: 48, textAlign: "center", color: "#9ca3af", fontSize: 14 }}>
            No sheets connected yet. Click "Connect Sheet" to link a Google Sheet.
          </div>
        )}
      </div>
      )}

      {/* Connect/Edit Modal */}
      {modalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)" }} onClick={closeModal} />
          <div style={{ position: "relative", background: "#fff", borderRadius: 12, width: 520, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 40px rgba(0,0,0,0.15)" }}>
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #f3f4f6", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editTarget ? "Edit Connection" : "Connect Google Sheet"}</h3>
              <button onClick={closeModal} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Connection Name *</label>
                <input className="form-input" placeholder="e.g. Order Tracking Sheet" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Google Sheet URL or ID *</label>
                <input className="form-input" placeholder="Paste the full URL or just the Sheet ID" value={form.sheetId} onChange={(e) => setForm((f) => ({ ...f, sheetId: e.target.value }))} />
                <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>You can find the ID in the URL: docs.google.com/spreadsheets/d/<strong>SHEET_ID</strong>/edit</div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Sheet Tab Name</label>
                <input className="form-input" placeholder="Sheet1" value={form.sheetName} onChange={(e) => setForm((f) => ({ ...f, sheetName: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Sync Trigger</label>
                <select className="filter-select" style={{ width: "100%" }} value={form.syncTrigger} onChange={(e) => setForm((f) => ({ ...f, syncTrigger: e.target.value }))}>
                  {SYNC_TRIGGERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>Column Headers (comma-separated)</label>
                <input className="form-input" placeholder="Ticket ID, Customer, Status, Agent, Timestamp" value={form.columns} onChange={(e) => setForm((f) => ({ ...f, columns: e.target.value }))} />
              </div>
            </div>
            <div style={{ padding: "16px 24px", borderTop: "1px solid #f3f4f6", display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn-outlined-sm" onClick={closeModal}>Cancel</button>
              <button className="btn-primary" onClick={handleSave}>{editTarget ? "Save Changes" : "Connect"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Disconnect confirm */}
      {deleteTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)" }} onClick={() => setDeleteTarget(null)} />
          <div style={{ position: "relative", background: "#fff", borderRadius: 12, padding: 28, width: 380, boxShadow: "0 20px 40px rgba(0,0,0,0.15)" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>Disconnect Sheet?</h3>
            <p style={{ margin: "0 0 20px", color: "#6b7280", fontSize: 14 }}>Flowcall will stop syncing data to this sheet. Your existing sheet data won't be affected.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn-outlined-sm" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn-primary" style={{ background: "#dc2626", border: "none" }} onClick={() => handleDisconnect(deleteTarget)}>Disconnect</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
