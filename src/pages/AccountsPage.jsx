import React, { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchAccount, updateAccount } from "../api";

export default function AccountsPage() {
  const { data: account, loading, refetch } = useFetch(fetchAccount, [], {});
  const [profile, setProfile] = useState(null);

  // Sync fetched account data into local state for editing
  React.useEffect(() => {
    if (account && !profile) setProfile(account);
  }, [account]);

  const handleChange = (key, value) => setProfile((p) => ({ ...p, [key]: value }));

  const handleSave = async () => {
    if (!profile) return;
    await updateAccount(profile);
    refetch();
  };

  const USAGE = [
    { label: "Agents", used: account?.agentsUsed || 0, limit: account?.agentsLimit || 10 },
    { label: "Monthly Conversations", used: account?.conversationsUsed || 0, limit: account?.conversationsLimit || 10000 },
    { label: "WhatsApp Templates", used: account?.whatsappTemplatesUsed || 0, limit: account?.whatsappTemplatesLimit || 25 },
    { label: "Workflows", used: account?.workflowsUsed || 0, limit: account?.workflowsLimit || 20 },
  ];

  if (loading || !profile) return <div className="page-container" style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>Loading…</div>;

  return (
    <div className="page-container">
      <div style={{ marginBottom: 20, paddingTop: 20 }}>
        <h1 className="page-title">Account Settings</h1>
        <p className="page-subtitle">Manage your organization profile and billing</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>Organization Profile</h3>
          {[
            { label: "Organization Name", key: "orgName", type: "text" },
            { label: "Email", key: "email", type: "email" },
            { label: "Phone", key: "phone", type: "tel" },
          ].map((f) => (
            <div key={f.key} style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "rgba(0,0,0,0.55)", marginBottom: 4 }}>{f.label}</label>
              <input className="search-input" type={f.type} value={profile[f.key]} onChange={(e) => handleChange(f.key, e.target.value)} style={{ width: "100%" }} />
            </div>
          ))}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "rgba(0,0,0,0.55)", marginBottom: 4 }}>Timezone</label>
            <select className="filter-select" value={profile.timezone} onChange={(e) => handleChange("timezone", e.target.value)} style={{ width: "100%" }}>
              <option>Asia/Kolkata</option><option>America/New_York</option><option>Europe/London</option><option>Asia/Dubai</option>
            </select>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 500, color: "rgba(0,0,0,0.55)", marginBottom: 4 }}>Language</label>
            <select className="filter-select" value={profile.language} onChange={(e) => handleChange("language", e.target.value)} style={{ width: "100%" }}>
              <option>English</option><option>Hindi</option><option>Tamil</option><option>Marathi</option>
            </select>
          </div>
          <button className="btn-primary" style={{ marginTop: 8 }} onClick={handleSave}>Save Changes</button>
        </div>
        <div>
          <div className="card" style={{ padding: 24, marginBottom: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Plan & Billing</h3>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", background: "#f0fdf4", borderRadius: 8, marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#16a34a" }}>{profile.plan}</div>
                <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>{profile.billing} billing</div>
              </div>
              <button className="btn-outlined-sm">Upgrade</button>
            </div>
            <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>Next billing date: April 1, 2026</div>
          </div>
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Usage</h3>
            {USAGE.map((u) => (
              <div key={u.label} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{u.label}</span>
                  <span style={{ color: "rgba(0,0,0,0.45)" }}>{u.used.toLocaleString()} / {u.limit.toLocaleString()}</span>
                </div>
                <div style={{ height: 6, background: "#f3f4f6", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ width: (u.used / u.limit * 100) + "%", height: "100%", background: u.used / u.limit > 0.8 ? "#dc2626" : u.used / u.limit > 0.6 ? "#d97706" : "#16a34a", borderRadius: 3 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
