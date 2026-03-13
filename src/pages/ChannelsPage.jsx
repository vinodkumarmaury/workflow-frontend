import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchChannels, createChannel, deleteChannel } from "../api";

const channelIcon = { WhatsApp: "📱", Instagram: "📸", LiveChat: "💬", Email: "📧", Messenger: "💭", Telegram: "✈️", SMS: "📩", Slack: "💼" };
const statusDot = (s) => s === "Connected" ? "#22c55e" : "#ef4444";

export default function ChannelsPage() {
  const [search, setSearch] = useState("");
  const { data: channels, loading, refetch } = useFetch(fetchChannels, [], []);
  const filtered = (channels || []).filter((c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.type.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = async () => {
    const name = prompt("Channel name:");
    if (!name) return;
    await createChannel({ name, type: "WhatsApp", status: "Connected" });
    refetch();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this channel?")) return;
    await deleteChannel(id);
    refetch();
  };

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Channels</h1>
          <p className="page-subtitle">Manage communication channel integrations</p>
        </div>
        <button className="btn-primary" onClick={handleCreate}>+ Connect Channel</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search channels…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
      </div>
      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {filtered.map((c) => (
          <div key={c._id} className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 22 }}>{channelIcon[c.type] || "📡"}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>{c.type}</div>
                </div>
              </div>
              <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, color: statusDot(c.status) }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusDot(c.status) }} />{c.status}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, borderTop: "1px solid #f0f0f0", paddingTop: 10 }}>
              <span>Created: {new Date(c.createdAt).toLocaleDateString()}</span>
              <button className="btn-link-danger" style={{ fontSize: 11 }} onClick={() => handleDelete(c._id)}>Delete</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="card" style={{ padding: 40, textAlign: "center", color: "#9ca3af" }}>No channels found</div>}
      </div>
      )}
    </div>
  );
}
