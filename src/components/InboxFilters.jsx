import React, { useState, useEffect } from "react";
import { fetchConversationTags, fetchUsers } from "../api";

const TOGGLE_FILTERS = [
  { key: "unread",         label: "Unread Messages" },
  { key: "askingForAgent", label: "Asking for Agent" },
  { key: "aiDisabled",     label: "AI Disabled Chats" },
  { key: "muted",          label: "Muted Chats" },
  { key: "autoResolved",   label: "Auto Resolved Chats" },
];

/**
 * InboxFilters — collapsible filter panel for inbox pages.
 * Props:
 *   filters: { tag, unread, assignee, askingForAgent, aiDisabled, muted, autoResolved }
 *   onChange(filters): called when any filter changes
 *   accentColor: brand color for the channel (default indigo)
 */
export default function InboxFilters({ filters, onChange, accentColor = "#4f46e5" }) {
  const [open, setOpen] = useState(false);
  const [tags, setTags] = useState([]);
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    fetchConversationTags().then(setTags).catch(() => {});
    fetchUsers().then((u) => setAgents(u || [])).catch(() => {});
  }, []);

  const set = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", border: "1px solid #e2e8f0", borderRadius: 6, background: open ? accentColor + "10" : "#fff", color: "#475569", fontSize: 12, fontWeight: 500, cursor: "pointer" }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
        Filters
        {Object.values(filters).some(Boolean) && (
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: accentColor }} />
        )}
      </button>

      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 90 }} onClick={() => setOpen(false)} />
          <div style={{
            position: "absolute", top: "100%", right: 0, marginTop: 4, width: 290,
            background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10,
            boxShadow: "0 8px 24px rgba(0,0,0,0.1)", zIndex: 91, padding: 14,
            maxHeight: 420, overflow: "auto",
          }}>
            {/* Tags */}
            <div style={{ marginBottom: 14 }}>
              <label style={lbl}>Filter by Tags</label>
              <select
                value={filters.tag || ""}
                onChange={(e) => set("tag", e.target.value || undefined)}
                style={sel}
              >
                <option value="">Select Tags</option>
                {tags.length === 0 && <option disabled>No tags available</option>}
                {tags.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            {/* Toggle filters */}
            {TOGGLE_FILTERS.map((tf) => (
              <div key={tf.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0", gap: 12 }}>
                <span style={{ fontSize: 12, color: "#374151", whiteSpace: "nowrap" }}>{tf.label}</span>
                <button
                  onClick={() => set(tf.key, filters[tf.key] ? undefined : "true")}
                  style={{
                    width: 34, height: 18, borderRadius: 9, border: "none", cursor: "pointer", position: "relative",
                    background: filters[tf.key] ? accentColor : "#d1d5db", transition: "background 0.15s", flexShrink: 0,
                  }}
                >
                  <span style={{
                    position: "absolute", top: 2, left: filters[tf.key] ? 18 : 2,
                    width: 14, height: 14, borderRadius: "50%", background: "#fff",
                    transition: "left 0.15s", boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                  }} />
                </button>
              </div>
            ))}

            {/* Agent filter */}
            <div style={{ marginTop: 14 }}>
              <label style={lbl}>Filter by Agent</label>
              <select
                value={filters.assignee || ""}
                onChange={(e) => set("assignee", e.target.value || undefined)}
                style={sel}
              >
                <option value="">All Agents</option>
                {agents.map((a) => <option key={a._id} value={a.name}>{a.name}</option>)}
              </select>
            </div>

            {/* Clear */}
            <button
              onClick={() => onChange({})}
              style={{ width: "100%", marginTop: 12, padding: "6px 0", border: "none", borderRadius: 6, background: "#f3f4f6", color: "#6b7280", fontSize: 12, fontWeight: 500, cursor: "pointer" }}
            >
              Clear all filters
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const lbl = { display: "block", fontSize: 11, fontWeight: 600, color: "#6b7280", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.03em" };
const sel = { width: "100%", padding: "6px 8px", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 12, color: "#374151", background: "#fff", outline: "none" };
