import React, { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/* Lucide-style icon component */
const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{typeof d === 'string' ? <path d={d} /> : d}</svg>
);

const ChevronIcon = ({ open }) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transition: "transform 0.2s", transform: open ? "rotate(90deg)" : "rotate(0deg)" }}>
    <path d="M9 18l6-6-6-6" />
  </svg>
);

/* Icons matching the original Angular app's Lucide icons */
const ICONS = {
  inbox: <Icon d={<><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></>} />,
  ticket: <Icon d={<><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></>} />,
  megaphone: <Icon d={<><path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></>} />,
  chartNoAxesCombined: <Icon d={<><path d="M12 16v5"/><path d="M16 14v7"/><path d="M20 10v11"/><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"/><path d="M4 18v3"/><path d="M8 14v7"/></>} />,
  workflow: <Icon d={<><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></>} />,
  plug: <Icon d={<><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></>} />,
  settings: <Icon d={<><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></>} />,
  database: <Icon d={<><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></>} />,
  shoppingBag: <Icon d={<><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></>} />,
  store: <Icon d={<><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></>} />,
  listTree: <Icon d={<><path d="M21 12h-8"/><path d="M21 6H8"/><path d="M21 18h-8"/><path d="M3 6v4c0 1.1.9 2 2 2h3"/><path d="M3 10v6c0 1.1.9 2 2 2h3"/></>} />,
  book: <Icon d={<><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></>} />,
  fileText: <Icon d={<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>} />,
  grid: <Icon d={<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/></>} />,
  channel: <Icon d={<><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>} />,
  users: <Icon d={<><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>} />,
  bell: <Icon d={<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></>} />,
};

/*
  7-section sidebar matching original Angular app:
  1) Inbox (All, Whatsapp, Instagram, Live Chat, Mails)
  2) Tickets
  3) Broadcasts (Events, Campaigns, Templates, Flows, Contacts, Segments, Logs)
  4) Insights (Overview, Tickets, Task Runs, Sales, CSAT, Issues Reported, Agent Activity, SLA, My overview)
  5) Workflow (Tasks, Data Library, Products, Businesses, Stores, Ticket Fields)
  6) Integrations (Channels, ECommerce, API Library, API Logs, Google Sheets)
  7) Settings (Teams, Accounts, Notifications, Settings)
*/
const NAV_SECTIONS = [
  {
    key: "inbox",
    label: "Inbox",
    icon: ICONS.inbox,
    expandable: true,
    items: [
      { to: "/inbox/all", label: "All" },
      { to: "/inbox/whatsapp", label: "Whatsapp" },
      { to: "/inbox/instagram", label: "Instagram" },
      { to: "/inbox/livechat", label: "Live Chat" },
      { to: "/inbox/mails", label: "Mails" },
    ],
  },
  {
    key: "tickets",
    label: "Tickets",
    icon: ICONS.ticket,
    expandable: false,
    items: [{ to: "/tickets", label: "Tickets" }],
  },
  {
    key: "broadcasts",
    label: "Broadcasts",
    icon: ICONS.megaphone,
    expandable: true,
    items: [
      { to: "/broadcasts/events", label: "Events" },
      { to: "/broadcasts/campaigns", label: "Campaigns" },
      { to: "/broadcasts/templates", label: "Templates" },
      { to: "/broadcasts/flows", label: "Flows" },
      { to: "/broadcasts/contacts", label: "Contacts" },
      { to: "/broadcasts/segments", label: "Segments" },
      { to: "/broadcasts/logs", label: "Logs" },
    ],
  },
  {
    key: "insights",
    label: "Insights",
    icon: ICONS.chartNoAxesCombined,
    expandable: true,
    items: [
      { to: "/overview", label: "Overview" },
      { to: "/insights/tickets", label: "Tickets" },
      { to: "/insights/task-runs", label: "Task Runs" },
      { to: "/insights/sales", label: "Sales" },
      { to: "/insights/csat", label: "CSAT" },
      { to: "/insights/issues", label: "Issues Reported" },
      { to: "/insights/agents", label: "Agent Activity" },
      { to: "/insights/sla", label: "SLA" },
      { to: "/insights/my-overview", label: "My overview" },
    ],
  },
  {
    key: "workflow",
    label: "Workflow",
    icon: ICONS.workflow,
    expandable: true,
    items: [
      { to: "/workflows", label: "Tasks" },
      { to: "/data-library", label: "Data Library" },
      { to: "/workflow/products", label: "Products" },
      { to: "/workflow/businesses", label: "Businesses" },
      { to: "/workflow/stores", label: "Stores" },
      { to: "/workflow/ticket-fields", label: "Ticket Fields" },
    ],
  },
  {
    key: "integrations",
    label: "Integrations",
    icon: ICONS.plug,
    expandable: true,
    items: [
      { to: "/channels", label: "Channels" },
      { to: "/ecommerce", label: "ECommerce" },
      { to: "/api-library", label: "API Library" },
      { to: "/api-playground", label: "API Playground" },
      { to: "/api-logs", label: "API Logs" },
      { to: "/google-sheets", label: "Google Sheets" },
    ],
  },
  {
    key: "settings",
    label: "Settings",
    icon: ICONS.settings,
    expandable: true,
    minRole: "manager",
    items: [
      { to: "/settings/teams", label: "Teams" },
      { to: "/settings/accounts", label: "Accounts" },
      { to: "/settings/notifications", label: "Notifications" },
      { to: "/settings", label: "Settings" },
    ],
  },
];

/* Agent status dot colors matching original */
const AGENT_STATUSES = [
  { key: "available", label: "Available", color: "#22c55e" },
  { key: "busy", label: "Busy", color: "#ef4444" },
  { key: "break", label: "On Break", color: "#eab308" },
  { key: "offline", label: "Offline", color: "#9ca3af" },
];

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState({ workflow: true, insights: true, integrations: true });
  const [agentStatus, setAgentStatus] = useState("available");
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasRole } = useAuth();

  const visibleSections = NAV_SECTIONS.filter((s) => !s.minRole || hasRole(s.minRole));

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isSectionActive = (section) => {
    return section.items.some((item) => !item.disabled && location.pathname.startsWith(item.to));
  };

  const currentStatus = AGENT_STATUSES.find((s) => s.key === agentStatus);

  return (
    <div className="app-container">
      <aside className={"sidebar" + (collapsed ? " collapsed" : "")} style={{ width: collapsed ? 55 : 185 }}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect width="24" height="24" rx="4" fill="#4f46e5"/>
              <path d="M7 8h10M7 12h6M7 16h8" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            {!collapsed && <span className="brand-text">Flowcall</span>}
          </div>
          <button className="collapse-btn" onClick={() => setCollapsed((c) => !c)} title={collapsed ? "Expand" : "Collapse"}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {collapsed ? <path d="M9 18l6-6-6-6"/> : <path d="M15 18l-6-6 6-6"/>}
            </svg>
          </button>
        </div>

        <div className="sidebar-sections">
          {visibleSections.map((section) => {
            const active = isSectionActive(section);
            const expanded = expandedSections[section.key];
            const singleItem = !section.expandable && section.items.length === 1;

            return (
              <div key={section.key} className="sidebar-section-group">
                {/* Section header - clickable to expand/collapse or navigate */}
                {singleItem ? (
                  <NavLink
                    to={section.items[0].disabled ? "#" : section.items[0].to}
                    className={({ isActive }) => "nav-link section-header-link" + (isActive ? " active" : "")}
                    onClick={section.items[0].disabled ? (e) => e.preventDefault() : undefined}
                    title={section.label}
                    style={section.items[0].disabled ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                  >
                    <span className="nav-icon">{section.icon}</span>
                    {!collapsed && <span className="nav-label">{section.label}</span>}
                  </NavLink>
                ) : (
                  <button
                    className={"nav-link section-header-link" + (active ? " active" : "")}
                    onClick={() => toggleSection(section.key)}
                    title={section.label}
                  >
                    <span className="nav-icon">{section.icon}</span>
                    {!collapsed && (
                      <>
                        <span className="nav-label">{section.label}</span>
                        <span style={{ marginLeft: "auto", paddingRight: 2 }}>
                          <ChevronIcon open={expanded} />
                        </span>
                      </>
                    )}
                  </button>
                )}

                {/* Child items */}
                {section.expandable && !collapsed && expanded && (
                  <nav className="sidebar-nav sidebar-nav-children">
                    {section.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.disabled ? "#" : item.to}
                        className={({ isActive }) =>
                          "nav-link nav-link-child" + (isActive && !item.disabled ? " active" : "")
                        }
                        onClick={item.disabled ? (e) => e.preventDefault() : undefined}
                        title={item.label}
                        style={item.disabled ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                      >
                        <span className="nav-label">{item.label}</span>
                      </NavLink>
                    ))}
                  </nav>
                )}
              </div>
            );
          })}
        </div>

        {/* Agent status + footer */}
        <div className="sidebar-footer">
          {!collapsed ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {/* User info */}
              {user && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 4px", marginBottom: 4 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#4f46e5", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                    {(user.name || "U").charAt(0).toUpperCase()}
                  </div>
                  <div style={{ overflow: "hidden" }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#1e293b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                    <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "capitalize" }}>{user.role}</div>
                  </div>
                </div>
              )}
              <div className="agent-status-wrap">
              <div className="agent-status-btn" onClick={() => setShowStatusMenu(!showStatusMenu)}>
                <span className="agent-status-dot" style={{ background: currentStatus.color }} />
                <span className="agent-status-label">{currentStatus.label}</span>
                <ChevronIcon open={showStatusMenu} />
              </div>
              {showStatusMenu && (
                <div className="agent-status-menu">
                  {AGENT_STATUSES.map((s) => (
                    <button
                      key={s.key}
                      className={"agent-status-option" + (agentStatus === s.key ? " selected" : "")}
                      onClick={() => { setAgentStatus(s.key); setShowStatusMenu(false); }}
                    >
                      <span className="agent-status-dot" style={{ background: s.color }} />
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
              {/* Logout */}
              <button
                onClick={() => { logout(); navigate("/login"); }}
                style={{ width: "100%", padding: "7px 0", background: "transparent", border: "1px solid #e2e8f0", borderRadius: 6, color: "#64748b", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Sign out
              </button>
            </div>
          ) : (
            <span className="agent-status-dot" style={{ background: currentStatus.color, margin: "0 auto", display: "block", width: 8, height: 8, borderRadius: "50%" }} />
          )}
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
