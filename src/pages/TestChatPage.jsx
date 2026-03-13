import React, { useState, useEffect, useCallback, useRef } from "react";
import { fetchTasks } from "../api";
import ChatWindow from "../components/ChatWindow";

/* icons */
const SendIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
const ResetIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>;
const ChevronDown = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>;

export default function TestChatPage() {
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState("__damaged_product__");
  const [activityLog, setActivityLog] = useState([]);
  const [sessionActive, setSessionActive] = useState(true);
  const [chatKey, setChatKey] = useState(0);
  const activityEndRef = useRef(null);

  useEffect(() => { fetchTasks().then(setTasks).catch(console.error); }, []);
  useEffect(() => { activityEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [activityLog]);

  const isDamagedTemplate = (task) =>
    task?.templateId === "DAMAGED_PRODUCT_ORDER" ||
    (Array.isArray(task?.taskTags) && task.taskTags.includes("damaged-product")) ||
    /damaged\s+product/i.test(task?.name || "");

  const addActivity = useCallback((type, text) => {
    setActivityLog((prev) => [...prev, { type, text, time: new Date() }]);
  }, []);

  const handleTaskChange = (id) => {
    setSelectedTaskId(id);
    setActivityLog([]);
    setSessionActive(true);
    setChatKey((k) => k + 1);
    const task = tasks.find((t) => t._id === id);
    const label =
      id === "__damaged_product__"
        ? "Damaged Product (built-in)"
        : task
        ? isDamagedTemplate(task)
          ? `${task.name} (Damaged Product workflow)`
          : task.name
        : id;
    addActivity("system", `Switched to task: ${label}`);
  };

  const handleReset = () => {
    setActivityLog([]);
    setSessionActive(true);
    setChatKey((k) => k + 1);
    addActivity("system", "Session reset");
  };

  const handleExitCommand = () => {
    addActivity("system", "User typed 'exit' — session ended");
    setSessionActive(false);
  };

  const selectedTask = tasks.find((t) => t._id === selectedTaskId);
  const taskLabel =
    selectedTaskId === "__damaged_product__"
      ? "Damaged Product (built-in)"
      : selectedTask
      ? isDamagedTemplate(selectedTask)
        ? `${selectedTask.name} (Damaged Product workflow)`
        : selectedTask.name
      : "Select a task";

  const fmtTime = (d) => d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

  // Scroll to bottom when messages change
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="page-test-chat">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Test Agent</h1>
          <p className="subtitle">Test your workflows in a simulated live conversation</p>
        </div>
        <div className="page-header-actions" style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="test-task-select-wrap">
            <select className="test-task-select" value={selectedTaskId} onChange={(e) => handleTaskChange(e.target.value)}>
              <option value="__damaged_product__">Damaged Product (built-in)</option>
              {tasks.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </select>
            <ChevronDown />
          </div>
          <button className="btn-outlined-sm" onClick={handleReset} title="Reset session">
            <ResetIcon /> Reset
          </button>
        </div>
      </div>

      <div className="test-chat-layout">
        {/* Main chat area */}
        <div className="test-chat-main">
          {selectedTaskId === "__damaged_product__" || (selectedTask && isDamagedTemplate(selectedTask)) ? (
            <ChatWindow key={chatKey} onActivity={addActivity} onExit={handleExitCommand} task={selectedTask || { name: 'Damaged Product (built-in)' }} />
          ) : (
            <TaskSimulatorChat
              key={chatKey}
              task={selectedTask}
              onActivity={addActivity}
              onExit={handleExitCommand}
              sessionActive={sessionActive}
            />
          )}
        </div>

        {/* Activity sidebar */}
        <div className="test-chat-sidebar">
          <div className="test-sidebar-header">
            <h3>Activity Timeline</h3>
            <span className="test-sidebar-count">{activityLog.length}</span>
          </div>
          <div className="test-sidebar-body">
            {activityLog.length === 0 && (
              <div className="test-sidebar-empty">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <p>No activity yet. Start chatting to see events here.</p>
              </div>
            )}
            {activityLog.map((entry, i) => (
              <div key={i} className={`test-activity-item ${entry.type}`}>
                <div className="test-activity-dot" />
                <div className="test-activity-content">
                  <span className="test-activity-text">{entry.text}</span>
                  <span className="test-activity-time">{fmtTime(entry.time)}</span>
                </div>
              </div>
            ))}
            <div ref={activityEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Task Simulator Chat (for user-created tasks) ─── */

/**
 * Returns only objectives that require user input:
 * - askUser.enabled === true  AND  prompt is non-empty
 * Objectives where askUser.enabled=false are system-auto-populated (use_data)
 * and should be silently skipped during testing.
 */
function getAskableObjectives(objectives = []) {
  return objectives.filter(
    (obj) => obj.askUser?.enabled === true && (obj.askUser?.prompt || "").trim() !== ""
  );
}

function TaskSimulatorChat({ task, onActivity, onExit, sessionActive }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [collectedObjectives, setCollectedObjectives] = useState({});
  const [currentObjIdx, setCurrentObjIdx] = useState(0);
  const endRef = useRef(null);

  // Only objectives that actively ask the user something
  const askableObjectives = task ? getAskableObjectives(task.objectives) : [];

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    if (!task) {
      setMessages([{ from: "bot", text: "Please select a task to test." }]);
      return;
    }

    // Reset state when task changes
    setCollectedObjectives({});
    setCurrentObjIdx(0);

    const askable = getAskableObjectives(task.objectives);

    // Build greeting from task name + optional trigger/description
    let greeting = `Hi! I'm running the **${task.name}** workflow.`;
    if (task.trigger) greeting += `\n\nTrigger: ${task.trigger}`;
    else if (task.description) greeting += `\n\nDescription: ${task.description}`;

    setMessages([{ from: "bot", text: greeting }]);
    onActivity?.("trigger", `Task triggered: ${task.name}`);

    if (askable.length > 0) {
      const first = askable[0];
      setTimeout(() => {
        // Use the exact configured prompt — no generic fallback
        setMessages((m) => [...m, { from: "bot", text: first.askUser.prompt }]);
        onActivity?.("objective", `Collecting: ${first.name || "Objective 1"}`);
      }, 600);
    } else if ((task.objectives || []).length > 0) {
      // Task has objectives but none need user input (all are use_data auto-collected)
      setTimeout(() => {
        setMessages((m) => [...m, {
          from: "bot",
          text: `This task has ${task.objectives.length} objective(s) that are all system-collected (no user input required).\n\n${task.completionInstruction || "Task would complete automatically."}`
        }]);
        onActivity?.("complete", "Task auto-completed — no user input required");
      }, 500);
    } else {
      setTimeout(() => {
        setMessages((m) => [...m, { from: "bot", text: "This task has no objectives configured. Try adding objectives in the task editor." }]);
      }, 500);
    }
    // eslint-disable-next-line
  }, [task]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || thinking || !sessionActive) return;

    if (text.toLowerCase() === "exit") {
      setMessages((m) => [...m, { from: "user", text }, { from: "system", text: "Session ended. Type something or reset to start again." }]);
      setInput("");
      onExit?.();
      return;
    }

    setMessages((m) => [...m, { from: "user", text }]);
    setInput("");
    onActivity?.("user", `User: "${text}"`);

    if (askableObjectives.length === 0) {
      setThinking(true);
      setTimeout(() => {
        setMessages((m) => [...m, { from: "bot", text: `(Simulated) Received: "${text}". No user-input objectives to collect.` }]);
        setThinking(false);
      }, 600);
      return;
    }

    const idx = currentObjIdx;
    const obj = askableObjectives[idx];

    if (!obj) {
      // All objectives already collected
      setThinking(true);
      setTimeout(() => {
        setMessages((m) => [...m, { from: "bot", text: task.completionInstruction || "All objectives collected! Task complete." }]);
        onActivity?.("complete", "Task completed");
        setThinking(false);
      }, 600);
      return;
    }

    // Store collected value
    const collected = { ...collectedObjectives, [obj.name || `obj_${idx}`]: text };
    setCollectedObjectives(collected);
    onActivity?.("collected", `${obj.name || `Objective ${idx + 1}`} = "${text}"`);

    // Check transitions on the original objective (from full task.objectives)
    const matchedTransition = (obj.transitions || []).find((t) => {
      const cond = t.condition || (t.conditions?.[0]);
      if (!cond) return false;
      if (cond.operator === "equals") return text.toLowerCase() === (cond.value || "").toLowerCase();
      if (cond.operator === "contains") return text.toLowerCase().includes((cond.value || "").toLowerCase());
      return false;
    });

    setThinking(true);
    setTimeout(() => {
      if (matchedTransition) {
        const transType = matchedTransition.type || matchedTransition.action;
        if (transType === "complete" || transType === "complete_resolve") {
          setMessages((m) => [...m, {
            from: "bot",
            text: matchedTransition.completionPrompt || task.completionInstruction || "Condition met — task resolved."
          }]);
          onActivity?.("transition", `Transition fired: complete_resolve`);
        } else if (transType === "task" || transType === "transition_to_task") {
          setMessages((m) => [...m, {
            from: "bot",
            text: `Transitioning to another task (${matchedTransition.targetTaskId || "unknown"})…`
          }]);
          onActivity?.("transition", `Transition: → ${matchedTransition.targetTaskId || "next task"}`);
        } else if (transType === "reply") {
          const replyMsg = matchedTransition.replyPrompt || "Got it!";
          const nextIdx = idx + 1;
          setMessages((m) => [...m, { from: "bot", text: replyMsg }]);
          if (nextIdx < askableObjectives.length) {
            const next = askableObjectives[nextIdx];
            setTimeout(() => {
              setMessages((m) => [...m, { from: "bot", text: next.askUser.prompt }]);
              setCurrentObjIdx(nextIdx);
              onActivity?.("objective", `Collecting: ${next.name || `Objective ${nextIdx + 1}`}`);
            }, 400);
          } else {
            setTimeout(() => {
              setMessages((m) => [...m, { from: "bot", text: task.completionInstruction || "All objectives collected. Task complete!" }]);
              onActivity?.("complete", "All objectives collected — task complete");
            }, 400);
          }
        }
      } else {
        const nextIdx = idx + 1;
        if (nextIdx < askableObjectives.length) {
          const next = askableObjectives[nextIdx];
          // Use the exact prompt from the task configuration
          setMessages((m) => [...m, { from: "bot", text: next.askUser.prompt }]);
          setCurrentObjIdx(nextIdx);
          onActivity?.("objective", `Collecting: ${next.name || `Objective ${nextIdx + 1}`}`);
        } else {
          setMessages((m) => [...m, {
            from: "bot",
            text: task.completionInstruction || "All objectives have been collected. Task complete!"
          }]);
          onActivity?.("complete", "All objectives collected — task complete");
        }
      }
      setThinking(false);
    }, 800);
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="avatar">F</div>
        <div>
          <h3>{task?.name || "Flowcall Agent"}</h3>
          <div className="status">● Simulated</div>
        </div>
        {askableObjectives.length > 0 && (
          <div className="chat-header-progress">
            {Object.keys(collectedObjectives).length}/{askableObjectives.length} questions
            {(task?.objectives?.length || 0) > askableObjectives.length && (
              <span style={{ opacity: 0.7, marginLeft: 4 }}>
                (+{task.objectives.length - askableObjectives.length} auto)
              </span>
            )}
          </div>
        )}
      </div>
      <div className="messages" tabIndex={0}>
        {messages.map((msg, i) => (
          <div key={i} className={`msg ${msg.from}`}>{msg.text}</div>
        ))}
        {thinking && (
          <div className="typing-indicator"><span /><span /><span /></div>
        )}
        <div ref={endRef} />
      </div>
      <div className="input-bar">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder={sessionActive ? 'Type a message or "exit" to end…' : "Session ended. Reset to continue."}
          disabled={thinking || !sessionActive}
        />
        <button onClick={handleSend} disabled={!input.trim() || thinking || !sessionActive}>
          <SendIcon />
        </button>
      </div>
    </div>
  );
}
