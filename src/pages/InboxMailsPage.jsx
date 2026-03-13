import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchConversations, addMessage } from "../api";
import ChatDetailPanel from "../components/ChatDetailPanel";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusColor = (s) => ({ open: "#16a34a", pending: "#d97706", closed: "#6b7280", snoozed: "#3b82f6" }[s] || "#6b7280");
const prioColor = (p) => ({ Urgent: "#dc2626", High: "#ea580c", Medium: "#d97706", Low: "#16a34a" }[p] || "#6b7280");

/* SVG icon helpers */
const SyncIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);
const ComposeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);
const FilterIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);
const MailIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
  </svg>
);

const MAIL_FILTERS = [
  { key: "excludeAutoReply", label: "Exclude Auto-Reply" },
  { key: "hasCustomer", label: "Has Customer" },
  { key: "unreadOnly", label: "Unread Only" },
  { key: "allowedDomainOnly", label: "Allowed Domain Only" },
  { key: "notWhitelistedOnly", label: "Not Whitelisted Only" },
  { key: "pendingTasksOnly", label: "Show Pending Tasks Only" },
];

export default function InboxMailsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [msgText, setMsgText] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [mailFilters, setMailFilters] = useState({});
  const [agentFilter, setAgentFilter] = useState("");
  const [showCompose, setShowCompose] = useState(false);
  const [composeTo, setComposeTo] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [syncing, setSyncing] = useState(false);

  const queryParams = {
    channel: "Email",
    status: filter !== "All" ? filter : undefined,
    search: search || undefined,
    ...(mailFilters.unreadOnly ? { unread: "true" } : {}),
    ...(agentFilter ? { assignee: agentFilter } : {}),
  };
  const { data: emails, loading, refetch } = useFetch(() => fetchConversations(queryParams), [filter, search, mailFilters, agentFilter], []);

  /* Client-side filtering for filters not supported by the API */
  let filtered = emails || [];
  if (mailFilters.excludeAutoReply) filtered = filtered.filter(e => !(e.tags || []).includes("auto-reply"));
  if (mailFilters.hasCustomer) filtered = filtered.filter(e => e.name && e.name !== "Unknown");
  if (mailFilters.allowedDomainOnly) filtered = filtered.filter(e => e.email && /@(gmail|outlook|yahoo|hotmail)\./i.test(e.email));
  if (mailFilters.notWhitelistedOnly) filtered = filtered.filter(e => !(e.tags || []).includes("whitelisted"));
  if (mailFilters.pendingTasksOnly) filtered = filtered.filter(e => e.status === "pending");

  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [emails, mailFilters, agentFilter]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSend = async () => {
    if (!msgText.trim() || !selected) return;
    await addMessage(selected._id, { sender: "agent", text: msgText });
    setMsgText("");
    refetch();
  };

  const handleSync = () => {
    setSyncing(true);
    refetch();
    setTimeout(() => setSyncing(false), 1200);
  };

  const handleComposeSend = () => {
    if (!composeTo.trim() || !composeBody.trim()) return;
    setShowCompose(false);
    setComposeTo(""); setComposeSubject(""); setComposeBody("");
  };

  const toggleMailFilter = (key) => setMailFilters(prev => ({ ...prev, [key]: !prev[key] }));
  const activeFilterCount = Object.values(mailFilters).filter(Boolean).length + (agentFilter ? 1 : 0);

  return (
    <div className="page-container" style={{ paddingTop: 20 }}>
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: 8 }}><MailIcon /> Mail Inbox</h1>
          <p className="page-subtitle">Manage email support conversations</p>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
          <button onClick={handleSync} style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", border: "1px solid #e5e7eb", borderRadius: 6, background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#374151", transition: "all 0.2s" }} title="Sync Mail">
            <span style={{ display: "inline-flex", animation: syncing ? "spin 1s linear infinite" : "none" }}><SyncIcon /></span> Sync
          </button>
          <button onClick={() => setShowCompose(true)} className="btn-primary" style={{ display: "flex", alignItems: "center", gap: 6, background: "#d97706" }}>
            <ComposeIcon /> Compose
          </button>
        </div>
      </div>

      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr auto", gap: 16, marginTop: 16, height: "calc(100vh - 220px)" }}>
        {/* Left: conversation list */}
        <div style={{ display: "flex", flexDirection: "column", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
          <div style={{ padding: 12, borderBottom: "1px solid #e5e7eb" }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <input className="search-input" placeholder="Search emails…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1 }} />
              <button onClick={() => setShowFilters(p => !p)} style={{
                position: "relative", padding: "6px 10px", border: "1px solid #e5e7eb", borderRadius: 6, background: showFilters ? "#d97706" : "#fff",
                color: showFilters ? "#fff" : "#6b7280", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600,
              }}>
                <FilterIcon /> Filter
                {activeFilterCount > 0 && (
                  <span style={{ position: "absolute", top: -6, right: -6, background: "#dc2626", color: "#fff", width: 16, height: 16, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700 }}>{activeFilterCount}</span>
                )}
              </button>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {["All", "open", "pending", "closed", "snoozed"].map((f) => (
                <button key={f} onClick={() => setFilter(f)} style={{ flex: 1, padding: "4px 0", border: "none", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer", background: filter === f ? "#d97706" : "#f3f4f6", color: filter === f ? "#fff" : "#6b7280" }}>{f === "All" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}</button>
              ))}
            </div>
          </div>

          {/* Filter panel (collapsible) */}
          {showFilters && (
            <div style={{ padding: 12, borderBottom: "1px solid #e5e7eb", background: "#fffbeb" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#92400e", marginBottom: 8 }}>Filter Options</div>
              {MAIL_FILTERS.map(mf => (
                <label key={mf.key} style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 0", fontSize: 12, color: "#374151", cursor: "pointer" }}>
                  <input type="checkbox" checked={!!mailFilters[mf.key]} onChange={() => toggleMailFilter(mf.key)} style={{ accentColor: "#d97706" }} />
                  {mf.label}
                </label>
              ))}
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid #fde68a" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#92400e", marginBottom: 4 }}>Filter by Agent</div>
                <input className="search-input" placeholder="Agent name…" value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)} style={{ width: "100%", fontSize: 11 }} />
              </div>
            </div>
          )}

          <div style={{ flex: 1, overflow: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", color: "#9ca3af", padding: 40, fontSize: 13 }}>No emails found</div>
            ) : paginated.map((e) => (
              <div key={e._id} onClick={() => setSelected(e)} style={{ padding: "12px 14px", borderBottom: "1px solid #f3f4f6", cursor: "pointer", background: selected?._id === e._id ? "#fffbeb" : "transparent" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }}>{e.name}</span>
                  <span style={{ fontSize: 10, color: "rgba(0,0,0,0.4)" }}>{new Date(e.updatedAt).toLocaleDateString()}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 11, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "rgba(0,0,0,0.6)" }}>{e.subject || "No Subject"}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }}>{e.lastMessage}</span>
                  {e.unread > 0 && <span style={{ background: "#d97706", color: "#fff", width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>{e.unread}</span>}
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
        </div>

        {/* Center: chat / email thread */}
        <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, background: "#fff", display: "flex", flexDirection: "column" }}>
          {selected ? (
            <>
              <div style={{ padding: "14px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{selected.name}</div>
                  <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>{selected.email || ""}</div>
                  {selected.subject && <div style={{ fontSize: 11, color: "rgba(0,0,0,0.5)", marginTop: 2 }}>{selected.subject}</div>}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {selected.priority && <span style={{ fontSize: 10, fontWeight: 600, color: prioColor(selected.priority), padding: "2px 8px", borderRadius: 4, background: prioColor(selected.priority) + "15" }}>{selected.priority}</span>}
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor(selected.status) }} />
                  <span style={{ fontSize: 12, fontWeight: 500 }}>{selected.status}</span>
                </div>
              </div>
              <div style={{ flex: 1, padding: 20, overflow: "auto" }}>
                {(selected.messages || []).map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.sender === "agent" ? "flex-end" : "flex-start", marginBottom: 8 }}>
                    <div style={{ background: m.sender === "agent" ? "#d97706" : "#f9f9fb", color: m.sender === "agent" ? "#fff" : "rgba(0,0,0,0.7)", padding: "8px 14px", borderRadius: 12, maxWidth: 400, fontSize: 13 }}>
                      <p style={{ margin: 0 }}>{m.text}</p>
                      <p style={{ margin: "4px 0 0", fontSize: 10, opacity: 0.6, textAlign: "right" }}>{new Date(m.ts).toLocaleTimeString()}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: 14, borderTop: "1px solid #e5e7eb", display: "flex", gap: 8 }}>
                <input className="search-input" placeholder="Reply to email…" style={{ flex: 1 }} value={msgText} onChange={(e) => setMsgText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()} />
                <button className="btn-primary" style={{ background: "#d97706" }} onClick={handleSend}>Send</button>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(0,0,0,0.3)" }}>Select an email to view</div>
          )}
        </div>

        {/* Right: detail panel */}
        <ChatDetailPanel conversation={selected} />
      </div>
      )}

      {/* Compose Modal */}
      {showCompose && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} onClick={() => setShowCompose(false)}>
          <div style={{ background: "#fff", borderRadius: 12, width: 520, maxHeight: "80vh", overflow: "auto", padding: 28 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Compose Email</h3>
              <button onClick={() => setShowCompose(false)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 18, color: "#9ca3af" }}>&times;</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>To</label>
                <input className="search-input" placeholder="recipient@example.com" value={composeTo} onChange={e => setComposeTo(e.target.value)} style={{ width: "100%" }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Subject</label>
                <input className="search-input" placeholder="Email subject…" value={composeSubject} onChange={e => setComposeSubject(e.target.value)} style={{ width: "100%" }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>Body</label>
                <textarea value={composeBody} onChange={e => setComposeBody(e.target.value)} placeholder="Write your email…" rows={8} style={{ width: "100%", padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: 6, fontSize: 13, resize: "vertical", fontFamily: "inherit" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                <button className="btn-outlined-sm" onClick={() => setShowCompose(false)}>Cancel</button>
                <button className="btn-primary" style={{ background: "#d97706" }} onClick={handleComposeSend}>Send Email</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
