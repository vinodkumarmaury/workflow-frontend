import React, { useState } from "react";

/* SVG icon helper */
const I = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{typeof d === "string" ? <path d={d} /> : d}</svg>
);

const TABS = [
  {
    key: "customer",
    label: "Customer",
    icon: <I d={<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>} />,
    color: "#4f46e5",
  },
  {
    key: "ticket",
    label: "Ticket",
    icon: <I d={<><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" /></>} />,
    color: "#0284c7",
  },
  {
    key: "template",
    label: "Template Triggered",
    icon: <I d={<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></>} />,
    color: "#7c3aed",
  },
  {
    key: "event",
    label: "Event Triggered",
    icon: <I d={<><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></>} />,
    color: "#d97706",
  },
  {
    key: "media",
    label: "Media",
    icon: <I d={<><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></>} />,
    color: "#16a34a",
  },
  {
    key: "notes",
    label: "Notes",
    icon: <I d={<><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" /></>} />,
    color: "#dc2626",
  },
];

const channelLabel = (ch) => ({ WhatsApp: "WhatsApp", Instagram: "Instagram", LiveChat: "Live Chat", Email: "Email" }[ch] || ch || "—");

/**
 * ChatDetailPanel — right sidebar with icon tabs showing
 * Customer, Ticket, Template, Event, Media, Notes context.
 * Props: conversation (the selected conversation object)
 */
export default function ChatDetailPanel({ conversation }) {
  const [activeTab, setActiveTab] = useState(null);
  const c = conversation;

  const toggle = (key) => setActiveTab((prev) => (prev === key ? null : key));

  const renderContent = () => {
    if (!activeTab) return null;
    if (!c) return <p style={{ fontSize: 12, color: "#9ca3af", textAlign: "center", marginTop: 20 }}>Select a conversation to view details.</p>;
    switch (activeTab) {
      case "customer":
        return (
          <div>
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Customer Info</h4>
            <div style={fieldRow}><span style={fieldLabel}>Name</span><span style={fieldValue}>{c.name || "—"}</span></div>
            <div style={fieldRow}><span style={fieldLabel}>Phone</span><span style={fieldValue}>{c.phone || "—"}</span></div>
            <div style={fieldRow}><span style={fieldLabel}>Email</span><span style={fieldValue}>{c.email || "—"}</span></div>
            <div style={fieldRow}><span style={fieldLabel}>Channel</span><span style={fieldValue}>{channelLabel(c.channel)}</span></div>
            {c.handle && <div style={fieldRow}><span style={fieldLabel}>Handle</span><span style={fieldValue}>{c.handle}</span></div>}
            {c.assignee && <div style={fieldRow}><span style={fieldLabel}>Assigned To</span><span style={fieldValue}>{c.assignee}</span></div>}
            {c.tags && c.tags.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <span style={fieldLabel}>Tags</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                  {c.tags.map((t) => <span key={t} style={{ background: "#f3f4f6", padding: "2px 8px", borderRadius: 4, fontSize: 10 }}>{t}</span>)}
                </div>
              </div>
            )}
          </div>
        );
      case "ticket":
        return (
          <div>
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Ticket</h4>
            <div style={fieldRow}><span style={fieldLabel}>Status</span><span style={{ ...fieldValue, fontWeight: 600, color: c.status === "open" ? "#16a34a" : c.status === "pending" ? "#d97706" : c.status === "snoozed" ? "#3b82f6" : "#6b7280" }}>{c.status || "—"}</span></div>
            {c.priority && <div style={fieldRow}><span style={fieldLabel}>Priority</span><span style={fieldValue}>{c.priority}</span></div>}
            {c.subject && <div style={fieldRow}><span style={fieldLabel}>Subject</span><span style={fieldValue}>{c.subject}</span></div>}
            {c.ticketId && <div style={fieldRow}><span style={fieldLabel}>Ticket ID</span><span style={{ ...fieldValue, fontFamily: "monospace" }}>{c.ticketId}</span></div>}
            <div style={fieldRow}><span style={fieldLabel}>Created</span><span style={fieldValue}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}</span></div>
            <div style={fieldRow}><span style={fieldLabel}>Updated</span><span style={fieldValue}>{c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : "—"}</span></div>
            <div style={fieldRow}><span style={fieldLabel}>Unread</span><span style={fieldValue}>{c.unread || 0}</span></div>
          </div>
        );
      case "template":
        return (
          <div>
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Template Triggered</h4>
            {c.templateTriggered ? (
              <>
                <div style={fieldRow}><span style={fieldLabel}>Template</span><span style={fieldValue}>{c.templateTriggered.name}</span></div>
                <div style={fieldRow}><span style={fieldLabel}>Sent At</span><span style={fieldValue}>{c.templateTriggered.sentAt ? new Date(c.templateTriggered.sentAt).toLocaleString() : "—"}</span></div>
                <div style={fieldRow}><span style={fieldLabel}>Status</span><span style={fieldValue}>{c.templateTriggered.status || "Sent"}</span></div>
              </>
            ) : (
              <p style={{ fontSize: 12, color: "#9ca3af" }}>No template triggered for this conversation.</p>
            )}
          </div>
        );
      case "event":
        return (
          <div>
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Event Triggered</h4>
            {c.eventTriggered ? (
              <>
                <div style={fieldRow}><span style={fieldLabel}>Event</span><span style={fieldValue}>{c.eventTriggered.name}</span></div>
                <div style={fieldRow}><span style={fieldLabel}>Type</span><span style={fieldValue}>{c.eventTriggered.type || "—"}</span></div>
                <div style={fieldRow}><span style={fieldLabel}>Triggered At</span><span style={fieldValue}>{c.eventTriggered.triggeredAt ? new Date(c.eventTriggered.triggeredAt).toLocaleString() : "—"}</span></div>
              </>
            ) : (
              <p style={{ fontSize: 12, color: "#9ca3af" }}>No event triggered for this conversation.</p>
            )}
          </div>
        );
      case "media":
        return (
          <div>
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Media</h4>
            {(c.messages || []).some((m) => m.media) ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {(c.messages || []).filter((m) => m.media).map((m, i) => (
                  <div key={i} style={{ background: "#f9fafb", borderRadius: 6, padding: 8, fontSize: 11, color: "#6b7280", textAlign: "center" }}>
                    <div style={{ fontSize: 20, marginBottom: 4 }}>📎</div>
                    {m.media.name || `File ${i + 1}`}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12, color: "#9ca3af" }}>No media shared in this conversation.</p>
            )}
          </div>
        );
      case "notes":
        return (
          <div>
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Notes</h4>
            {c.notes && c.notes.length > 0 ? (
              c.notes.map((n, i) => (
                <div key={i} style={{ background: "#fefce8", padding: "8px 10px", borderRadius: 6, marginBottom: 8, fontSize: 12, borderLeft: "3px solid #eab308" }}>
                  <p style={{ margin: 0 }}>{n.text || n}</p>
                  {n.createdAt && <div style={{ fontSize: 10, color: "#a3a3a3", marginTop: 4 }}>{new Date(n.createdAt).toLocaleString()}</div>}
                </div>
              ))
            ) : (
              <p style={{ fontSize: 12, color: "#9ca3af" }}>No notes for this conversation.</p>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ display: "flex", height: "100%", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
      {/* Expandable content panel */}
      {activeTab && (
        <div style={{ width: 240, padding: 16, overflow: "auto", borderRight: "1px solid #f0f0f0" }}>
          {renderContent()}
        </div>
      )}
      {/* Icon strip */}
      <div style={{ width: 48, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, paddingTop: 12, background: "#fafafa", borderLeft: activeTab ? "none" : "none" }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            title={tab.label}
            onClick={() => toggle(tab.key)}
            style={{
              width: 36, height: 36, border: "none", borderRadius: 8, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: activeTab === tab.key ? tab.color + "18" : "transparent",
              color: activeTab === tab.key ? tab.color : "#9ca3af",
              transition: "all 0.15s",
            }}
          >
            {tab.icon}
          </button>
        ))}
      </div>
    </div>
  );
}

const fieldRow = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f5f5f5" };
const fieldLabel = { fontSize: 11, color: "#9ca3af", fontWeight: 600 };
const fieldValue = { fontSize: 12, color: "#374151", textAlign: "right", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
