import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchConversations, addMessage } from "../api";
import InboxFilters from "../components/InboxFilters";
import ChatDetailPanel from "../components/ChatDetailPanel";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusColor = (s) => ({ open: "#16a34a", pending: "#d97706", closed: "#6b7280", snoozed: "#3b82f6" }[s] || "#6b7280");

export default function InboxLiveChatPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [msgText, setMsgText] = useState("");
  const [advFilters, setAdvFilters] = useState({});
  const { data: conversations, loading, refetch } = useFetch(() => fetchConversations({ channel: "LiveChat", status: filter !== "All" ? filter : undefined, search: search || undefined, ...advFilters }), [filter, search, advFilters], []);
  const filtered = conversations || [];
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [conversations]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSend = async () => {
    if (!msgText.trim() || !selected) return;
    await addMessage(selected._id, { sender: "agent", text: msgText });
    setMsgText("");
    refetch();
  };

  return (
    <div className="page-container" style={{ paddingTop: 20 }}>
      <h1 className="page-title">Live Chat Inbox</h1>
      <p className="page-subtitle">Manage website live chat conversations</p>
      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr auto", gap: 16, marginTop: 16, height: "calc(100vh - 200px)" }}>
        <div style={{ display: "flex", flexDirection: "column", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden", background: "#fff" }}>
          <div style={{ padding: 12, borderBottom: "1px solid #e5e7eb" }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <input className="search-input" placeholder="Search conversations…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1 }} />
              <InboxFilters filters={advFilters} onChange={setAdvFilters} accentColor="#0284c7" />
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {["All", "open", "pending", "closed", "snoozed"].map((f) => (
                <button key={f} onClick={() => setFilter(f)} style={{ flex: 1, padding: "4px 0", border: "none", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer", background: filter === f ? "#0284c7" : "#f3f4f6", color: filter === f ? "#fff" : "#6b7280" }}>{f === "All" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, overflow: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", color: "#9ca3af", padding: 40, fontSize: 13 }}>No conversations found</div>
            ) : paginated.map((c) => (
              <div key={c._id} onClick={() => setSelected(c)} style={{ padding: "12px 14px", borderBottom: "1px solid #f3f4f6", cursor: "pointer", background: selected?._id === c._id ? "#f0f7ff" : "transparent" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</span>
                  <span style={{ fontSize: 10, color: "rgba(0,0,0,0.4)" }}>{new Date(c.updatedAt).toLocaleTimeString()}</span>
                </div>
                {c.source && <div style={{ fontSize: 10, color: "rgba(0,0,0,0.35)", marginBottom: 4 }}>{c.source}</div>}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "rgba(0,0,0,0.55)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }}>{c.lastMessage}</span>
                  {c.unread > 0 && <span style={{ background: "#0284c7", color: "#fff", width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>{c.unread}</span>}
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} totalItems={filtered.length} onPageChange={setPage} />
        </div>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, background: "#fff", display: "flex", flexDirection: "column", minHeight: 0 }}>
          {selected ? (
            <>
              {/* Sticky top info panel */}
              <div style={{ padding: "14px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 2 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{selected.name}</div>
                  <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>Source: {selected.source || "Direct"}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor(selected.status) }} />
                  <span style={{ fontSize: 12, fontWeight: 500 }}>{selected.status}</span>
                </div>
              </div>
              {/* Scrollable message list */}
              <div style={{ flex: 1, padding: 20, overflowY: "auto", minHeight: 0, background: "#fff" }}>
                {(selected.messages || []).map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.sender === "agent" ? "flex-end" : "flex-start", marginBottom: 8 }}>
                    <div style={{ background: m.sender === "agent" ? "#0284c7" : "#f9f9fb", color: m.sender === "agent" ? "#fff" : "rgba(0,0,0,0.7)", padding: "8px 14px", borderRadius: 12, maxWidth: 400, fontSize: 13 }}>
                      <p style={{ margin: 0 }}>{m.text}</p>
                      <p style={{ margin: "4px 0 0", fontSize: 10, opacity: 0.6, textAlign: "right" }}>{new Date(m.ts).toLocaleTimeString()}</p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Message input */}
              <div style={{ padding: 14, borderTop: "1px solid #e5e7eb", display: "flex", gap: 8, background: "#fff", position: "sticky", bottom: 0, zIndex: 2 }}>
                <input className="search-input" placeholder="Type a message…" style={{ flex: 1 }} value={msgText} onChange={(e) => setMsgText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()} />
                <button className="btn-primary" onClick={handleSend}>Send</button>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(0,0,0,0.3)" }}>Select a conversation to view</div>
          )}
        </div>
        <ChatDetailPanel conversation={selected} />
      </div>
      )}
    </div>
  );
}
