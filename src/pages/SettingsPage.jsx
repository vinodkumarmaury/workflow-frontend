import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchSettings, updateSettingsBulk, fetchUsers, updateUser, registerUser } from "../api";

const SECTIONS = ["General", "AI Settings", "Notifications", "Team Members", "Integrations", "Security"];

const DEFAULT_STATE = {
  general: { accountName: "", displayName: "", timezone: "Asia/Kolkata", language: "en", website: "" },
  ai: { defaultModel: "gpt-4o", temperature: 0.7, maxTokens: 2048, systemPrompt: "", fallbackMessage: "", enableConfidenceThreshold: true, confidenceThreshold: 0.75 },
  notifications: { emailOnEscalation: true, emailOnSlaBreach: true, emailOnNewTicket: false, webhookUrl: "", webhookOnResolve: true, webhookOnEscalate: true, slackWebhook: "" },
  integrations: { enableGoogleSheets: true, enableApiLibrary: true, enableWhatsapp: false, enableInstagram: false, enableLiveChat: true, enableMail: true },
  security: { sessionTimeout: 60, require2fa: false, allowedIps: "", auditLogs: true },
};

const TIMEZONES = ["Asia/Kolkata", "America/New_York", "America/Los_Angeles", "Europe/London", "Asia/Tokyo", "Australia/Sydney", "UTC"];
const LANGUAGES = [{ value: "en", label: "English" }, { value: "hi", label: "Hindi" }, { value: "es", label: "Spanish" }, { value: "fr", label: "French" }];
const MODELS = ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo", "claude-3-5-sonnet"];

function Toggle({ value, onChange }) {
  return (
    <button
      onClick={() => onChange(!value)}
      style={{
        width: 40, height: 22, borderRadius: 11, border: "none", cursor: "pointer", position: "relative",
        background: value ? "#4f46e5" : "#d1d5db", transition: "background 0.2s", padding: 0,
      }}
    >
      <span style={{
        position: "absolute", top: 3, left: value ? 21 : 3, width: 16, height: 16,
        borderRadius: "50%", background: "#fff", transition: "left 0.2s",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }} />
    </button>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="card" style={{ padding: "20px 24px", marginBottom: 20 }}>
      <h3 style={{ margin: "0 0 18px", fontSize: 15, fontWeight: 700, color: "#111827" }}>{title}</h3>
      {children}
    </div>
  );
}

function FormRow({ label, hint, children }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 16, alignItems: "flex-start", marginBottom: 16, paddingBottom: 16, borderBottom: "1px solid #f9fafb" }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>{label}</div>
        {hint && <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{hint}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("General");
  const [settings, setSettings] = useState(DEFAULT_STATE);
  const [saved, setSaved] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Agent");

  const { data: dbSettings, loading: loadingSettings } = useFetch(fetchSettings, [], []);
  const { data: dbMembers, loading: loadingMembers, refetch: refetchMembers } = useFetch(fetchUsers, [], []);
  const members = dbMembers || [];

  // Rebuild nested settings from flat DB records
  useEffect(() => {
    if (!dbSettings || dbSettings.length === 0) return;
    const merged = JSON.parse(JSON.stringify(DEFAULT_STATE));
    dbSettings.forEach((s) => {
      const cat = s.category;
      if (merged[cat] && s.key in merged[cat]) {
        merged[cat][s.key] = s.value;
      }
    });
    setSettings(merged);
  }, [dbSettings]);

  const setGeneral = (k, v) => setSettings((s) => ({ ...s, general: { ...s.general, [k]: v } }));
  const setAi = (k, v) => setSettings((s) => ({ ...s, ai: { ...s.ai, [k]: v } }));
  const setNotif = (k, v) => setSettings((s) => ({ ...s, notifications: { ...s.notifications, [k]: v } }));
  const setInteg = (k, v) => setSettings((s) => ({ ...s, integrations: { ...s.integrations, [k]: v } }));
  const setSecurity = (k, v) => setSettings((s) => ({ ...s, security: { ...s.security, [k]: v } }));

  const handleSave = async () => {
    // Flatten nested state into [{category, key, value}]
    const flat = [];
    Object.entries(settings).forEach(([cat, kvs]) => {
      Object.entries(kvs).forEach(([k, v]) => flat.push({ category: cat, key: k, value: v }));
    });
    await updateSettingsBulk(flat);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    await registerUser({ name: inviteEmail.split("@")[0], email: inviteEmail, role: inviteRole, password: "invited" });
    setInviteEmail("");
    refetchMembers();
  };

  if (loadingSettings) return <div className="page-container" style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>Loading…</div>;

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your workspace preferences, AI configuration, and team settings</p>
        </div>
        <button className="btn-primary" onClick={handleSave}>{saved ? "✓ Saved" : "Save Changes"}</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 24, alignItems: "flex-start" }}>
        {/* Sidebar nav */}
        <div className="card" style={{ padding: "8px 0", position: "sticky", top: 16 }}>
          {SECTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setActiveSection(s)}
              style={{
                display: "block", width: "100%", textAlign: "left", padding: "10px 16px", border: "none",
                cursor: "pointer", fontSize: 13, fontWeight: 500,
                color: activeSection === s ? "#4f46e5" : "#374151",
                background: activeSection === s ? "#eef2ff" : "none",
                borderLeft: activeSection === s ? "3px solid #4f46e5" : "3px solid transparent",
                transition: "all 0.15s",
              }}
            >{s}</button>
          ))}
        </div>

        {/* Main content */}
        <div>

          {/* GENERAL */}
          {activeSection === "General" && (
            <SectionCard title="General Settings">
              <FormRow label="Account Name" hint="Shown in the sidebar and reports">
                <input className="form-input" value={settings.general.accountName} onChange={(e) => setGeneral("accountName", e.target.value)} />
              </FormRow>
              <FormRow label="Display Name" hint="Public-facing name for your support team">
                <input className="form-input" value={settings.general.displayName} onChange={(e) => setGeneral("displayName", e.target.value)} />
              </FormRow>
              <FormRow label="Website URL">
                <input className="form-input" placeholder="https://..." value={settings.general.website} onChange={(e) => setGeneral("website", e.target.value)} />
              </FormRow>
              <FormRow label="Timezone">
                <select className="filter-select" style={{ width: "100%" }} value={settings.general.timezone} onChange={(e) => setGeneral("timezone", e.target.value)}>
                  {TIMEZONES.map((tz) => <option key={tz}>{tz}</option>)}
                </select>
              </FormRow>
              <FormRow label="Language">
                <select className="filter-select" style={{ width: "100%" }} value={settings.general.language} onChange={(e) => setGeneral("language", e.target.value)}>
                  {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </FormRow>
            </SectionCard>
          )}

          {/* AI SETTINGS */}
          {activeSection === "AI Settings" && (
            <SectionCard title="AI Configuration">
              <FormRow label="Default Model" hint="Model used for all AI workflows">
                <select className="filter-select" style={{ width: "100%" }} value={settings.ai.defaultModel} onChange={(e) => setAi("defaultModel", e.target.value)}>
                  {MODELS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </FormRow>
              <FormRow label="Temperature" hint={`Controls creativity — current: ${settings.ai.temperature}`}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <input type="range" min="0" max="1" step="0.05" value={settings.ai.temperature} onChange={(e) => setAi("temperature", parseFloat(e.target.value))} style={{ flex: 1, accentColor: "#4f46e5" }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#4f46e5", minWidth: 36 }}>{settings.ai.temperature}</span>
                </div>
              </FormRow>
              <FormRow label="Max Tokens" hint="Maximum tokens per response">
                <input className="form-input" type="number" min="256" max="8192" step="256" value={settings.ai.maxTokens} onChange={(e) => setAi("maxTokens", parseInt(e.target.value))} style={{ width: 120 }} />
              </FormRow>
              <FormRow label="System Prompt" hint="Default instruction for the AI agent">
                <textarea className="form-input" rows={4} value={settings.ai.systemPrompt} onChange={(e) => setAi("systemPrompt", e.target.value)} />
              </FormRow>
              <FormRow label="Fallback Message" hint="Shown when AI confidence is low">
                <textarea className="form-input" rows={2} value={settings.ai.fallbackMessage} onChange={(e) => setAi("fallbackMessage", e.target.value)} />
              </FormRow>
              <FormRow label="Confidence Threshold" hint="Escalate to human if AI confidence is below this">
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Toggle value={settings.ai.enableConfidenceThreshold} onChange={(v) => setAi("enableConfidenceThreshold", v)} />
                  {settings.ai.enableConfidenceThreshold && (
                    <input type="range" min="0.5" max="0.99" step="0.01" value={settings.ai.confidenceThreshold} onChange={(e) => setAi("confidenceThreshold", parseFloat(e.target.value))} style={{ width: 120, accentColor: "#4f46e5" }} />
                  )}
                  {settings.ai.enableConfidenceThreshold && (
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#4f46e5" }}>{Math.round(settings.ai.confidenceThreshold * 100)}%</span>
                  )}
                </div>
              </FormRow>
            </SectionCard>
          )}

          {/* NOTIFICATIONS */}
          {activeSection === "Notifications" && (
            <SectionCard title="Notification Settings">
              <FormRow label="Email on Escalation" hint="Send email when a ticket is escalated">
                <Toggle value={settings.notifications.emailOnEscalation} onChange={(v) => setNotif("emailOnEscalation", v)} />
              </FormRow>
              <FormRow label="Email on SLA Breach" hint="Notify when SLA deadline is approaching">
                <Toggle value={settings.notifications.emailOnSlaBreach} onChange={(v) => setNotif("emailOnSlaBreach", v)} />
              </FormRow>
              <FormRow label="Email on New Ticket" hint="Send email whenever a new ticket is created">
                <Toggle value={settings.notifications.emailOnNewTicket} onChange={(v) => setNotif("emailOnNewTicket", v)} />
              </FormRow>
              <FormRow label="Webhook URL" hint="POST payload to this URL on events">
                <input className="form-input" placeholder="https://hooks.example.com/..." value={settings.notifications.webhookUrl} onChange={(e) => setNotif("webhookUrl", e.target.value)} />
              </FormRow>
              {settings.notifications.webhookUrl && (
                <>
                  <FormRow label="Webhook on Resolve">
                    <Toggle value={settings.notifications.webhookOnResolve} onChange={(v) => setNotif("webhookOnResolve", v)} />
                  </FormRow>
                  <FormRow label="Webhook on Escalate">
                    <Toggle value={settings.notifications.webhookOnEscalate} onChange={(v) => setNotif("webhookOnEscalate", v)} />
                  </FormRow>
                </>
              )}
              <FormRow label="Slack Webhook" hint="Send notifications to a Slack channel">
                <input className="form-input" placeholder="https://hooks.slack.com/services/..." value={settings.notifications.slackWebhook} onChange={(e) => setNotif("slackWebhook", e.target.value)} />
              </FormRow>
            </SectionCard>
          )}

          {/* TEAM MEMBERS */}
          {activeSection === "Team Members" && (
            <SectionCard title="Team Members">
              {/* Invite row */}
              <div style={{ display: "flex", gap: 10, marginBottom: 20, padding: "14px 16px", background: "#f8fafc", borderRadius: 8 }}>
                <input className="form-input" placeholder="colleague@company.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} style={{ flex: 1 }} />
                <select className="filter-select" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} style={{ width: 120 }}>
                  {["Admin", "Agent", "Viewer"].map((r) => <option key={r}>{r}</option>)}
                </select>
                <button className="btn-primary" onClick={handleInvite} style={{ flexShrink: 0 }}>Invite</button>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                    {["Member", "Email", "Role", "Status", ""].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "6px 10px", color: "#6b7280", fontWeight: 600, fontSize: 12 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                      <td style={{ padding: "10px 10px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#4f46e5", color: "#fff", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{(m.name || "").slice(0, 2).toUpperCase()}</div>
                          <span style={{ fontWeight: 500 }}>{m.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 10px", color: "#6b7280" }}>{m.email}</td>
                      <td style={{ padding: "10px 10px" }}>
                        <select
                          className="filter-select"
                          value={m.role}
                          onChange={async (e) => { await updateUser(m._id, { role: e.target.value }); refetchMembers(); }}
                          style={{ fontSize: 12, padding: "3px 8px" }}
                        >
                          {["Admin", "Agent", "Viewer"].map((r) => <option key={r}>{r}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: "10px 10px" }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 8px",
                          background: m.status === "active" ? "#dcfce7" : "#fef3c7",
                          color: m.status === "active" ? "#16a34a" : "#92400e",
                        }}>{m.status || "active"}</span>
                      </td>
                      <td style={{ padding: "10px 10px", textAlign: "right" }}>
                        <button className="btn-link-danger" style={{ fontSize: 12 }} onClick={async () => { await updateUser(m._id, { status: "removed" }); refetchMembers(); }}>Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </SectionCard>
          )}

          {/* INTEGRATIONS */}
          {activeSection === "Integrations" && (
            <SectionCard title="Integration Toggles">
              {[
                { key: "enableGoogleSheets", label: "Google Sheets", desc: "Sync ticket data to Google Sheets" },
                { key: "enableApiLibrary", label: "API Library", desc: "Allow tasks to call external APIs" },
                { key: "enableWhatsapp", label: "WhatsApp", desc: "Accept tickets from WhatsApp" },
                { key: "enableInstagram", label: "Instagram", desc: "Accept tickets from Instagram DMs" },
                { key: "enableLiveChat", label: "Live Chat", desc: "Enable live chat widget on website" },
                { key: "enableMail", label: "Email", desc: "Accept tickets via email" },
              ].map(({ key, label, desc }) => (
                <FormRow key={key} label={label} hint={desc}>
                  <Toggle value={settings.integrations[key]} onChange={(v) => setInteg(key, v)} />
                </FormRow>
              ))}
            </SectionCard>
          )}

          {/* SECURITY */}
          {activeSection === "Security" && (
            <SectionCard title="Security Settings">
              <FormRow label="Session Timeout" hint="Minutes of inactivity before auto-logout">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input className="form-input" type="number" min="5" max="1440" value={settings.security.sessionTimeout} onChange={(e) => setSecurity("sessionTimeout", parseInt(e.target.value))} style={{ width: 100 }} />
                  <span style={{ fontSize: 12, color: "#6b7280" }}>minutes</span>
                </div>
              </FormRow>
              <FormRow label="Require 2FA" hint="Force two-factor authentication for all team members">
                <Toggle value={settings.security.require2fa} onChange={(v) => setSecurity("require2fa", v)} />
              </FormRow>
              <FormRow label="IP Allowlist" hint="Restrict access to specific IPs (comma-separated). Leave blank to allow all.">
                <textarea className="form-input" rows={2} placeholder="192.168.1.0/24, 10.0.0.1" value={settings.security.allowedIps} onChange={(e) => setSecurity("allowedIps", e.target.value)} />
              </FormRow>
              <FormRow label="Audit Logs" hint="Log all admin actions for compliance">
                <Toggle value={settings.security.auditLogs} onChange={(v) => setSecurity("auditLogs", v)} />
              </FormRow>
            </SectionCard>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", paddingBottom: 24 }}>
            <button className="btn-primary" onClick={handleSave}>{saved ? "✓ Saved!" : "Save Changes"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
