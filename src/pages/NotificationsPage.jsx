import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchNotificationPrefs, updateNotificationPref } from "../api";

const DEFAULT_CATEGORIES = [
  { name: "Ticket Notifications", items: [
    { label: "New ticket assigned to me", email: true, push: true, whatsapp: false },
    { label: "Ticket status changed", email: true, push: true, whatsapp: false },
    { label: "Ticket escalated", email: true, push: true, whatsapp: true },
    { label: "SLA breach warning", email: true, push: true, whatsapp: true },
  ]},
  { name: "Conversation Notifications", items: [
    { label: "New conversation assigned", email: false, push: true, whatsapp: false },
    { label: "Customer waiting > 5 minutes", email: false, push: true, whatsapp: false },
    { label: "Conversation transferred to me", email: false, push: true, whatsapp: false },
  ]},
  { name: "Task & Workflow Notifications", items: [
    { label: "Task run failed", email: true, push: true, whatsapp: false },
    { label: "Workflow error", email: true, push: true, whatsapp: true },
    { label: "Daily task summary", email: true, push: false, whatsapp: false },
  ]},
  { name: "System Notifications", items: [
    { label: "Channel disconnected", email: true, push: true, whatsapp: true },
    { label: "Billing alerts", email: true, push: false, whatsapp: false },
    { label: "New platform updates", email: true, push: false, whatsapp: false },
  ]},
];

export default function NotificationsPage() {
  const { data: dbPrefs, loading, refetch } = useFetch(fetchNotificationPrefs, [], []);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);

  // Merge DB prefs into local state
  useEffect(() => {
    if (!dbPrefs || dbPrefs.length === 0) return;
    const merged = DEFAULT_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => {
        const found = dbPrefs.find((p) => p.category === cat.name && p.label === item.label);
        return found ? { ...item, email: found.email, push: found.push, whatsapp: found.whatsapp, _id: found._id } : item;
      }),
    }));
    setCategories(merged);
  }, [dbPrefs]);

  const toggle = (catIdx, itemIdx, channel) => {
    setCategories((prev) => prev.map((c, ci) => ci === catIdx ? {
      ...c, items: c.items.map((item, ii) => ii === itemIdx ? { ...item, [channel]: !item[channel] } : item)
    } : c));
  };

  const handleSave = async () => {
    const prefs = [];
    categories.forEach((cat) => {
      cat.items.forEach((item) => {
        prefs.push({ _id: item._id, category: cat.name, label: item.label, email: item.email, push: item.push, whatsapp: item.whatsapp });
      });
    });
    for (const p of prefs) {
      if (p._id) await updateNotificationPref(p._id, p);
    }
    refetch();
  };

  const ToggleSwitch = ({ enabled, onClick }) => (
    <span onClick={onClick} style={{ width: 36, height: 20, borderRadius: 10, background: enabled ? "#16a34a" : "#d1d5db", position: "relative", cursor: "pointer", display: "inline-block" }}>
      <span style={{ position: "absolute", top: 2, left: enabled ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 2px rgba(0,0,0,0.15)" }} />
    </span>
  );

  return (
    <div className="page-container">
      <div style={{ marginBottom: 20, paddingTop: 20 }}>
        <h1 className="page-title">Notifications</h1>
        <p className="page-subtitle">Configure notification preferences for each channel</p>
      </div>
      {categories.map((cat, catIdx) => (
        <div key={cat.name} className="card" style={{ padding: 20, marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>{cat.name}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 80px 80px", gap: 0, alignItems: "center" }}>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", fontWeight: 600, paddingBottom: 8 }}></div>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", fontWeight: 600, textAlign: "center", paddingBottom: 8 }}>Email</div>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", fontWeight: 600, textAlign: "center", paddingBottom: 8 }}>Push</div>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", fontWeight: 600, textAlign: "center", paddingBottom: 8 }}>WhatsApp</div>
            {cat.items.map((item, itemIdx) => (
              <React.Fragment key={item.label}>
                <div style={{ fontSize: 13, padding: "10px 0", borderTop: "1px solid #f0f0f0" }}>{item.label}</div>
                <div style={{ textAlign: "center", padding: "10px 0", borderTop: "1px solid #f0f0f0" }}><ToggleSwitch enabled={item.email} onClick={() => toggle(catIdx, itemIdx, "email")} /></div>
                <div style={{ textAlign: "center", padding: "10px 0", borderTop: "1px solid #f0f0f0" }}><ToggleSwitch enabled={item.push} onClick={() => toggle(catIdx, itemIdx, "push")} /></div>
                <div style={{ textAlign: "center", padding: "10px 0", borderTop: "1px solid #f0f0f0" }}><ToggleSwitch enabled={item.whatsapp} onClick={() => toggle(catIdx, itemIdx, "whatsapp")} /></div>
              </React.Fragment>
            ))}
          </div>
        </div>
      ))}
      <button className="btn-primary" onClick={handleSave}>Save Preferences</button>
    </div>
  );
}
