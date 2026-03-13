import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { fetchTasks, createTask, updateTask, deleteTask } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";
import ChatWindow from "../components/ChatWindow";

/* ─── SVG icon helpers ───────────────────────────────────── */
const PlusIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const SearchIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>;
const CloseIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>;
const DotsIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/></svg>;
const SendIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;

/* ─── Tag filter multi-select panel ─────────────────────── */
function TagFilter({ allTags, selected, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const toggle = (tag) => onChange(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag]);

  const label = selected.length === 0 ? "Filter by tags" : selected.length <= 2 ? selected.join(", ") : `${selected[0]}, ${selected[1]} +${selected.length - 2}`;

  return (
    <div className="tag-filter-wrapper" ref={ref} style={{ minWidth: 150 }}>
      <button className={`tag-filter-btn${open ? " active" : ""}`} onClick={() => setOpen(!open)}>{label}</button>
      {open && (
        <div className="tag-filter-panel">
          {allTags.length === 0 && <div style={{ padding: "8px 12px", color: "rgba(0,0,0,0.45)", fontSize: 13 }}>No tags</div>}
          {allTags.map((tag) => (
            <label key={tag} className="tag-filter-option"><input type="checkbox" checked={selected.includes(tag)} onChange={() => toggle(tag)} />{tag}</label>
          ))}
          {selected.length > 0 && (
            <div style={{ borderTop: "1px solid #f0f0f0", padding: "4px 8px" }}>
              <button className="btn-link" style={{ fontSize: 12 }} onClick={() => onChange([])}>Clear all</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   VISUALIZATION DRAWER — DAG graph with bezier edges
   Auto-detects horizontal or vertical direction based on shape.
   ═══════════════════════════════════════════════════════════ */
function VisualizationDrawer({ task, allTasks, onClose }) {
  const [hoveredNode, setHoveredNode] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [focusedIds, setFocusedIds] = useState(new Set());
  const [tooltip, setTooltip] = useState(null);
  const [direction, setDirection] = useState("horizontal");

  if (!task) return null;

  const workflows = allTasks || [task];
  const nodeWidth = 220, nodeHeight = 90, padding = 80;

  /* ── Build edges from transitions ── */
  const edgesRaw = [];
  const wfIdSet = new Set(workflows.map(w => w._id));
  workflows.forEach(w => {
    (w.objectives || []).forEach(obj => {
      (obj.transitions || []).forEach(tr => {
        const targetId = tr.targetTaskId;
        if (targetId && wfIdSet.has(targetId)) {
          edgesRaw.push({ from: w._id, to: targetId,
            fromName: obj.name || w.name,
            condition: tr.condition?.value ? `${tr.condition.operator} "${tr.condition.value}"` : "",
            toName: workflows.find(t => t._id === targetId)?.name || targetId });
        }
      });
    });
    (w.transitions || []).forEach(tr => {
      const targetId = tr.toWorkflow;
      if (targetId && wfIdSet.has(targetId)) {
        edgesRaw.push({ from: w._id, to: targetId,
          fromName: tr.fromObjective || w.name, condition: "",
          toName: workflows.find(t => t._id === targetId)?.name || targetId });
      }
    });
  });

  /* ── DAG layout: topological layering ── */
  const childMap = {};
  const parentCnt = {};
  workflows.forEach(w => { childMap[w._id] = []; parentCnt[w._id] = 0; });
  edgesRaw.forEach(e => {
    childMap[e.from].push(e.to);
    parentCnt[e.to] = (parentCnt[e.to] || 0) + 1;
  });

  const layer = {};
  const q = workflows.filter(w => (parentCnt[w._id] || 0) === 0).map(w => w._id);
  if (q.length === 0 && workflows.length > 0) q.push(workflows[0]._id);
  const seen = new Set(q);
  q.forEach(id => { layer[id] = 0; });
  let qi = 0;
  while (qi < q.length) {
    const cur = q[qi++];
    (childMap[cur] || []).forEach(cid => {
      layer[cid] = Math.max(layer[cid] || 0, (layer[cur] || 0) + 1);
      parentCnt[cid]--;
      if (parentCnt[cid] <= 0 && !seen.has(cid)) { seen.add(cid); q.push(cid); }
    });
  }
  workflows.forEach((w, i) => { if (layer[w._id] === undefined) layer[w._id] = i; });

  const maxLayer = Math.max(0, ...Object.values(layer));
  const layerBuckets = Array.from({ length: maxLayer + 1 }, () => []);
  workflows.forEach(w => layerBuckets[layer[w._id]].push(w._id));

  const slot = {};
  layerBuckets.forEach(bucket => {
    bucket.forEach((id, j) => { slot[id] = j - (bucket.length - 1) / 2; });
  });
  const minSlot = Math.min(0, ...Object.values(slot));
  Object.keys(slot).forEach(id => { slot[id] -= minSlot; });

  const hSpacing = direction === "horizontal" ? 140 : 100;
  const vSpacing = direction === "horizontal" ? 120 : 140;

  const nodes = workflows.map(w => {
    const l = layer[w._id] || 0;
    const s = slot[w._id] || 0;
    return {
      id: w._id, name: w.name, disabled: w.disabled,
      enableOnlyOnTrigger: w.enableOnlyOnTrigger, autoResolveTicket: w.autoResolveTicket,
      x: direction === "horizontal" ? padding + l * (nodeWidth + hSpacing) : padding + s * (nodeWidth + hSpacing),
      y: direction === "horizontal" ? padding + s * (nodeHeight + vSpacing) : padding + l * (nodeHeight + vSpacing),
    };
  });

  const edges = edgesRaw;
  const nodeMap = Object.fromEntries(nodes.map(n => [n.id, n]));

  const maxX = Math.max(...nodes.map(n => n.x)) + nodeWidth + padding;
  const maxY = Math.max(...nodes.map(n => n.y)) + nodeHeight + padding;
  const svgWidth = Math.max(maxX, 400);
  const svgHeight = Math.max(maxY, 300);

  // Connected nodes for hover highlighting
  const connectedTo = (nodeId) => {
    const linked = new Set([nodeId]);
    edges.forEach(e => { if (e.from === nodeId) linked.add(e.to); if (e.to === nodeId) linked.add(e.from); });
    return linked;
  };

  const getNodeOpacity = (nodeId) => {
    if (focusedIds.size > 0) return focusedIds.has(nodeId) ? 1 : 0.12;
    if (!hoveredNode) return 1;
    return connectedTo(hoveredNode).has(nodeId) ? 1 : 0.12;
  };

  const getEdgeOpacity = (edge) => {
    if (focusedIds.size > 0) return (focusedIds.has(edge.from) || focusedIds.has(edge.to)) ? 1 : 0.12;
    if (hoveredEdge === edge) return 1;
    if (!hoveredNode && !hoveredEdge) return 0.6;
    if (hoveredNode) return (edge.from === hoveredNode || edge.to === hoveredNode) ? 1 : 0.12;
    return 0.12;
  };

  const toggleFocus = (nodeId) => {
    setFocusedIds(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId); else next.add(nodeId);
      return next;
    });
  };

  const getNodeTags = (node) => {
    const tags = [];
    if (node.enableOnlyOnTrigger) tags.push({ label: "Trigger Only", color: "#7c3aed" });
    if (node.autoResolveTicket === false) tags.push({ label: "Needs Agent", color: "#ea580c" });
    if (focusedIds.has(node.id)) tags.push({ label: "Focused", color: "#2563eb" });
    return tags;
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div className="ant-drawer" style={{ zIndex: 1100 }}>
        <div className="ant-drawer-content-wrapper" style={{ width: "80vw" }}>
          <div className="ant-drawer-header">
            <span className="ant-drawer-title">Workflow Visualization — {task.name}</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {/* Direction toggle */}
              <div style={{ display: "flex", gap: 4, background: "#f3f4f6", borderRadius: 6, padding: 2 }}>
                {[{ val: "horizontal", lbl: "→ Horizontal" }, { val: "vertical", lbl: "↓ Vertical" }].map(({ val, lbl }) => (
                  <button key={val} onClick={() => setDirection(val)}
                    style={{ fontSize: 11, padding: "3px 10px", border: "none", borderRadius: 4, cursor: "pointer",
                      background: direction === val ? "#fff" : "transparent", color: direction === val ? "#4f46e5" : "#6b7280",
                      fontWeight: direction === val ? 600 : 400, boxShadow: direction === val ? "0 1px 2px rgba(0,0,0,0.08)" : "none" }}>
                    {lbl}
                  </button>
                ))}
              </div>
              {focusedIds.size > 0 && (
                <button className="btn-secondary" onClick={() => setFocusedIds(new Set())} style={{ fontSize: 12 }}>
                  Clear Focus ({focusedIds.size})
                </button>
              )}
              <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
            </div>
          </div>
          <div className="ant-drawer-body" style={{ padding: 0, overflow: "auto", position: "relative" }}>
            {/* Edge tooltip */}
            {tooltip && (
              <div style={{
                position: "absolute", left: tooltip.x, top: tooltip.y, zIndex: 10,
                background: "#1f2937", color: "#fff", borderRadius: 6, padding: "8px 12px",
                fontSize: 12, lineHeight: 1.5, pointerEvents: "none", transform: "translate(-50%, -100%)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)", whiteSpace: "nowrap",
              }}>
                <div><strong>From:</strong> {tooltip.fromName}</div>
                {tooltip.condition && <div><strong>Condition:</strong> {tooltip.condition}</div>}
                <div><strong>To:</strong> {tooltip.toName}</div>
              </div>
            )}

            <svg width={Math.max(svgWidth, 400)} height={Math.max(svgHeight, 300)} style={{ display: "block" }}>
              <defs>
                <marker id="gArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                  <path d="M0,0 L0,8 L8,4 z" fill="#94a3b8" />
                </marker>
              </defs>

              {/* Edges — direction-aware cubic bezier */}
              {edges.map((edge, i) => {
                const from = nodeMap[edge.from];
                const to = nodeMap[edge.to];
                if (!from || !to) return null;
                let x1, y1, x2, y2, d;
                if (direction === "horizontal") {
                  x1 = from.x + nodeWidth; y1 = from.y + nodeHeight / 2;
                  x2 = to.x; y2 = to.y + nodeHeight / 2;
                  const mx = (x1 + x2) / 2;
                  d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
                } else {
                  x1 = from.x + nodeWidth / 2; y1 = from.y + nodeHeight;
                  x2 = to.x + nodeWidth / 2; y2 = to.y;
                  const my = (y1 + y2) / 2;
                  d = `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
                }
                const opacity = getEdgeOpacity(edge);
                return (
                  <path key={i} d={d} fill="none" stroke="#94a3b8" strokeWidth="2"
                    markerEnd="url(#gArrow)" opacity={opacity}
                    style={{ transition: "opacity 0.2s", cursor: "pointer" }}
                    onMouseEnter={(e) => { setHoveredEdge(edge); setTooltip({ x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY - 10, ...edge }); }}
                    onMouseMove={(e) => setTooltip(t => t ? { ...t, x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY - 10 } : null)}
                    onMouseLeave={() => { setHoveredEdge(null); setTooltip(null); }}
                  />
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const opacity = getNodeOpacity(node.id);
                const tags = getNodeTags(node);
                const incoming = edges.filter(e => e.to === node.id).length;
                const outgoing = edges.filter(e => e.from === node.id).length;
                return (
                  <g key={node.id} opacity={opacity} style={{ transition: "opacity 0.2s", cursor: "pointer" }}
                    onMouseEnter={() => setHoveredNode(node.id)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => toggleFocus(node.id)}
                  >
                    <rect x={node.x} y={node.y} width={nodeWidth} height={nodeHeight} rx={8}
                      fill={node.disabled ? "#f9fafb" : "#fff"}
                      stroke={focusedIds.has(node.id) ? "#2563eb" : hoveredNode === node.id ? "#6366f1" : "#e2e8f0"}
                      strokeWidth={focusedIds.has(node.id) ? 2 : 1.5}
                    />
                    <text x={node.x + nodeWidth / 2} y={node.y + 28} textAnchor="middle"
                      fontSize="13" fill={node.disabled ? "#9ca3af" : "#111"} fontWeight="600" fontFamily="Poppins,sans-serif">
                      {node.name?.length > 22 ? node.name.slice(0, 22) + "…" : node.name}
                    </text>
                    {node.disabled && (
                      <text x={node.x + nodeWidth / 2} y={node.y + 44} textAnchor="middle"
                        fontSize="10" fill="#ef4444" fontFamily="Poppins,sans-serif">(disabled)</text>
                    )}
                    {/* Edge counts */}
                    <text x={node.x + nodeWidth / 2} y={node.y + (node.disabled ? 58 : 48)} textAnchor="middle"
                      fontSize="10" fill="#9ca3af" fontFamily="Poppins,sans-serif">
                      {incoming > 0 ? `${incoming} in` : ""}{incoming > 0 && outgoing > 0 ? " · " : ""}{outgoing > 0 ? `${outgoing} out` : ""}
                    </text>
                    {/* Tags */}
                    {tags.map((tag, ti) => (
                      <g key={ti}>
                        <rect x={node.x + 6 + ti * 90} y={node.y + nodeHeight - 18} width={80} height={16} rx={4} fill={tag.color + "18"} stroke={tag.color + "40"} strokeWidth="0.5" />
                        <text x={node.x + 6 + ti * 90 + 40} y={node.y + nodeHeight - 6} textAnchor="middle" fontSize="9" fill={tag.color} fontWeight="500" fontFamily="Poppins,sans-serif">{tag.label}</text>
                      </g>
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   TASK RUNS DRAWER (60vw) — Matching WorkflowRunDetailComponent
   ═══════════════════════════════════════════════════════════ */
function TaskRunsDrawer({ task, onClose }) {
  const mockRuns = [
    { id: "RUN_001", status: "completed", startedAt: new Date(Date.now() - 3600000).toISOString(), completedAt: new Date(Date.now() - 3560000).toISOString(), customer: { name: "John Doe", email: "john@test.com", phone: "+1234567890" }, summary: "Order status inquiry resolved", objectiveOutput: { order_id: "ORD-12345", order_status: "delivered" } },
    { id: "RUN_002", status: "failed", startedAt: new Date(Date.now() - 7200000).toISOString(), completedAt: new Date(Date.now() - 7160000).toISOString(), customer: { name: "Jane Smith", phone: "+0987654321" }, summary: "Timeout during processing", objectiveOutput: {} },
    { id: "RUN_003", status: "completed", startedAt: new Date(Date.now() - 86400000).toISOString(), completedAt: new Date(Date.now() - 86300000).toISOString(), customer: { name: "Bob Wilson", email: "bob@test.com" }, summary: "Return request processed", objectiveOutput: { return_reason: "defective", refund_amount: "$25.00" } },
  ];
  const statusColors = { completed: { bg: "#dcfce7", fg: "#16a34a" }, failed: { bg: "#fee2e2", fg: "#dc2626" }, running: { bg: "#dbeafe", fg: "#2563eb" } };
  const fmtDate = (iso) => iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
  const runsBodyRef = useRef(null);

  const onRunsDrawerWheel = (e) => {
    const b = runsBodyRef.current;
    if (!b) return;
    b.scrollTop += e.deltaY;
    e.preventDefault();
  };

  return (
    <>
      <div className="ant-drawer-mask" onClick={onClose} />
      <div className="ant-drawer" style={{ zIndex: 1100 }} onWheel={onRunsDrawerWheel}>
        <div className="ant-drawer-content-wrapper" style={{ width: "60vw" }}>
          <div className="ant-drawer-header">
            <span className="ant-drawer-title">Task Runs — {task?.name}</span>
            <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
          </div>
          <div className="ant-drawer-body" ref={runsBodyRef} style={{ padding: 24, overflowY: "auto" }}>
            <div style={{ display: "grid", gap: 16 }}>
              {mockRuns.map((run, idx) => {
                const sc = statusColors[run.status] || statusColors.completed;
                return (
                  <div key={run.id} style={{ border: "1px solid #f0f0f0", borderRadius: 8, padding: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>#{idx + 1}</span>
                        <span style={{ fontSize: 12, fontFamily: "monospace", color: "#6b7280" }}>{run.id}</span>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 500, padding: "2px 10px", borderRadius: 12, background: sc.bg, color: sc.fg }}>{run.status}</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px", fontSize: 13 }}>
                      <div><span style={{ color: "#9ca3af" }}>Started:</span> {fmtDate(run.startedAt)}</div>
                      <div><span style={{ color: "#9ca3af" }}>Completed:</span> {fmtDate(run.completedAt)}</div>
                      {run.customer && (
                        <>
                          <div><span style={{ color: "#9ca3af" }}>Customer:</span> {run.customer.name || "—"}</div>
                          <div><span style={{ color: "#9ca3af" }}>Contact:</span> {run.customer.email || run.customer.phone || "—"}</div>
                        </>
                      )}
                    </div>
                    {run.summary && <div style={{ marginTop: 8, fontSize: 13, color: "#374151" }}><span style={{ color: "#9ca3af" }}>Summary:</span> {run.summary}</div>}
                    {run.objectiveOutput && Object.keys(run.objectiveOutput).length > 0 && (
                      <div style={{ marginTop: 8, padding: "8px 12px", background: "#f8fafc", borderRadius: 6, fontSize: 12 }}>
                        <div style={{ fontWeight: 600, marginBottom: 4, color: "#6b7280" }}>Objective Output</div>
                        {Object.entries(run.objectiveOutput).map(([k, v]) => (
                          <div key={k} style={{ display: "flex", gap: 8 }}>
                            <span style={{ color: "#9ca3af", minWidth: 100 }}>{k}:</span>
                            <span style={{ color: "#374151" }}>{String(v)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   TEST AGENT DRAWER — True fullscreen overlay with Activity Timeline + Chat
   ═══════════════════════════════════════════════════════════ */
function TestAgentDrawer({ task, allTasks, onClose, onOpenVisualize }) {
  const [selectedTaskId, setSelectedTaskId] = useState(task?._id || "");
  const selectedTask = (allTasks || []).find((t) => t._id === selectedTaskId) || task;

  const isDamagedTemplate = (t) =>
    t?.templateId === "DAMAGED_PRODUCT_ORDER" ||
    (Array.isArray(t?.taskTags) && t.taskTags.includes("damaged-product")) ||
    /damaged\s+product/i.test(t?.name || "");

  /* Activity timeline state */
  const [stages, setStages] = useState([]);
  const [collapsedNodes, setCollapsedNodes] = useState({});

  const groupedStages = useMemo(() => {
    const map = new Map();
    stages.forEach((s) => {
      const node = s.details?.node || "__global";
      if (!map.has(node)) map.set(node, []);
      map.get(node).push(s);
    });
    return Array.from(map.entries()).map(([node, items]) => ({ node, items }));
  }, [stages]);

  const toggleNodeCollapse = (node) => setCollapsedNodes((prev) => ({ ...prev, [node]: !prev[node] }));
  const [connectionStatus, setConnectionStatus] = useState("connected");

  /* Chat control */
  const [chatKey, setChatKey] = useState(0);

  /* Chat state */
  const [messages, setMessages] = useState([
    { role: "assistant", text: selectedTask ? `Hi! I'm ready to test the "${selectedTask.name}" workflow. How can I help?` : "Hello!" }
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [saveResult, setSaveResult] = useState(false);
  const [useNewApproach, setUseNewApproach] = useState(false);
  const [suggestions, setSuggestions] = useState(["Hello", "I need help", "What can you do?"]);
  const endRef = useRef(null);
  const timelineRef = useRef(null);
  const leftPanelRef = useRef(null);
  const chatBodyRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { timelineRef.current?.scrollTo({ top: timelineRef.current.scrollHeight, behavior: "smooth" }); }, [stages]);

  const onOverlayWheel = (e) => {
    const left = leftPanelRef.current;
    const chat = chatBodyRef.current;
    if (!left || !chat) return;
    try {
      const rect = left.getBoundingClientRect();
      if (e.clientX <= rect.right) {
        if (timelineRef.current) timelineRef.current.scrollTop += e.deltaY;
      } else {
        chat.scrollTop += e.deltaY;
      }
      e.preventDefault();
    } catch (err) {
      // ignore
    }
  };

  /* Handle task switch */
  const handleTaskSwitch = (id) => {
    setSelectedTaskId(id);
    const t = (allTasks || []).find((x) => x._id === id);
    setMessages([{ role: "assistant", text: t ? `Hi! I'm ready to test the "${t.name}" workflow. How can I help?` : "Hello!" }]);
    setStages([]);
    setSuggestions(["Hello", "I need help", "What can you do?"]);
  };

  const statusColors = { connected: "#22c55e", reconnecting: "#f59e0b", disconnected: "#f43f5e" };

  /* Generate smart suggestions based on conversation */
  const generateSuggestions = (lastBotMsg, taskObj) => {
    const base = [];
    if (taskObj?.objectives?.length > 0) {
      taskObj.objectives.forEach((obj) => {
        if (obj.askUser?.options?.length > 0) obj.askUser.options.forEach((opt) => base.push(opt));
        if (obj.name) base.push(obj.name);
      });
    }
    if (lastBotMsg) {
      const lower = lastBotMsg.toLowerCase();
      if (lower.includes("order") || lower.includes("tracking")) base.push("ORD1001", "Check order status", "Where is my order?");
      if (lower.includes("product") || lower.includes("damage") || lower.includes("return")) base.push("Product is damaged", "I want a replacement", "Request refund");
      if (lower.includes("help") || lower.includes("assist")) base.push("I have a complaint", "Track my order", "Billing issue");
      if (lower.includes("phone") || lower.includes("number")) base.push("+1234567890");
      if (lower.includes("detail") || lower.includes("specify")) base.push("share detail of prod...");
    }
    if (base.length === 0) base.push("Hello", "I need help", "What can you do?", "Track order");
    base.push("exit");
    return [...new Set(base)].slice(0, 8);
  };

  /* Simulate stage-based processing */
  const simulateStages = (userMsg, callback) => {
    const ts = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true });

    // Helper to map stage name to workflow objective
    const getObjectiveForStage = (stageName) => {
      return STEP_LABELS.find((step) => step.label === stageName)?.label || "Unknown Objective";
    };

    // Stage 1: Analyzing Customer Intent
    const s1 = {
      id: Date.now(),
      name: "Analyzing Customer Intent",
      status: "running",
      duration: null,
      details: { objective: getObjectiveForStage("Analyzing Customer Intent") },
      expanded: true,
      timestamp: ts(),
    };
    setStages((prev) => [...prev, s1]);

    setTimeout(() => {
      const intent = userMsg.toLowerCase().includes("order") ? "Order Inquiry"
        : userMsg.toLowerCase().includes("return") || userMsg.toLowerCase().includes("damage") ? "Return / Replacement"
        : userMsg.toLowerCase().includes("help") ? "General Assistance" : `User asked to ${userMsg.slice(0, 50)}`;
      const lang = /[\u0900-\u097F]/.test(userMsg) ? "Hindi" : "English Latin";
      s1.status = "success"; s1.duration = 2500 + Math.floor(Math.random() * 1000);
      s1.details = { ...s1.details, intent, language: lang };
      setStages((prev) => prev.map((s) => (s.id === s1.id ? { ...s1 } : s)));
    }, 800);

    // Stage 2: Collecting Information
    setTimeout(() => {
      const s2 = {
        id: Date.now() + 1,
        name: "Collecting Information",
        status: "running",
        duration: null,
        details: { objective: getObjectiveForStage("Collecting Information") },
        expanded: true,
        timestamp: ts(),
      };
      setStages((prev) => [...prev, s2]);
      setTimeout(() => {
        const n = selectedTask?.objectives?.length || 0;
        s2.status = "success"; s2.duration = 800 + Math.floor(Math.random() * 500);
        s2.details = { ...s2.details, gathered: `${Math.min(1, n)}/${n}`, note: "details gathered" };
        setStages((prev) => prev.map((s) => (s.id === s2.id ? { ...s2 } : s)));
      }, 600);
    }, 1200);

    // Stage 3: Crafting Response
    setTimeout(() => {
      const s3 = {
        id: Date.now() + 2,
        name: "Crafting Response",
        status: "running",
        duration: null,
        details: { objective: getObjectiveForStage("Crafting Response") },
        expanded: true,
        timestamp: ts(),
      };
      setStages((prev) => [...prev, s3]);
      setTimeout(() => {
        s3.status = "success"; s3.duration = 1500 + Math.floor(Math.random() * 1000);
        s3.details = { ...s3.details, source: "Get Data From Knowledge Base", response: `Could you please specify which product you would like details about? This will help me provide the exact information you need.` };
        setStages((prev) => prev.map((s) => (s.id === s3.id ? { ...s3 } : s)));
      }, 500);
    }, 2000);

    // Stage 4: Customer Context
    setTimeout(() => {
      const s4 = {
        id: Date.now() + 3,
        name: "Customer Context",
        status: "running",
        duration: null,
        details: { objective: getObjectiveForStage("Customer Context") },
        expanded: true,
        subStage: "Summarizing Conversation",
        timestamp: ts(),
      };
      setStages((prev) => [...prev, s4]);
      setTimeout(() => {
        s4.status = "success"; s4.duration = 400 + Math.floor(Math.random() * 200);
        s4.details = { ...s4.details, summary: `The user requested details about a product. No specific product or further details were provided in the last exchange.` };
        setStages((prev) => prev.map((s) => (s.id === s4.id ? { ...s4 } : s)));
        callback();
      }, 400);
    }, 2800);
  };

  const send = async (text) => {
    const userMsg = (text || input).trim();
    if (!userMsg || thinking) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: userMsg, time: new Date() }]);
    setThinking(true);

    // Add compact user input event in timeline, attach to last known flow node to correlate with workflow
    setStages((prev) => {
      const lastNodeStage = [...prev].reverse().find(s => s.details && s.details.node);
      const node = lastNodeStage?.details?.node || '__global';
      const short = userMsg.length > 80 ? userMsg.slice(0, 77) + '…' : userMsg;
      return [...prev, {
        id: Date.now() - 1,
        name: 'User input',
        status: 'message',
        duration: null,
        details: { node, userTextPreview: short },
        expanded: false,
        timestamp: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }),
      }];
    });

    simulateStages(userMsg, () => {
      const reply = selectedTask
        ? `Could you please specify which product you would like details about? This will help me provide the exact information you need.`
        : `(Test) Received: "${userMsg}". In production this invokes the agent.`;
      setMessages((m) => [...m, { role: "assistant", text: reply, time: new Date() }]);
      setSuggestions(generateSuggestions(reply, selectedTask));
      setThinking(false);
    });
  };

  const clearTimeline = () => setStages([]);

  const toggleStageExpand = (stageId) => {
    setStages((prev) => prev.map((s) => (s.id === stageId ? { ...s, expanded: !s.expanded } : s)));
  };

  const fmtDuration = (ms) => ms != null ? `${ms}ms` : "…";
  const fmtMsgTime = (d) => d ? new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }) : "";

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      zIndex: 9999,
      background: "#fff",
      display: "flex",
      flexDirection: "column",
      /* keep root fixed; inner panels will handle their own scrolling */
      overflow: "hidden",
    }} onWheel={onOverlayWheel}>
      {/* ═══ Close button — top-right ═══ */}
      <button
        onClick={onClose}
        title="Close"
        style={{
          position: "absolute", top: 14, right: 18, zIndex: 10,
          width: 32, height: 32, borderRadius: "50%", border: "1px solid #e5e7eb",
          background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
          transition: "background 0.15s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#f3f4f6"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "#fff"; }}
      >
        <CloseIcon />
      </button>

      {/* ═══ Body — two panels ═══ */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* ──────── LEFT: Task Info + Activity Timeline ──────── */}
        <div ref={leftPanelRef} style={{
          width: 420, minWidth: 360, borderRight: "1px solid #e5e7eb",
          display: "flex", flexDirection: "column", background: "#fafbfc",
        }}>
          {/* Sticky header for task info and timeline header */}
          <div style={{
            position: "sticky", top: 0, zIndex: 2, background: "#fafbfc",
            boxShadow: "0 2px 4px -2px #e5e7eb",
          }}>
            {/* Task selector and description */}
            <div style={{ padding: "16px 16px 8px", borderBottom: "1px solid #f0f0f0" }}>
              <select
                value={selectedTaskId}
                onChange={(e) => handleTaskSwitch(e.target.value)}
                style={{
                  width: "100%", padding: "8px 10px", border: "1px solid #e2e8f0", borderRadius: 6,
                  fontSize: 13, fontWeight: 600, color: "#111", background: "#fff", outline: "none", cursor: "pointer",
                }}
              >
                {(allTasks || []).map((t) => (
                  <option key={t._id} value={t._id}>{t.name}</option>
                ))}
              </select>
              {selectedTask?.description && (
                <p style={{ margin: "8px 0 0", fontSize: 11, color: "#6b7280", lineHeight: 1.5 }}>
                  {selectedTask.description}
                </p>
              )}
            </div>
            {/* Timeline header */}
            <div style={{
              padding: "10px 16px", borderBottom: "1px solid #f0f0f0",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>Activity Timeline</span>
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 4,
                  fontSize: 11, fontWeight: 500, color: statusColors[connectionStatus],
                  background: connectionStatus === "connected" ? "#dcfce720" : "#fef3c720",
                  padding: "2px 8px", borderRadius: 10, border: `1px solid ${statusColors[connectionStatus]}30`,
                }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColors[connectionStatus] }} />
                  {connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1)}
                </span>
              </div>
              {stages.length > 0 && (
                <button onClick={clearTimeline} style={{
                  fontSize: 10, color: "#6b7280", background: "none", border: "1px solid #e5e7eb",
                  borderRadius: 4, padding: "2px 8px", cursor: "pointer",
                }}>Clear</button>
              )}
            </div>
          </div>

          {/* Timeline stages (scrollable) */}
          <div ref={timelineRef} style={{ flex: 1, overflowY: "auto", padding: "12px 14px" }}>
            {stages.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 16px", color: "#9ca3af", fontSize: 13 }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5" style={{ marginBottom: 8 }}>
                  <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                </svg>
                <p style={{ margin: 0 }}>No activity yet. Send a message to begin.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {groupedStages.map(({ node, items }) => (
                  <div key={node} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button onClick={() => toggleNodeCollapse(node)} style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer' }}>{collapsedNodes[node] ? '+' : '−'}</button>
                        <div style={{ fontWeight: 700 }}>{node === '__global' ? 'General' : node}</div>
                        <div style={{ fontSize: 12, color: '#6b7280', marginLeft: 8 }}>{items.length} events</div>
                      </div>
                      <div>
                        <button onClick={() => onOpenVisualize && onOpenVisualize(selectedTask)} style={{ fontSize: 12, padding: '6px 10px', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer' }}>Visualize</button>
                      </div>
                    </div>

                    {!collapsedNodes[node] && items.map((stage, idx) => {
                      // Message label (user text in timeline)
                      if (stage.status === 'message') {
                        return (
                          <div key={stage.id} style={{ position: 'relative', paddingLeft: 24, marginBottom: 10 }}>
                            {idx < items.length - 1 && (
                              <div style={{ position: 'absolute', left: 9, top: 16, bottom: -10, width: 2, background: '#e5e7eb' }} />
                            )}
                            <div style={{ position: 'absolute', left: 4, top: 4, width: 12, height: 12, borderRadius: '50%', background: '#818cf8', border: '2px solid #6366f1' }} />
                            <div style={{ fontSize: 12, color: '#4f46e5', fontWeight: 500, padding: '2px 0' }}>{stage.name}</div>
                            <div style={{ fontSize: 10, color: '#9ca3af' }}>{stage.timestamp}</div>
                          </div>
                        );
                      }

                      const isSuccess = stage.status === 'success';
                      const isFailed = stage.status === 'failed';
                      const isRunning = stage.status === 'running';

                      return (
                        <div key={stage.id} style={{ position: 'relative', paddingLeft: 24 }}>
                          {/* Vertical connector */}
                          {idx < items.length - 1 && (
                            <div style={{
                              position: 'absolute', left: 9, top: 20, bottom: -2, width: 2,
                              background: isSuccess ? '#bbf7d0' : isFailed ? '#fecaca' : '#e5e7eb',
                            }} />
                          )}

                          {/* Dot */}
                          <div style={{
                            position: 'absolute', left: 3, top: 6, width: 14, height: 14, borderRadius: '50%',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: isSuccess ? '#dcfce7' : isFailed ? '#fee2e2' : '#dbeafe',
                            border: `2px solid ${isSuccess ? '#16a34a' : isFailed ? '#dc2626' : '#2563eb'}`,
                          }}>
                            {isRunning && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb', animation: 'pulse 1s infinite' }} />}
                            {isSuccess && <svg width='8' height='8' viewBox='0 0 24 24' fill='none' stroke='#16a34a' strokeWidth='4'><polyline points='20 6 9 17 4 12' /></svg>}
                          </div>

                          {/* Card */}
                          <div style={{
                            marginBottom: 10, background: '#fff', borderRadius: 8,
                            border: `1px solid ${isSuccess ? '#dcfce7' : isFailed ? '#fee2e2' : '#e5e7eb'}`,
                            overflow: 'hidden',
                          }}>
                            {/* Header */}
                            <div
                              onClick={() => toggleStageExpand(stage.id)}
                              style={{
                                padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                cursor: 'pointer', userSelect: 'none',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>{stage.name}</span>
                                {stage.details?.node && (
                                  <span style={{ fontSize: 11, color: '#4f46e5', background: '#eef2ff', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}>
                                    Flow node: {stage.details.node}
                                  </span>
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                {isSuccess && <span style={{ fontSize: 10, color: '#16a34a', fontWeight: 600, background: '#dcfce7', padding: '1px 6px', borderRadius: 4 }}>Success</span>}
                                {isFailed && <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600, background: '#fee2e2', padding: '1px 6px', borderRadius: 4 }}>Failed</span>}
                                {stage.details?.origin && (
                                  <span style={{ fontSize: 11, color: '#075985', fontWeight: 600, background: '#f0f9ff', padding: '2px 8px', borderRadius: 6, marginLeft: 6 }}>
                                    {stage.details.origin.toUpperCase()}
                                  </span>
                                )}
                                <span style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>{fmtDuration(stage.duration)}</span>
                                <svg width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='#9ca3af' strokeWidth='2.5'
                                  style={{ transform: stage.expanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
                                  <polyline points='6 9 12 15 18 9' />
                                </svg>
                              </div>
                            </div>

                            {/* Sub-stage */}
                            {stage.subStage && stage.expanded && (
                              <div style={{ padding: '0 12px 4px', fontSize: 11, color: '#6b7280' }}>
                                <span style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: 4 }}>{stage.subStage}</span>
                              </div>
                            )}

                            {/* Details: show flow node, source, intent and a compact key/value list */}
                            {stage.expanded && stage.details && (
                              <div style={{ padding: '6px 12px 10px', borderTop: '1px solid #f3f4f6' }}>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                                  {stage.details.node && (
                                    <div style={{ background: '#eef2ff', color: '#3730a3', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                                      Flow node: {stage.details.node}
                                    </div>
                                  )}
                                  {stage.details.intent && (
                                    <div style={{ background: '#ecfccb', color: '#365314', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                                      Intent: {stage.details.intent}
                                    </div>
                                  )}
                                  {stage.details.source && (
                                    <div style={{ background: '#f0f9ff', color: '#075985', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                                      Source: {stage.details.source}
                                    </div>
                                  )}
                                  {stage.details.requestId && (
                                    <div style={{ background: '#fff7ed', color: '#7c2d12', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                                      Request: {stage.details.requestId}
                                    </div>
                                  )}
                                  {stage.details.groqBadge && (
                                    <div style={{ background: '#f5f3ff', color: '#6d28d9', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                                      NLU: {stage.details.groqBadge}
                                    </div>
                                  )}
                                </div>

                                {Object.entries(stage.details).map(([key, val]) => (
                                  <div key={key} style={{ marginTop: 6 }}>
                                    <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'capitalize', fontWeight: 500, marginBottom: 2 }}>{key}</div>
                                    <div style={{ fontSize: 12, color: '#374151', lineHeight: 1.5, wordBreak: 'break-word' }}>{typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val)}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ──────── RIGHT: Chat Panel ──────── */}
        <div ref={chatBodyRef} style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", minHeight: 0, position: "relative", overflowY: "auto" }}>
          {/* Sticky chat toolbar and agent info/step bar */}
          <div style={{ position: "sticky", top: 0, zIndex: 2, background: "#fff", boxShadow: "0 2px 4px -2px #e5e7eb" }}>
            {/* Toolbar: phone, settings */}
            <div style={{
              padding: "10px 20px", borderBottom: "1px solid #f0f0f0",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)}
                  placeholder="phone number optional"
                  style={{ border: "1px solid #e5e7eb", borderRadius: 6, padding: "6px 10px", fontSize: 12, width: 180, color: "#374151" }} />
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#374151", cursor: "pointer" }}>
                  <input type="checkbox" checked={saveResult} onChange={() => setSaveResult(!saveResult)} style={{ accentColor: "#4f46e5" }} />
                  Save result
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "#374151", cursor: "pointer" }}>
                  <input type="checkbox" checked={useNewApproach} onChange={() => setUseNewApproach(!useNewApproach)} style={{ accentColor: "#4f46e5" }} />
                  Use new approach
                </label>
                <button onClick={onClose} style={{
                  padding: "4px 10px", fontSize: 11, border: "1px solid #e5e7eb", borderRadius: 6,
                  background: "#fff", color: "#6b7280", cursor: "pointer", fontWeight: 500,
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 4, verticalAlign: -1 }}>
                    <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  setting
                </button>
              </div>
            </div>
            {/* Agent info and step bar (from ChatWindow) */}
            {selectedTask && isDamagedTemplate(selectedTask) && (
              <div style={{ padding: "10px 20px", borderBottom: "1px solid #f0f0f0", background: "#f8fafc" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "#4f46e5", letterSpacing: 0.2 }}>F</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "#374151" }}>Flowcall Support Agent</div>
                    <div style={{ fontSize: 12, color: "#22c55e", display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} /> Online · AI-Powered by Groq
                    </div>
                  </div>
                </div>
                {/* Step bar (dynamic) */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button onClick={() => { setChatKey((k) => k + 1); setStages([]); setConnectionStatus("connected"); setMessages([{ role: "assistant", text: selectedTask ? `Hi! I'm ready to test the "${selectedTask.name}" workflow. How can I help?` : "Hello!" }]); }}
                      style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontWeight: 600 }}>
                      New Conversation
                    </button>
                    <span style={{ fontSize: 16, color: "#a3a3a3" }}>✓</span>
                  </div>
                  {/* derive which steps are done from stages */}
                  {(() => {
                    const identifyDone = stages.some(s => /Order found|Order found:/i.test(s.name));
                    const intentDone = stages.some(s => /Intent:/i.test(s.name));
                    const itemDone = stages.some(s => /Item:/i.test(s.name));
                    const resolutionDone = stages.some(s => /Replacement|Refund|Replacement confirmed|Refund submitted|Replacement Request Created|Refund Request Created/i.test(s.name));
                    const completeDone = stages.some(s => s.status === 'success' || /completed|complete|confirmed|submitted/i.test(s.name));
                    const steps = [
                      { key: 'new', label: 'New Conversation', done: true },
                      { key: 'identify', label: 'Identify Order', done: identifyDone },
                      { key: 'intent', label: 'Issue Type', done: intentDone },
                      { key: 'select', label: 'Select Item', done: itemDone },
                      { key: 'resolution', label: 'Resolution', done: resolutionDone },
                      { key: 'complete', label: 'Complete', done: completeDone },
                    ];
                    const current = steps.findIndex(s => !s.done);
                    return (
                      <div className="cw-step-bar" style={{ marginTop: 8 }}>
                        {steps.map((s, i) => (
                          <div key={s.key} className={"cw-step" + (s.done ? ' done' : i === current ? ' active' : '')}>
                            <div className="cw-step-dot">{s.done ? '✓' : i + 1}</div>
                            <div className="cw-step-label">{s.label}</div>
                            {i < steps.length - 1 && <div className="cw-step-line" />}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Chat content (scrollable) */}
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            {selectedTask && isDamagedTemplate(selectedTask) ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <ChatWindow key={chatKey} showHeader={false} task={selectedTask || { name: 'Damaged Product (built-in)' }}
                  onActivity={(type, text, details) => {
                    const stageDetails = details || { type };
                    const status = stageDetails?.status || (type === 'message' ? 'message' : (type === 'complete' ? 'success' : 'analysis'));
                    const title = (() => {
                      if (stageDetails?.stageType) return `${stageDetails.stageType.replace(/_/g, ' ')}: ${text || type}`;
                      if (stageDetails?.origin) return `${stageDetails.origin}: ${text || type}`;
                      return text || type;
                    })();
                    const newStage = {
                      id: Date.now(),
                      name: title,
                      status,
                      duration: stageDetails?.duration ?? null,
                      details: stageDetails,
                      expanded: false,
                      timestamp: new Date().toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: true,
                      }),
                    };
                    // Simple dedupe: avoid appending if last stage is identical in name+origin
                    setStages((prev) => {
                      const last = prev[prev.length - 1];
                      if (last && last.name === newStage.name && last.details?.origin === newStage.details?.origin) return prev;
                      return [...prev, newStage];
                    });
                  }}
                  onExit={() => setConnectionStatus("disconnected")}
                />
              </div>
            ) : (
              <>
                {/* Messages */}
                <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 12, background: "#f9fafb" }}>
                  {messages.map((m, i) => (
                    <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
                      <div style={{
                        maxWidth: "70%", padding: "10px 14px", borderRadius: 12, fontSize: 13, lineHeight: 1.5,
                        background: m.role === "user" ? "#4f46e5" : "#fff",
                        color: m.role === "user" ? "#fff" : "#374151",
                        border: m.role === "user" ? "none" : "1px solid #e5e7eb",
                        boxShadow: m.role === "user" ? "none" : "0 1px 2px rgba(0,0,0,0.04)",
                      }}>
                        {m.text}
                      </div>
                      {m.time && <span style={{ fontSize: 10, color: "#9ca3af", marginTop: 3, padding: "0 4px" }}>{fmtMsgTime(m.time)}</span>}
                    </div>
                  ))}
                  {thinking && <div className="typing-indicator"><span /><span /><span /></div>}
                  <div ref={endRef} />
                </div>

                {/* Suggestions */}
                <div style={{ padding: "8px 24px 4px", display: "flex", flexWrap: "wrap", gap: 6, background: "#fff", borderTop: "1px solid #f0f0f0" }}>
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => send(s)}
                      disabled={thinking}
                      style={{
                        fontSize: 12, padding: "5px 14px", borderRadius: 18,
                        border: "1px solid #e5e7eb", background: "#f9fafb", color: "#374151",
                        cursor: thinking ? "not-allowed" : "pointer", opacity: thinking ? 0.5 : 1,
                        transition: "all 0.15s", whiteSpace: "nowrap",
                      }}
                      onMouseEnter={(e) => { if (!thinking) { e.target.style.background = "#4f46e5"; e.target.style.color = "#fff"; e.target.style.borderColor = "#4f46e5"; } }}
                      onMouseLeave={(e) => { e.target.style.background = "#f9fafb"; e.target.style.color = "#374151"; e.target.style.borderColor = "#e5e7eb"; }}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {/* Input */}
                <div style={{
                  padding: "12px 24px", borderTop: "1px solid #f0f0f0", display: "flex", gap: 8, alignItems: "center", background: "#fff",
                }}>
                  <input value={input} onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                    placeholder="Type a message..."
                    disabled={thinking}
                    style={{
                      flex: 1, padding: "10px 14px", border: "1px solid #e5e7eb", borderRadius: 8,
                      fontSize: 13, outline: "none", color: "#374151", background: "#f9fafb",
                    }}
                    autoFocus
                  />
                  <button
                    onClick={() => send()}
                    disabled={!input.trim() || thinking}
                    style={{
                      width: 36, height: 36, borderRadius: 8, border: "none",
                      background: input.trim() && !thinking ? "#4f46e5" : "#e5e7eb",
                      color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: input.trim() && !thinking ? "pointer" : "not-allowed",
                      transition: "background 0.15s",
                    }}
                  >
                    <SendIcon />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Tasks Copilot panel ────────────────────────────────── */
function TasksCopilotPanel({ onClose, onGenerated }) {
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const copilotBodyRef = useRef(null);

  const onCopilotWheel = (e) => {
    const b = copilotBodyRef.current;
    if (!b) return;
    b.scrollTop += e.deltaY;
    e.preventDefault();
  };

  const generate = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    setTimeout(() => {
      onGenerated({
        name: prompt.trim(),
        description: `Auto-generated task for: ${prompt.trim()}`,
        taskTags: ["ai-generated"],
        disabled: false, transitions: [], dataFields: [], objectives: [],
        completionInstruction: "", autoResolveTicket: false,
      });
      setGenerating(false);
      onClose();
    }, 1200);
  };

  return (
    <div onWheel={onCopilotWheel} style={{
      position: "fixed", top: 0, right: 0, bottom: 0, width: 400,
      background: "#fff", boxShadow: "-4px 0 12px rgba(0,0,0,0.12)",
      display: "flex", flexDirection: "column", zIndex: 1200,
    }}>
      <div style={{ padding: "16px 24px", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontWeight: 600, fontSize: 15 }}>Tasks Copilot</span>
        <button className="ant-drawer-close" onClick={onClose}><CloseIcon /></button>
      </div>
      <div ref={copilotBodyRef} style={{ padding: 24, flex: 1 }}>
        <p style={{ fontSize: 13, color: "rgba(0,0,0,0.65)", marginBottom: 16 }}>
          Describe the workflow you want and Copilot will generate a task configuration.
        </p>
        <textarea className="ant-input" rows={5} value={prompt} onChange={e => setPrompt(e.target.value)}
          placeholder="e.g. Handle a customer complaint about a late delivery and offer a discount code" autoFocus />
        <button className="btn-primary" style={{ width: "100%", marginTop: 12 }} onClick={generate} disabled={!prompt.trim() || generating}>
          {generating ? "Generating…" : "Generate Task"}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT — WorkflowsPage
   Matches WorkflowsComponent from original Angular app
   ═══════════════════════════════════════════════════════════ */
export default function WorkflowsPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [menuOpen, setMenuOpen] = useState(null);
  const [visualizeTask, setVisualizeTask] = useState(null);
  const [testAgentTask, setTestAgentTask] = useState(null);
  const [runsTask, setRunsTask] = useState(null);
  const [showCopilot, setShowCopilot] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [page, setPage] = useState(1);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try { setTasks(await fetchTasks()); } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  /* Close dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* ── Handlers ── */
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this task?")) return;
    setDeletingId(id);
    setMenuOpen(null);
    try { await deleteTask(id); } catch (e) { console.error(e); }
    setDeletingId(null);
    load();
  };

  const handleToggleDisable = async (task) => {
    setMenuOpen(null);
    try {
      await updateTask(task._id, { disabled: !task.disabled });
      load();
    } catch (e) { console.error(e); }
  };

  const handleClone = async (task) => {
    setMenuOpen(null);
    const cloned = {
      name: task.name + " (Copy)",
      description: task.description,
      taskTags: [...(task.taskTags || [])],
      disabled: false,
      transitions: [...(task.transitions || [])],
      onlyAllowTransitions: task.onlyAllowTransitions || false,
      dataFields: [...(task.dataFields || [])],
      objectives: (task.objectives || []).map((o) => ({ ...o, _id: "obj_" + Date.now() + "_" + Math.random().toString(36).slice(2) })),
      completionInstruction: task.completionInstruction || "",
      autoResolveTicket: !!task.autoResolveTicket,
    };
    try {
      const created = await createTask(cloned);
      load();
      if (created?._id) navigate(`/workflows/${created._id}`);
    } catch (e) { console.error(e); }
  };

  const handleCopilotGenerated = async (taskDef) => {
    try {
      const created = await createTask(taskDef);
      load();
      if (created?._id) navigate(`/workflows/${created._id}`);
    } catch (e) { console.error(e); }
  };

  /* ── Derived data ── */
  const allTags = [...new Set(tasks.flatMap((t) => t.taskTags || []))].sort();

  const filtered = tasks.filter((t) => {
    const q = search.toLowerCase();
    const matchSearch = !q || t.name?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q);
    const matchTags = selectedTags.length === 0 || selectedTags.every((tag) => (t.taskTags || []).includes(tag));
    return matchSearch && matchTags;
  });
  useEffect(() => setPage(1), [search, selectedTags]);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const getTransitions = (task) => {
    const result = [];
    (task.objectives || []).forEach((obj) => {
      (obj.transitions || []).forEach((tr) => {
        const from = obj.name || "objective";
        const isComplete = tr.action === "complete_resolve" || tr.action === "complete" || !tr.targetTaskId;
        const to = isComplete ? "Complete" : (tr.targetTaskId || "Next Task");
        result.push({ from, to, isComplete });
      });
    });
    (task.transitions || []).forEach((tr) => {
      const isComplete = !tr.toWorkflow;
      result.push({
        from: tr.fromObjective || "workflow",
        to: isComplete ? "Complete" : tr.toWorkflow,
        isComplete,
      });
    });
    return result;
  };

  const fmtDate = (iso) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  /* ── Empty state ── */
  const EmptySvg = () => (
    <svg width="64" height="41" viewBox="0 0 64 41"><g transform="translate(0 1)" fill="none" fillRule="evenodd"><ellipse fill="#f5f5f5" cx="32" cy="33" rx="32" ry="7"/><g fillRule="nonzero" stroke="#d9d9d9"><path d="M55 12.76L44.854 1.258C44.367.474 43.656 0 42.907 0H21.093c-.749 0-1.46.474-1.947 1.257L9 12.761V22h46V12.76z"/><path d="M41.613 15.931c0-1.605.994-2.93 2.227-2.931H55v18.137C55 33.26 53.68 35 52.05 35H11.95C10.32 35 9 33.259 9 31.137V13h11.16c1.233 0 2.227 1.323 2.227 2.928v.022c0 1.605 1.005 2.901 2.237 2.901h14.752c1.232 0 2.237-1.308 2.237-2.913v-.007z" fill="#fafafa"/></g></g></svg>
  );

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div><h1>Workflow</h1></div>
        <div className="page-header-actions">
          <button className="btn-secondary" onClick={() => setShowCopilot(true)} title="Tasks Copilot">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"/><path d="M12 8v4l3 3"/></svg>
            Tasks Copilot
          </button>
          <button className="btn-secondary" onClick={() => { if (tasks.length > 0) setTestAgentTask(tasks[0]); }} title="Test Tasks">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m5 3 14 9-14 9V3z"/></svg>
            Test Task
          </button>
          <button className="btn-primary" onClick={() => navigate("/workflows/new")}>
            <PlusIcon /> Add Task
          </button>
        </div>
      </div>

      {/* Drawers / Overlays */}
      {visualizeTask && <VisualizationDrawer task={visualizeTask} allTasks={tasks} onClose={() => setVisualizeTask(null)} />}
      {testAgentTask && <TestAgentDrawer task={testAgentTask} allTasks={tasks} onClose={() => setTestAgentTask(null)} onOpenVisualize={(t) => setVisualizeTask(t)} />}
      {runsTask && <TaskRunsDrawer task={runsTask} onClose={() => setRunsTask(null)} />}
      {showCopilot && (
        <>
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", zIndex: 1190 }} onClick={() => setShowCopilot(false)} />
          <TasksCopilotPanel onClose={() => setShowCopilot(false)} onGenerated={handleCopilotGenerated} />
        </>
      )}

      {/* Table Area */}
      <div style={{ padding: "16px 24px" }}>
        {/* Toolbar */}
        <div className="table-toolbar" style={{ gap: 10 }}>
          <div className="search-input-wrapper">
            <span className="search-icon"><SearchIcon /></span>
            <input
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks"
            />
          </div>
          <TagFilter allTags={allTags} selected={selectedTags} onChange={setSelectedTags} />
          <span style={{ fontSize: 13, color: "rgba(0,0,0,0.45)", marginLeft: "auto" }}>
            {filtered.length} task{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <div className="ant-spin"><div className="ant-spin-dot" /></div>
        ) : filtered.length === 0 ? (
          <div className="ant-empty" style={{ padding: "60px 0" }}>
            <div className="ant-empty-image"><EmptySvg /></div>
            <div className="ant-empty-description">
              {search || selectedTags.length > 0 ? "No tasks match your filters" : "No workflows yet"}
            </div>
            {!search && selectedTags.length === 0 && (
              <button className="btn-primary" onClick={() => navigate("/workflows/new")} style={{ marginTop: 16 }}>
                <PlusIcon /> Add Task
              </button>
            )}
          </div>
        ) : (
          <>
          <div className="ant-table-wrapper">
            <table className="ant-table">
              <thead>
                <tr>
                  <th style={{ width: "20%" }}>Name</th>
                  <th style={{ width: "20%" }}>Description</th>
                  <th style={{ width: "14%" }}>Task Tags</th>
                  <th style={{ width: "28%" }}>Transitions</th>
                  <th style={{ width: "18%" }}></th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((task) => {
                  const transitions = getTransitions(task);
                  return (
                    <tr key={task._id} style={{ cursor: "pointer" }}
                      onClick={() => navigate(`/workflows/${task._id}`)}>

                      {/* Name */}
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>
                          {task.name}
                          {task.disabled && (
                            <span className="task-disabled-label">(Disabled)</span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)", fontFamily: "monospace" }}>
                          {task._id}
                        </div>
                      </td>

                      {/* Description */}
                      <td>
                        <div className="cell-ellipsis" style={{ maxWidth: 240 }} title={task.description}>
                          {task.description || <span className="no-data-text">—</span>}
                        </div>
                      </td>

                      {/* Task Tags */}
                      <td>
                        {(task.taskTags || []).length > 0 ? (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                            {task.taskTags.map((tag, i) => (
                              <span key={i} className="tag-pill">{tag}</span>
                            ))}
                          </div>
                        ) : <span className="no-data-text">—</span>}
                      </td>

                      {/* Transitions — matching original: from → Complete (green) / from → taskName (cyan) */}
                      <td>
                        {task.onlyAllowTransitions && (
                          <div style={{ fontSize: 11, color: "#d97706", marginBottom: 4 }}>
                            ⚠ Only allow transitions
                          </div>
                        )}
                        {transitions.length > 0 ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: 3, maxWidth: 360 }}>
                            {transitions.slice(0, 3).map((tr, i) => (
                              <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12 }}>
                                <span style={{ color: "rgba(0,0,0,0.65)", fontWeight: 500 }}>{tr.from}</span>
                                <span style={{ color: "#9ca3af" }}>→</span>
                                <span style={{
                                  fontWeight: 500,
                                  color: tr.isComplete ? "#16a34a" : "#0891b2",
                                  background: tr.isComplete ? "#dcfce720" : "#cffafe20",
                                  padding: "0 6px", borderRadius: 4,
                                }}>
                                  {tr.to}
                                </span>
                              </div>
                            ))}
                            {transitions.length > 3 && (
                              <div style={{ fontSize: 11, color: "rgba(0,0,0,0.4)" }}>+{transitions.length - 3} more</div>
                            )}
                          </div>
                        ) : (
                          <span className="no-data-text">—</span>
                        )}
                      </td>

                      {/* Actions cell */}
                      <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
                          {/* View Tickets */}
                          <button
                            className="btn-outlined-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/tickets?taskId=${task._id}`);
                            }}
                            title="View Tickets"
                          >
                            Tickets
                          </button>

                          {/* Actions dropdown */}
                          <div className="dropdown-wrapper" ref={menuOpen === task._id ? menuRef : null}>
                            <button
                              className="btn-icon-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMenuOpen(menuOpen === task._id ? null : task._id);
                              }}
                            >
                              <DotsIcon />
                            </button>
                            {menuOpen === task._id && (
                              <div className="dropdown-menu">
                                {/* Visualize */}
                                <button className="dropdown-item" onClick={() => { setMenuOpen(null); setVisualizeTask(task); }}>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M1.05 12A11 11 0 0 1 23 12a11 11 0 0 1-21.95 0z"/></svg>
                                  Visualize
                                </button>
                                {/* Task Runs */}
                                <button className="dropdown-item" onClick={() => { setMenuOpen(null); setRunsTask(task); }}>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                                  Task Runs
                                </button>
                                {/* Test Agent */}
                                <button className="dropdown-item" onClick={() => { setMenuOpen(null); setTestAgentTask(task); }}>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 3 14 9-14 9V3z"/></svg>
                                  Test Agent
                                </button>
                                <div style={{ borderTop: "1px solid #f0f0f0", margin: "2px 0" }} />
                                {/* Disable / Enable */}
                                <button className="dropdown-item" onClick={() => handleToggleDisable(task)}>
                                  {task.disabled ? (
                                    <>
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4"/><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/></svg>
                                      Enable Task
                                    </>
                                  ) : (
                                    <>
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                                      Disable Task
                                    </>
                                  )}
                                </button>
                                {/* Clone */}
                                <button className="dropdown-item" onClick={() => handleClone(task)}>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 0-2 2v1"/></svg>
                                  Clone
                                </button>
                                {/* Edit */}
                                <button className="dropdown-item" onClick={() => { setMenuOpen(null); navigate(`/workflows/${task._id}`); }}>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                  Edit
                                </button>
                                <div style={{ borderTop: "1px solid #f0f0f0", margin: "2px 0" }} />
                                {/* Delete */}
                                <button
                                  className="dropdown-item danger"
                                  disabled={deletingId === task._id}
                                  onClick={() => handleDelete(task._id)}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                  {deletingId === task._id ? "Deleting…" : "Delete"}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
