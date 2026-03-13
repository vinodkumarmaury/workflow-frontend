import React, { useState, useEffect, useCallback, useMemo } from "react";
import { fetchDataPoints, createDataPoint, lookupOrder, listOrdersByPhone, lookupCustomer, fetchGoogleSheets } from "../api";

/* ─── Icons ──────────────────────────────────────────────── */
const PlayIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
);
const PlusIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);
const ChevronDown = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
);
const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
);
const CopyIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
);

/* ─── API type definitions ───────────────────────────────── */
const API_TYPES = [
  { id: "orderDetails", label: "Order Details", icon: "📦", color: "#4f46e5" },
  { id: "orderList", label: "Order List", icon: "📋", color: "#0891b2" },
  { id: "customerDetails", label: "Customer Details", icon: "👤", color: "#7c3aed" },
  { id: "customApi", label: "Custom API", icon: "🔌", color: "#d97706" },
  { id: "googleSheet", label: "Google Sheet", icon: "📊", color: "#16a34a" },
  { id: "standalone", label: "Standalone", icon: "⚡", color: "#dc2626" },
];

const API_REQUIRED_FIELDS = {
  orderDetails: [
    { key: "orderId", label: "Order ID", placeholder: "e.g. ORD1001" },
  ],
  orderList: [
    { key: "phone", label: "Phone Number", placeholder: "e.g. 9876543210" },
    { key: "email", label: "Email", placeholder: "e.g. user@example.com" },
    { key: "customerId", label: "Customer ID", placeholder: "e.g. CUST001" },
  ],
  customerDetails: [
    { key: "phone", label: "Phone Number", placeholder: "e.g. 9876543210" },
    { key: "email", label: "Email", placeholder: "e.g. user@example.com" },
    { key: "customerId", label: "Customer ID", placeholder: "e.g. CUST001" },
  ],
  customApi: [
    { key: "url", label: "API URL", placeholder: "https://api.example.com/endpoint" },
    { key: "method", label: "Method", placeholder: "POST", type: "select", options: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
    { key: "headers", label: "Headers (JSON)", placeholder: '{"Content-Type":"application/json"}', type: "textarea" },
    { key: "body", label: "Body (JSON)", placeholder: '{"key":"value"}', type: "textarea" },
  ],
  googleSheet: [
    { key: "sheetId", label: "Sheet ID", placeholder: "e.g. 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms" },
    { key: "range", label: "Range", placeholder: "e.g. Sheet1!A1:D10" },
    { key: "apiKey", label: "API Key (optional)", placeholder: "Your Google API key" },
  ],
  standalone: [],
};

/* ─── Multi-select dropdown ──────────────────────────────── */
function MultiSelectDropdown({ options, selected, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = options.filter((o) =>
    o.toLowerCase().includes(search.toLowerCase()) && !selected.includes(o)
  );

  return (
    <div className="apg-multiselect">
      <div className="apg-multiselect-display" onClick={() => setOpen(!open)}>
        {selected.length === 0 ? (
          <span className="apg-multiselect-placeholder">{placeholder}</span>
        ) : (
          <div className="apg-multiselect-chips">
            {selected.map((s) => (
              <span key={s} className="apg-chip">
                {s}
                <button className="apg-chip-x" onClick={(e) => { e.stopPropagation(); onChange(selected.filter((v) => v !== s)); }}>×</button>
              </span>
            ))}
          </div>
        )}
        <ChevronDown />
      </div>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setOpen(false)} />
          <div className="apg-multiselect-dropdown">
            <input className="apg-input" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inputs…" autoFocus style={{ marginBottom: 6 }} />
            <div className="apg-multiselect-list">
              {filtered.length === 0 && <div style={{ padding: 8, color: "#9ca3af", fontSize: 12 }}>No more options</div>}
              {filtered.map((opt) => (
                <button key={opt} className="apg-multiselect-item"
                  onClick={() => { onChange([...selected, opt]); setSearch(""); }}>
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* =================================================================
   API PLAYGROUND PAGE — main component
   ================================================================= */
export default function ApiPlaygroundPage() {
  const [apiType, setApiType] = useState("orderDetails");
  const [fields, setFields] = useState({});
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [resultError, setResultError] = useState(null);
  const [copied, setCopied] = useState(false);

  /* Data point creation */
  const [showDpForm, setShowDpForm] = useState(false);
  const [dpForm, setDpForm] = useState({ key: "", description: "", prompt: "", possibleValues: "" });
  const [dpInputs, setDpInputs] = useState([]);
  const [customInputKey, setCustomInputKey] = useState("");
  const [dpSaving, setDpSaving] = useState(false);
  const [dpSaved, setDpSaved] = useState(false);

  /* Existing data points */
  const [dataPoints, setDataPoints] = useState([]);
  const [editingDpId, setEditingDpId] = useState(null);
  const [editDropdownOpen, setEditDropdownOpen] = useState(false);

  /* Dynamic input options derived from data points */
  const inputOptions = useMemo(() => {
    const dpNames = dataPoints.map((dp) => dp.name).filter(Boolean);
    return [...new Set(dpNames)];
  }, [dataPoints]);

  useEffect(() => {
    fetchDataPoints().then(setDataPoints).catch(() => {});
  }, []);

  /* reset fields when api type changes */
  useEffect(() => {
    setFields({});
    setResult(null);
    setResultError(null);
  }, [apiType]);

  const patchField = (key, value) => setFields((f) => ({ ...f, [key]: value }));

  /* Run API */
  const handleRun = async () => {
    setRunning(true);
    setResult(null);
    setResultError(null);
    try {
      let data;
      if (apiType === "orderDetails") {
        if (!fields.orderId) throw new Error("Order ID is required");
        data = await lookupOrder({ orderId: fields.orderId });
      } else if (apiType === "orderList") {
        if (!fields.phone) throw new Error("Phone number is required");
        data = await listOrdersByPhone(fields.phone);
      } else if (apiType === "customerDetails") {
        if (!fields.phone) throw new Error("Phone number is required");
        data = await lookupCustomer(fields.phone);
      } else if (apiType === "customApi") {
        if (!fields.url) throw new Error("API URL is required");
        const method = (fields.method || "GET").toUpperCase();
        const headers = fields.headers ? JSON.parse(fields.headers) : { "Content-Type": "application/json" };
        const fetchOpts = { method, headers };
        if (method !== "GET" && method !== "HEAD" && fields.body) {
          fetchOpts.body = fields.body;
        }
        const resp = await fetch(fields.url, fetchOpts);
        const text = await resp.text();
        try { data = JSON.parse(text); } catch { data = { status: resp.status, body: text }; }
      } else if (apiType === "googleSheet") {
        const sheets = await fetchGoogleSheets();
        data = { sheets: (sheets || []).map((s) => ({ id: s._id, name: s.name, columns: s.columns, rows: s.rows, lastSync: s.lastSync })) };
      } else {
        /* standalone – live date/time */
        const now = new Date();
        data = {
          currentDateIST: now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }),
          currentTimeIST: now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false }),
          currentTimeISO: now.toISOString(),
          timezone: "Asia/Kolkata",
        };
      }
      setResult(data);
    } catch (err) {
      setResultError(err?.response?.data?.error || err.message || "API call failed");
    }
    setRunning(false);
  };

  /* Copy JSON */
  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(JSON.stringify(result, null, 2)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  /* Save data point */
  const handleSaveDataPoint = async () => {
    if (!dpForm.key.trim()) return;
    setDpSaving(true);
    try {
      const dp = {
        name: dpForm.key,
        type: "useData",
        description: dpForm.description,
        prompt: dpForm.prompt,
        possibleValues: dpForm.possibleValues ? dpForm.possibleValues.split(",").map((v) => v.trim()).filter(Boolean) : [],
        inputs: dpInputs.map((key) => ({ key, dataPointId: null, sampleValue: "" })),
        apiInputs: [],
        source: apiType === "standalone" ? "Standalone" : API_TYPES.find((t) => t.id === apiType)?.label || "Custom",
        isStandalone: apiType === "standalone",
      };
      await createDataPoint(dp);
      setDpSaved(true);
      setTimeout(() => { setDpSaved(false); setShowDpForm(false); }, 1200);
      setDpForm({ key: "", description: "", prompt: "", possibleValues: "" });
      setDpInputs([]);
      const updated = await fetchDataPoints();
      setDataPoints(updated);
    } catch (err) {
      alert("Failed to save data point: " + (err.message || "Unknown error"));
    }
    setDpSaving(false);
  };

  /* Add custom input key */
  const addCustomInput = () => {
    const k = customInputKey.trim();
    if (k && !dpInputs.includes(k)) {
      setDpInputs([...dpInputs, k]);
      setCustomInputKey("");
    }
  };

  /* Load existing data point for editing */
  const loadExistingDp = (dp) => {
    setEditingDpId(dp._id);
    setDpForm({
      key: dp.name || "",
      description: dp.description || "",
      prompt: dp.prompt || "",
      possibleValues: (dp.possibleValues || []).join(", "),
    });
    setDpInputs((dp.inputs || []).map((inp) => inp.key));
    setShowDpForm(true);
    setEditDropdownOpen(false);
  };

  const requiredFields = API_REQUIRED_FIELDS[apiType] || [];
  const currentType = API_TYPES.find((t) => t.id === apiType);

  return (
    <div className="page-container apg-page">
      {/* Header */}
      <div className="page-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 className="page-title">API Playground</h1>
          <p className="page-subtitle">Test API endpoints, preview responses, and create data points from results</p>
        </div>
        <button className="btn-primary" onClick={handleRun} disabled={running} style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 100 }}>
          <PlayIcon /> {running ? "Running…" : "Run"}
        </button>
      </div>

      {/* API Type Tabs */}
      <div className="apg-type-tabs">
        {API_TYPES.map((t) => (
          <button
            key={t.id}
            className={"apg-type-tab" + (apiType === t.id ? " active" : "")}
            onClick={() => setApiType(t.id)}
            style={apiType === t.id ? { borderBottomColor: t.color, color: t.color } : undefined}
          >
            <span className="apg-type-tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Main split layout: left = form, right = result */}
      <div className="apg-split">
        {/* LEFT: Configuration */}
        <div className="apg-left">
          {/* Edit existing dropdown */}
          <div className="apg-edit-existing">
            <div style={{ position: "relative" }}>
              <button className="apg-edit-existing-btn" onClick={() => setEditDropdownOpen(!editDropdownOpen)}>
                Edit existing… <ChevronDown />
              </button>
              {editDropdownOpen && (
                <>
                  <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setEditDropdownOpen(false)} />
                  <div className="apg-edit-dropdown">
                    {dataPoints.length === 0 && <div style={{ padding: 12, color: "#9ca3af", fontSize: 13 }}>No existing data points</div>}
                    {dataPoints.map((dp) => (
                      <button key={dp._id} className="apg-edit-dropdown-item" onClick={() => loadExistingDp(dp)}>
                        <span className="apg-edit-dp-name">{dp.name}</span>
                        <span className="apg-edit-dp-type">{dp.type}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* API Required Fields */}
          {requiredFields.length > 0 && (
            <div className="apg-section">
              <div className="apg-section-title">
                <span style={{ background: currentType?.color + "14", color: currentType?.color, borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 600, marginRight: 8 }}>
                  {currentType?.icon}
                </span>
                API Required Fields
              </div>
              <div className="apg-fields">
                {requiredFields.map((f) => (
                  <div key={f.key} className="apg-field">
                    <label className="apg-label">{f.label}</label>
                    {f.type === "select" ? (
                      <select className="apg-input" value={fields[f.key] || f.options?.[0] || ""} onChange={(e) => patchField(f.key, e.target.value)}>
                        {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : f.type === "textarea" ? (
                      <textarea className="apg-input apg-textarea" value={fields[f.key] || ""} onChange={(e) => patchField(f.key, e.target.value)} placeholder={f.placeholder} rows={3} />
                    ) : (
                      <input className="apg-input" value={fields[f.key] || ""} onChange={(e) => patchField(f.key, e.target.value)} placeholder={f.placeholder} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {apiType === "standalone" && (
            <div className="apg-section">
              <div className="apg-section-title"><span style={{ background: "#dc262614", color: "#dc2626", borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 600, marginRight: 8 }}>⚡</span>Standalone</div>
              <p style={{ fontSize: 13, color: "#6b7280", margin: "8px 0" }}>No API inputs needed. The data point will compute its value from a prompt (e.g. current date/time).</p>
            </div>
          )}

          {/* Create Data Point */}
          <div className="apg-section">
            <div className="apg-section-title-row">
              <span className="apg-section-title">Create Data Point</span>
              {!showDpForm && (
                <button className="apg-add-dp-btn" onClick={() => { setShowDpForm(true); setEditingDpId(null); setDpForm({ key: "", description: "", prompt: "", possibleValues: "" }); setDpInputs([]); }}>
                  <PlusIcon /> New Data Point
                </button>
              )}
            </div>

            {showDpForm && (
              <div className="apg-dp-form">
                {editingDpId && <div className="apg-dp-edit-badge">Editing: {dpForm.key}</div>}

                {/* Basic Info */}
                <div className="apg-dp-group">
                  <div className="apg-dp-group-title">Basic Info</div>
                  <div className="apg-field">
                    <label className="apg-label">Key</label>
                    <input className="apg-input" value={dpForm.key} onChange={(e) => setDpForm((f) => ({ ...f, key: e.target.value }))} placeholder="e.g. order_status" />
                  </div>
                  <div className="apg-field">
                    <label className="apg-label">Short Description (Optional)</label>
                    <input className="apg-input" value={dpForm.description} onChange={(e) => setDpForm((f) => ({ ...f, description: e.target.value }))} placeholder="What this data point provides" />
                  </div>
                  <div className="apg-field">
                    <label className="apg-label">Prompt</label>
                    <textarea className="apg-input apg-textarea" value={dpForm.prompt} onChange={(e) => setDpForm((f) => ({ ...f, prompt: e.target.value }))} rows={3}
                      placeholder="Instructions for extracting/computing this data point's value" />
                  </div>
                  <div className="apg-field">
                    <label className="apg-label">Possible Values</label>
                    <input className="apg-input" value={dpForm.possibleValues} onChange={(e) => setDpForm((f) => ({ ...f, possibleValues: e.target.value }))} placeholder="e.g. true, false, pending (comma separated)" />
                  </div>
                </div>

                {/* Inputs */}
                <div className="apg-dp-group">
                  <div className="apg-dp-group-title">Inputs</div>
                  <div className="apg-field">
                    <label className="apg-label">Select inputs this data point depends on</label>
                    <MultiSelectDropdown
                      options={inputOptions}
                      selected={dpInputs}
                      onChange={setDpInputs}
                      placeholder="Select inputs"
                    />
                  </div>
                  <div className="apg-field">
                    <label className="apg-label" style={{ fontSize: 12, color: "#6b7280" }}>Add custom input key</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input className="apg-input" value={customInputKey} onChange={(e) => setCustomInputKey(e.target.value)}
                        placeholder="custom_key" onKeyDown={(e) => e.key === "Enter" && addCustomInput()} style={{ flex: 1 }} />
                      <button className="btn-secondary" onClick={addCustomInput} style={{ flexShrink: 0, fontSize: 12 }}>Add</button>
                    </div>
                  </div>
                </div>

                {/* Save / Cancel */}
                <div className="apg-dp-actions">
                  <button className="btn-secondary" onClick={() => { setShowDpForm(false); setEditingDpId(null); }}>Cancel</button>
                  <button className="btn-primary" onClick={handleSaveDataPoint} disabled={dpSaving || !dpForm.key.trim()}>
                    {dpSaving ? "Saving…" : dpSaved ? "✓ Saved" : editingDpId ? "Update Data Point" : "Create Data Point"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: JSON Result */}
        <div className="apg-right">
          <div className="apg-result-header">
            <span className="apg-result-title">Response</span>
            {result && (
              <button className="apg-copy-btn" onClick={handleCopy} title="Copy JSON">
                <CopyIcon /> {copied ? "Copied!" : "Copy"}
              </button>
            )}
          </div>
          <div className="apg-result-body">
            {running && (
              <div className="apg-result-loading">
                <div className="spinner" />
                <span>Running API…</span>
              </div>
            )}
            {resultError && !running && (
              <div className="apg-result-error">
                <span style={{ fontWeight: 600 }}>Error</span>
                <pre>{resultError}</pre>
              </div>
            )}
            {result && !running && (
              <pre className="apg-json">{JSON.stringify(result, null, 2)}</pre>
            )}
            {!result && !running && !resultError && (
              <div className="apg-result-empty">
                <div style={{ fontSize: 36, marginBottom: 8 }}>🚀</div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>No results yet</div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>Fill in the required fields and click <strong>Run</strong> to see the API response here</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
