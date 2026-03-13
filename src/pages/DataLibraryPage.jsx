import React, { useState, useEffect, useCallback } from "react";
import {
  fetchDataPoints,
  createDataPoint,
  updateDataPoint,
  deleteDataPoint,
} from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

/* ─── Icons ──────────────────────────────────────────────── */
const CloseIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>;
const SearchIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>;
const PlusIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const TrashIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const EditIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const SpinIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin-icon"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>;
const UploadIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const DownIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="m6 9 6 6 6-6"/></svg>;

/* ─── Type config matching original Angular app ──────────── */
const TYPE_OPTIONS = [
  { value: "objective", label: "Objective", color: "#1890ff" },
  { value: "parentCondition", label: "Parent Condition", color: "#52c41a" },
  { value: "useData", label: "Use Data", color: "#13c2c2" },
  { value: "executeAction", label: "Execute Action", color: "#722ed1" },
  { value: "transition", label: "Transition", color: "#fa8c16" },
];
const TYPE_COLOR_MAP = Object.fromEntries(TYPE_OPTIONS.map((t) => [t.value, t.color]));
const TYPE_LABEL_MAP = Object.fromEntries(TYPE_OPTIONS.map((t) => [t.value, t.label]));

const OPERATOR_OPTIONS = [
  { value: "equals", label: "Equals" },
  { value: "notEquals", label: "Not Equals" },
  { value: "contains", label: "Contains" },
  { value: "notContains", label: "Not Contains" },
  { value: "in", label: "In" },
  { value: "exists", label: "Exists" },
  { value: "hasValidValue", label: "Has Valid Value" },
];

const fmtDateShort = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });
};

/* ─── Type Tag component ─────────────────────────────────── */
function TypeTag({ type }) {
  const color = TYPE_COLOR_MAP[type] || "#999";
  const label = TYPE_LABEL_MAP[type] || type;
  return (
    <span style={{
      display: "inline-block", fontSize: 12, fontWeight: 500, lineHeight: "20px",
      padding: "0 8px", borderRadius: 4, whiteSpace: "nowrap",
      color: color, background: color + "18", border: `1px solid ${color}40`,
    }}>
      {label}
    </span>
  );
}

/* ─── Type Filter Dropdown ───────────────────────────────── */
function TypeFilterDropdown({ selected, onChange }) {
  const [open, setOpen] = useState(false);
  const toggle = (val) => {
    if (selected.includes(val)) onChange(selected.filter((v) => v !== val));
    else onChange([...selected, val]);
  };
  return (
    <div style={{ position: "relative" }}>
      <button
        className="btn-secondary"
        onClick={() => setOpen(!open)}
        style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 120 }}
      >
        Type {selected.length > 0 && <span style={{ background: "#1677ff", color: "#fff", borderRadius: 10, fontSize: 11, padding: "0 6px", lineHeight: "18px" }}>{selected.length}</span>}
        <DownIcon />
      </button>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 999 }} onClick={() => setOpen(false)} />
          <div style={{
            position: "absolute", top: "100%", left: 0, marginTop: 4, zIndex: 1000,
            background: "#fff", borderRadius: 8, boxShadow: "0 6px 16px rgba(0,0,0,0.12)",
            border: "1px solid #f0f0f0", padding: "4px 0", minWidth: 180,
          }}>
            {TYPE_OPTIONS.map((opt) => (
              <label key={opt.value} style={{
                display: "flex", alignItems: "center", gap: 8, padding: "6px 12px",
                cursor: "pointer", fontSize: 13,
              }}
                onMouseEnter={(e) => e.currentTarget.style.background = "#f5f5f5"}
                onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(opt.value)}
                  onChange={() => toggle(opt.value)}
                  style={{ accentColor: opt.color }}
                />
                <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: opt.color }} />
                {opt.label}
              </label>
            ))}
            {selected.length > 0 && (
              <div style={{ borderTop: "1px solid #f0f0f0", padding: "4px 12px" }}>
                <button style={{ fontSize: 12, color: "#1677ff", background: "none", border: "none", cursor: "pointer", padding: "4px 0" }} onClick={() => { onChange([]); setOpen(false); }}>
                  Clear all
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ─── Edit Objective Modal ───────────────────────────────── */
function EditObjectiveModal({ item, onClose, onSave }) {
  const [name, setName] = useState(item?.name || "");
  const [description, setDescription] = useState(item?.description || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await onSave({ ...item, name: name.trim(), description });
    setSaving(false);
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div style={{
        position: "fixed", inset: 0, zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <div style={{
          background: "#fff", borderRadius: 12, width: 480, maxWidth: "90vw",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)", animation: "fadeIn 0.15s ease",
        }}>
          <div style={{ padding: "16px 24px", borderBottom: "1px solid #f0f0f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Edit Objective</span>
            <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
          </div>
          <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="te-label-sm">Name <span style={{ color: "red" }}>*</span></label>
              <input className="te-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Objective name" />
            </div>
            <div>
              <label className="te-label-sm">Parameter</label>
              <input className="te-input" value={item?.parameter || item?.name || ""} disabled style={{ background: "#f5f5f5", color: "#999" }} />
              <div style={{ fontSize: 11, color: "#999", marginTop: 4 }}>Cannot change after creation</div>
            </div>
            <div>
              <label className="te-label-sm">Description</label>
              <textarea className="te-input te-textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Describe what this objective extracts…" />
            </div>
          </div>
          <div style={{ padding: "12px 24px", borderTop: "1px solid #f0f0f0", display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Edit Parent Condition Modal ────────────────────────── */
function EditConditionModal({ item, onClose, onSave }) {
  const [name, setName] = useState(item?.name || "");
  const [label, setLabel] = useState(item?.label || "");
  const [parentParam, setParentParam] = useState(item?.parentObjectiveParam || "");
  const [operator, setOperator] = useState(item?.operator || "equals");
  const [value, setValue] = useState(item?.value || "");
  const [saving, setSaving] = useState(false);

  const needsValue = !["exists", "hasValidValue"].includes(operator);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await onSave({ ...item, name: name.trim(), label, parentObjectiveParam: parentParam, operator, value: needsValue ? value : undefined });
    setSaving(false);
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div style={{
        position: "fixed", inset: 0, zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <div style={{
          background: "#fff", borderRadius: 12, width: 520, maxWidth: "90vw",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)", animation: "fadeIn 0.15s ease",
        }}>
          <div style={{ padding: "16px 24px", borderBottom: "1px solid #f0f0f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Edit Parent Condition</span>
            <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
          </div>
          <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="te-label-sm">Name <span style={{ color: "red" }}>*</span></label>
              <input className="te-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Condition name" />
            </div>
            <div>
              <label className="te-label-sm">Label</label>
              <input className="te-input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Display label" />
            </div>
            <div>
              <label className="te-label-sm">Parent Objective Param</label>
              <input className="te-input" value={parentParam} onChange={(e) => setParentParam(e.target.value)} placeholder="e.g. order_status" />
            </div>
            <div>
              <label className="te-label-sm">Operator</label>
              <select className="te-input" value={operator} onChange={(e) => setOperator(e.target.value)}>
                {OPERATOR_OPTIONS.map((op) => <option key={op.value} value={op.value}>{op.label}</option>)}
              </select>
            </div>
            {needsValue && (
              <div>
                <label className="te-label-sm">Value</label>
                <input className="te-input" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Comparison value" />
              </div>
            )}
          </div>
          <div style={{ padding: "12px 24px", borderTop: "1px solid #f0f0f0", display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Generic Edit Modal (useData, executeAction, transition) */
function EditGenericModal({ item, typeName, onClose, onSave }) {
  const [name, setName] = useState(item?.name || "");
  const [description, setDescription] = useState(item?.description || "");
  const [prompt, setPrompt] = useState(item?.prompt || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await onSave({ ...item, name: name.trim(), description, prompt });
    setSaving(false);
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div style={{
        position: "fixed", inset: 0, zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <div style={{
          background: "#fff", borderRadius: 12, width: 520, maxWidth: "90vw",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)", animation: "fadeIn 0.15s ease",
        }}>
          <div style={{ padding: "16px 24px", borderBottom: "1px solid #f0f0f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Edit {typeName}</span>
            <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
          </div>
          <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label className="te-label-sm">Name <span style={{ color: "red" }}>*</span></label>
              <input className="te-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            </div>
            <div>
              <label className="te-label-sm">Description</label>
              <textarea className="te-input te-textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Description" />
            </div>
            <div>
              <label className="te-label-sm">Prompt / Configuration</label>
              <textarea className="te-input te-textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} placeholder="Configuration details…" />
            </div>
          </div>
          <div style={{ padding: "12px 24px", borderTop: "1px solid #f0f0f0", display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Import Data Points Modal (70% width) ───────────────── */
function ImportModal({ onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        setPreview(Array.isArray(json) ? json : [json]);
      } catch {
        setPreview(null);
        setError("Invalid JSON file. Please upload a valid JSON array of data points.");
      }
    };
    reader.readAsText(f);
  };

  const handleImport = async () => {
    if (!preview || preview.length === 0) return;
    setImporting(true);
    try {
      for (const dp of preview) {
        await createDataPoint({ name: dp.name, type: dp.type || "objective", description: dp.description, prompt: dp.prompt, ...dp });
      }
      onImported();
    } catch (e) {
      setError("Import failed: " + e.message);
    }
    setImporting(false);
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div style={{
        position: "fixed", inset: 0, zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <div style={{
          background: "#fff", borderRadius: 12, width: "70%", maxWidth: 800, maxHeight: "80vh",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)", display: "flex", flexDirection: "column",
        }}>
          <div style={{ padding: "16px 24px", borderBottom: "1px solid #f0f0f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Import Data Points</span>
            <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
          </div>
          <div style={{ padding: 24, flex: 1, overflow: "auto" }}>
            <div style={{ border: "2px dashed #d9d9d9", borderRadius: 8, padding: 32, textAlign: "center", marginBottom: 16 }}>
              <UploadIcon />
              <div style={{ marginTop: 8, fontSize: 14, color: "#666" }}>
                Upload a JSON file with data point definitions
              </div>
              <input type="file" accept=".json" onChange={handleFile} style={{ marginTop: 12 }} />
            </div>
            {error && <div style={{ color: "#dc2626", fontSize: 13, marginBottom: 12 }}>{error}</div>}
            {preview && (
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{preview.length} data point{preview.length !== 1 ? "s" : ""} found:</div>
                <div style={{ maxHeight: 300, overflow: "auto", border: "1px solid #f0f0f0", borderRadius: 8 }}>
                  <table className="ant-table" style={{ fontSize: 12 }}>
                    <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
                    <tbody>
                      {preview.map((dp, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 500 }}>{dp.name || "(unnamed)"}</td>
                          <td><TypeTag type={dp.type || "objective"} /></td>
                          <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{dp.description || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
          <div style={{ padding: "12px 24px", borderTop: "1px solid #f0f0f0", display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={handleImport} disabled={importing || !preview?.length}>
              {importing ? "Importing…" : `Import ${preview?.length || 0} Data Points`}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── API Playground drawer (100% width right) ───────────── */
function ApiPlaygroundDrawer({ item, allDataPoints, onClose, onSaved }) {
  const SOURCE_TYPES = ["Standalone", "GoogleSheet", "pre-coded"];
  const SOURCE_LABELS = { Standalone: "Standalone", GoogleSheet: "Google Sheet", "pre-coded": "Pre-coded API" };

  const [name, setName] = useState(item?.name || "");
  const [source, setSource] = useState(item?.source || "Standalone");
  const [prompt, setPrompt] = useState(item?.prompt || "");
  const [possibleValues, setPossibleValues] = useState(item?.possibleValues || []);
  const [inputDataPoints, setInputDataPoints] = useState(item?.inputs || []);
  const [gsSheet, setGsSheet] = useState(item?.gsSheet || "");
  const [gsTab, setGsTab] = useState(item?.gsTab || "");
  const [gsSearchCol, setGsSearchCol] = useState(item?.gsSearchCol || "");
  const [gsSearchVal, setGsSearchVal] = useState(item?.gsSearchVal || "");
  const [gsResultCol, setGsResultCol] = useState(item?.gsResultCol || "");
  const [apiInputs, setApiInputs] = useState(item?.apiInputs || []);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pvInput, setPvInput] = useState("");

  const isEdit = !!(item?._id);

  const addPv = (raw) => { const parts = raw.split(",").map(s => s.trim()).filter(Boolean); setPossibleValues([...new Set([...possibleValues, ...parts])]); setPvInput(""); };

  const addInputDP = () => setInputDataPoints([...inputDataPoints, { datapointName: "", sampleValue: "" }]);
  const setInputDP = (i, u) => { const a = [...inputDataPoints]; a[i] = { ...a[i], ...u }; setInputDataPoints(a); };
  const removeInputDP = (i) => setInputDataPoints(inputDataPoints.filter((_, idx) => idx !== i));

  const addApiInput = () => setApiInputs([...apiInputs, { key: "", value: "" }]);
  const setApiInput = (i, u) => { const a = [...apiInputs]; a[i] = { ...a[i], ...u }; setApiInputs(a); };
  const removeApiInput = (i) => setApiInputs(apiInputs.filter((_, idx) => idx !== i));

  const runTest = async () => {
    setTesting(true); setTestResult(null);
    await new Promise((r) => setTimeout(r, 1200));
    if (source === "GoogleSheet") {
      setTestResult({ extracted: gsSearchVal || "sample_value", status: "ok", source: "GoogleSheet", sheetName: gsSheet || "(not set)" });
    } else if (source === "Standalone") {
      setTestResult({ extracted: possibleValues[0] || "sample_extracted_value", status: "ok", source: "Standalone", prompt_used: prompt || "(no prompt)" });
    } else {
      setTestResult({ extracted: "pre-coded result", status: "ok", source: "pre-coded" });
    }
    setTesting(false);
  };

  const handleSave = async () => {
    if (!name.trim()) { alert("Name is required"); return; }
    setSaving(true);
    const payload = {
      name: name.trim(), source, prompt, possibleValues,
      apiInputs, inputs: inputDataPoints,
      ...(source === "GoogleSheet" ? { gsSheet, gsTab, gsSearchCol, gsSearchVal, gsResultCol } : {}),
    };
    try {
      if (isEdit) await updateDataPoint(item._id, payload);
      else await createDataPoint(payload);
      onSaved();
    } catch (e) { alert("Save failed: " + e.message); }
    setSaving(false);
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div className="ant-drawer fullwidth" style={{ zIndex: 1100 }}>
        <div className="ant-drawer-content-wrapper" style={{ width: "100%" }}>
          <div className="ant-drawer-header">
            <span className="ant-drawer-title">
              {isEdit ? "Edit" : "New"} — API Playground
              {item?.name && <span style={{ fontWeight: 400, marginLeft: 8, color: "rgba(0,0,0,0.45)", fontSize: 13 }}>— {item.name}</span>}
            </span>
            <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
          </div>
          <div className="api-playground-body">
            <div className="apg-left">
              <div className="apg-section-title">Data Source</div>
              <div className="apg-source-tabs">
                {SOURCE_TYPES.map((s) => (
                  <button key={s} className={"apg-source-tab" + (source === s ? " active" : "")} onClick={() => setSource(s)}>{SOURCE_LABELS[s]}</button>
                ))}
              </div>

              {source === "Standalone" && (
                <div className="apg-config-area">
                  <p className="apg-hint">Map data point names to sample values for testing.</p>
                  {inputDataPoints.map((dp, i) => (
                    <div key={i} className="apg-kv-row">
                      <input className="te-input" style={{ flex: 1 }} list={`dp-list-${i}`} value={dp.datapointName} onChange={(e) => setInputDP(i, { datapointName: e.target.value })} placeholder="Key" />
                      <datalist id={`dp-list-${i}`}>{allDataPoints.filter(d => d._id !== item?._id).map(d => <option key={d._id} value={d.name} />)}</datalist>
                      <input className="te-input" style={{ flex: 1 }} value={dp.sampleValue || ""} onChange={(e) => setInputDP(i, { sampleValue: e.target.value })} placeholder="Value" />
                      <button className="te-icon-btn te-icon-btn-danger" onClick={() => removeInputDP(i)}><TrashIcon /></button>
                    </div>
                  ))}
                  <button className="te-add-link" onClick={addInputDP}><PlusIcon /> Add Input</button>
                </div>
              )}

              {source === "GoogleSheet" && (
                <div className="apg-config-area">
                  <p className="apg-hint">Configure Google Sheet lookup parameters.</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div><label className="te-label-sm">Sheet</label><input className="te-input" value={gsSheet} onChange={e => setGsSheet(e.target.value)} placeholder="Sheet name" /></div>
                    <div><label className="te-label-sm">Tab</label><input className="te-input" value={gsTab} onChange={e => setGsTab(e.target.value)} placeholder="Sheet1" /></div>
                    <div><label className="te-label-sm">Search Column</label><input className="te-input" value={gsSearchCol} onChange={e => setGsSearchCol(e.target.value)} /></div>
                    <div><label className="te-label-sm">Result Column</label><input className="te-input" value={gsResultCol} onChange={e => setGsResultCol(e.target.value)} /></div>
                  </div>
                  <div style={{ marginTop: 8 }}><label className="te-label-sm">Search Value (test)</label><input className="te-input" value={gsSearchVal} onChange={e => setGsSearchVal(e.target.value)} /></div>
                </div>
              )}

              {source === "pre-coded" && (
                <div className="apg-config-area">
                  <p className="apg-hint">Pre-coded APIs use hardcoded server logic.</p>
                  <div style={{ padding: "8px 12px", background: "#f8f8f8", borderRadius: 6, fontSize: 12, display: "flex", alignItems: "center", gap: 8 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                    Pre-coded: {name || "(unnamed)"}
                  </div>
                </div>
              )}

              <div className="apg-section-title" style={{ marginTop: 20 }}>API Input Mapping</div>
              <div className="apg-config-area">
                {apiInputs.map((ai, i) => (
                  <div key={i} className="apg-kv-row">
                    <input className="te-input" style={{ flex: 1 }} value={ai.key || ""} onChange={e => setApiInput(i, { key: e.target.value })} placeholder="Objective name" />
                    <input className="te-input" style={{ flex: 1 }} value={ai.value || ""} onChange={e => setApiInput(i, { value: e.target.value })} placeholder="Sample value" />
                    <button className="te-icon-btn te-icon-btn-danger" onClick={() => removeApiInput(i)}><TrashIcon /></button>
                  </div>
                ))}
                <button className="te-add-link" onClick={addApiInput}><PlusIcon /> Add Input</button>
              </div>

              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 12 }}>
                <button className="btn-primary" onClick={runTest} disabled={testing} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {testing ? <><SpinIcon /> Running…</> : <>▶ Run Test</>}
                </button>
                {testResult && <span style={{ fontSize: 12, color: "#16a34a" }}>✓ Test passed</span>}
              </div>

              {testResult && (
                <div className="apg-result-box">
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Test Result</div>
                  <div className="apg-result-extracted">
                    <span className="apg-result-label">Extracted:</span>
                    <span className="apg-result-value">{testResult.extracted}</span>
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11, color: "#6b7280" }}>Source: <strong>{testResult.source}</strong></div>
                </div>
              )}
            </div>

            <div className="apg-right">
              <div className="apg-section-title">Configuration</div>
              <div className="apg-form-row"><label className="te-label-sm">Name *</label><input className="te-input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. order_status" /></div>
              <div className="apg-form-row"><label className="te-label-sm">Extraction Prompt</label><textarea className="te-input te-textarea" value={prompt} onChange={e => setPrompt(e.target.value)} rows={4} placeholder="Describe extraction…" /></div>
              <div className="apg-form-row">
                <label className="te-label-sm">Possible Values</label>
                <div className="chip-input-wrap">
                  {possibleValues.map(v => <span key={v} className="chip-pill">{v}<button className="chip-x" onClick={() => setPossibleValues(possibleValues.filter(t => t !== v))}>×</button></span>)}
                  <input className="chip-inner-input" value={pvInput} onChange={e => setPvInput(e.target.value)} onKeyDown={e => { if ((e.key === "Enter" || e.key === ",") && pvInput.trim()) { e.preventDefault(); addPv(pvInput); } }} onBlur={() => { if (pvInput.trim()) addPv(pvInput); }} placeholder={possibleValues.length === 0 ? "Type value, press Enter…" : ""} />
                </div>
              </div>
              <div style={{ marginTop: 24, borderTop: "1px solid #f0f0f0", paddingTop: 20, display: "flex", gap: 10 }}>
                <button className="btn-primary" onClick={handleSave} disabled={saving} style={{ flex: 1 }}>{saving ? "Saving…" : isEdit ? "Save Changes" : "Create"}</button>
                <button className="btn-secondary" onClick={onClose}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT — Data Library Page
   Matches original Angular DataLibraryComponent:
   - Search by name/type
   - Type filter dropdown (Objective, Parent Condition, Use Data, Execute Action, Transition)
   - Table: Name / Type (colored tag) / Created / Updated / Actions
   - Type-specific edit modals
   - Import Data Points (70% modal)
   - API Playground (100% right drawer)
   ═══════════════════════════════════════════════════════════ */
export default function DataLibraryPage() {
  const [dataPoints, setDataPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [showPlayground, setShowPlayground] = useState(false);
  const [playgroundItem, setPlaygroundItem] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try { setDataPoints(await fetchDataPoints()); }
    catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = dataPoints.filter((dp) => {
    const q = search.toLowerCase();
    const matchText = !q || dp.name?.toLowerCase().includes(q) || dp.type?.toLowerCase().includes(q) || dp.description?.toLowerCase().includes(q);
    const matchType = typeFilter.length === 0 || typeFilter.includes(dp.type);
    return matchText && matchType;
  });
  useEffect(() => setPage(1), [search, typeFilter]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this data point?")) return;
    setDeletingId(id);
    try { await deleteDataPoint(id); } catch (e) { console.error(e); }
    setDeletingId(null);
    load();
  };

  const handleEditSave = async (updated) => {
    try {
      if (updated._id) await updateDataPoint(updated._id, updated);
      else await createDataPoint(updated);
      setEditingItem(null);
      load();
    } catch (e) { alert("Save failed: " + e.message); }
  };

  const openEdit = (dp) => setEditingItem(dp);
  const openPlayground = () => { setPlaygroundItem(null); setShowPlayground(true); };
  const closePlayground = () => setShowPlayground(false);
  const afterPlaygroundSave = () => { closePlayground(); load(); };

  /* ── Empty SVG ── */
  const EmptySvg = () => (
    <svg width="64" height="41" viewBox="0 0 64 41"><g transform="translate(0 1)" fill="none" fillRule="evenodd"><ellipse fill="#f5f5f5" cx="32" cy="33" rx="32" ry="7"/><g fillRule="nonzero" stroke="#d9d9d9"><path d="M55 12.76L44.854 1.258C44.367.474 43.656 0 42.907 0H21.093c-.749 0-1.46.474-1.947 1.257L9 12.761V22h46V12.76z"/><path d="M41.613 15.931c0-1.605.994-2.93 2.227-2.931H55v18.137C55 33.26 53.68 35 52.05 35H11.95C10.32 35 9 33.259 9 31.137V13h11.16c1.233 0 2.227 1.323 2.227 2.928v.022c0 1.605 1.005 2.901 2.237 2.901h14.752c1.232 0 2.237-1.308 2.237-2.913v-.007z" fill="#fafafa"/></g></g></svg>
  );

  /* Render type-specific edit modal */
  const renderEditModal = () => {
    if (!editingItem) return null;
    const t = editingItem.type;
    if (t === "objective") return <EditObjectiveModal item={editingItem} onClose={() => setEditingItem(null)} onSave={handleEditSave} />;
    if (t === "parentCondition") return <EditConditionModal item={editingItem} onClose={() => setEditingItem(null)} onSave={handleEditSave} />;
    return <EditGenericModal item={editingItem} typeName={TYPE_LABEL_MAP[t] || t} onClose={() => setEditingItem(null)} onSave={handleEditSave} />;
  };

  return (
    <div>
      {/* Edit Modals */}
      {renderEditModal()}

      {/* Import Modal */}
      {showImport && <ImportModal onClose={() => setShowImport(false)} onImported={() => { setShowImport(false); load(); }} />}

      {/* API Playground Drawer */}
      {showPlayground && (
        <ApiPlaygroundDrawer item={playgroundItem} allDataPoints={dataPoints} onClose={closePlayground} onSaved={afterPlaygroundSave} />
      )}

      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Data Library</h1>
          <p style={{ fontSize: 13, color: "rgba(0,0,0,0.45)", margin: "4px 0 0" }}>
            Manage reusable workflow configuration data points.
          </p>
        </div>
        <div className="page-header-actions" style={{ display: "flex", gap: 8 }}>
          <button className="btn-secondary" onClick={() => setShowImport(true)} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <UploadIcon /> Import Data Points
          </button>
          <button className="btn-primary" onClick={openPlayground} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <PlusIcon /> API Playground
          </button>
        </div>
      </div>

      <div style={{ padding: "16px 24px" }}>
        {/* Toolbar: search + type filter */}
        <div className="table-toolbar" style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div className="search-input-wrapper" style={{ flex: "0 1 320px" }}>
            <span className="search-icon"><SearchIcon /></span>
            <input className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or type…" />
          </div>
          <TypeFilterDropdown selected={typeFilter} onChange={setTypeFilter} />
          <span style={{ fontSize: 13, color: "rgba(0,0,0,0.45)", marginLeft: "auto" }}>
            {filtered.length} item{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Table */}
        {loading ? (
          <div className="ant-spin"><div className="ant-spin-dot" /></div>
        ) : filtered.length === 0 ? (
          <div className="ant-empty" style={{ padding: "60px 0" }}>
            <div className="ant-empty-image"><EmptySvg /></div>
            <div className="ant-empty-description">
              {(search || typeFilter.length > 0) ? "No data points match your filters" : "No data points yet"}
            </div>
          </div>
        ) : (
          <>
          <div className="ant-table-wrapper">
            <table className="ant-table">
              <thead>
                <tr>
                  <th style={{ width: "30%" }}>Name</th>
                  <th style={{ width: "18%" }}>Type</th>
                  <th style={{ width: "16%" }}>Created</th>
                  <th style={{ width: "16%" }}>Updated</th>
                  <th style={{ width: "20%" }}></th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((dp) => (
                  <tr key={dp._id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{dp.name}</div>
                      {dp.description && (
                        <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 280 }}>
                          {dp.description}
                        </div>
                      )}
                    </td>
                    <td><TypeTag type={dp.type || "objective"} /></td>
                    <td style={{ fontSize: 13, color: "rgba(0,0,0,0.65)" }}>{fmtDateShort(dp.createdAt)}</td>
                    <td style={{ fontSize: 13, color: "rgba(0,0,0,0.65)" }}>{fmtDateShort(dp.updatedAt)}</td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                        <button className="btn-outlined-sm" onClick={() => openEdit(dp)} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <EditIcon /> Edit
                        </button>
                        <button className="btn-outlined-sm btn-danger-sm" onClick={() => handleDelete(dp._id)} disabled={deletingId === dp._id}>
                          {deletingId === dp._id ? "…" : <TrashIcon />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
