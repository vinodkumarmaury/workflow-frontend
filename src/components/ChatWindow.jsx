import React, { useState, useRef, useEffect, useCallback } from "react";
import { lookupOrder, getReplacements, submitRequest, groqExtract } from "../api";
import { STATES, CURRENT_DATE, initialWorkflowState } from "../workflowEngine";
import { getCategoryForProduct, formatCurrency, daysBetween } from "../utils";

const ELIGIBILITY_WINDOW_DAYS = 10;
const THINKING_MSG = "__THINKING__";

// ── Step meta for progress bar ────────────────────────────
const STEP_LABELS = [
  { states: [STATES.GREETING, STATES.IDENTIFY_ORDER, STATES.ORDER_NOT_FOUND], label: "Identify Order" },
  { states: [STATES.UNDERSTAND_INTENT], label: "Issue Type" },
  { states: [STATES.CHECK_ELIGIBILITY, STATES.SHOW_ITEMS, STATES.SELECT_QUANTITY], label: "Select Item" },
  { states: [STATES.REPLACEMENT_OPTIONS, STATES.REPLACEMENT_PRICE, STATES.REFUND_MODE, STATES.REFUND_UPI_ID], label: "Resolution" },
  { states: [STATES.REPLACEMENT_DONE, STATES.REFUND_DONE, STATES.COMPLETE], label: "Complete" },
];

function StepBar({ currentState }) {
  const current = STEP_LABELS.findIndex((s) => s.states.includes(currentState));
  return (
    <div className="cw-step-bar">
      {STEP_LABELS.map((step, i) => (
        <div
          key={i}
          className={
            "cw-step" +
            (i < current ? " done" : i === current ? " active" : "")
          }
        >
          <div className="cw-step-dot">{i < current ? "✓" : i + 1}</div>
          <div className="cw-step-label">{step.label}</div>
          {i < STEP_LABELS.length - 1 && <div className="cw-step-line" />}
        </div>
      ))}
    </div>
  );
}


// Render markdown-like bold text **text**
function renderText(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

// Message bubble component
function Message({ msg }) {
  const isAgent = msg.from === 'bot';
  const isUser = msg.from === 'user';
  if (msg.text === THINKING_MSG) {
    return (
      <div className="flex justify-start mb-3">
        <div className="cw-avatar-agent">AI</div>
        <div className="cw-msg-bubble agent typing">
          <span className="cw-typing-dot" />
          <span className="cw-typing-dot" />
          <span className="cw-typing-dot" />
        </div>
      </div>
    );
  }
  if (msg.from === 'order-summary' || msg.from === 'success' || msg.from === 'system') {
    // fallback to original rendering for these
    return null;
  }
  return (
    <div className={`flex ${isAgent ? 'justify-start' : 'justify-end'} mb-3`}>
      {isAgent && <div className="cw-avatar-agent">AI</div>}
      <div className={`cw-msg-bubble ${isAgent ? 'agent' : 'user'}`}>
        <div className="whitespace-pre-line">
          {msg.text.split('\n').map((line, i) => (
            <div key={i}>{renderText(line)}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Quick reply option buttons
function QuickReplies({ chips, onSelect, disabled }) {
  if (!chips || chips.length === 0) return null;
  return (
    <div className="cw-quick-replies-modern">
      {chips.map((chip, i) => (
        <button
          key={i}
          onClick={() => onSelect(chip)}
          disabled={disabled}
          className="cw-chip-modern"
        >
          {chip.icon && <span className="cw-chip-icon">{chip.icon}</span>}
          {chip.label}
        </button>
      ))}
    </div>
  );
}

export default function ChatWindow({ onActivity, onExit, showHeader = true, task = null }) {
  const [messages, setMessages]     = useState([]);
  const [wf, setWf]                 = useState(initialWorkflowState());
  const [input, setInput]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [qtyValue, setQtyValue]     = useState(1);
  const [groqBadge, setGroqBadge]   = useState(null);
  const [chips, setChips]           = useState([]);   // quick-reply chips shown above input
  const [inputMode, setInputMode]   = useState(null); // "orderId" | "phone" | null
  const inputRef                    = useRef(null);
  const messagesEndRef              = useRef(null);
  const messagesRef                 = useRef(null);
  const correlationIdRef            = useRef(null);
  const defaultSuggestions = [
    { id: 'start_new', label: 'Start new chat' },
    { id: 'close_chat', label: 'Close chat' },
    { id: 'report_problem', label: 'Report another problem' },
    { id: 'replacement', label: 'Replacement' },
    { id: 'refund', label: 'Refund' },
  ];

  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  // Wheel/touchpad forwarding: when the user scrolls anywhere inside the chat-panel,
  // forward the delta to the messages container so mouse-wheel / touchpad scrolling
  // always scrolls the message list (even when cursor is over sticky header/stepbar).
  const onPanelWheel = (e) => {
    const m = messagesRef.current;
    if (!m) return;
    // If the messages container can scroll, consume and scroll it.
    // This enables touchpad two-finger and mouse-wheel scrolling across the panel.
    m.scrollTop += e.deltaY;
    e.preventDefault();
  };
  useEffect(scrollToBottom, [messages]);

  // ── Message helpers ──────────────────────────────────────
  const addBot    = useCallback((text) =>
    setMessages((m) => [...m, { from: "bot", text }]), []);

  // Emit response activity whenever the bot posts a message so timeline shows
  // what guided this response (current flow node, NLU badge, available chips).
  useEffect(() => {
    // watch latest message and emit when it's a bot message
    const latest = messages[messages.length - 1];
    if (latest && latest.from === 'bot') {
      emitActivity?.("response", latest.text, { node: wf.state, groqBadge, chips: (chips || []).map((c) => c.label) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  // Standardized activity emitter: adds correlation id, node, flow, timestamp
  const emitActivity = (type, text, details = {}) => {
    if (!correlationIdRef.current) correlationIdRef.current = (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));

    // Map current workflow state to its objective
    const currentObjective = STEP_LABELS.find((step) => step.states.includes(wf.state))?.label || "Unknown Objective";

    const payload = {
      correlationId: correlationIdRef.current,
      node: wf.state,
      flow: task?.name || null,
      timestamp: new Date().toISOString(),
      objective: currentObjective, // Add workflow objective
      ...details,
    };
    try { onActivity?.(type, text, payload); } catch (e) { /* swallow */ }
  };

  const handleSuggestionClick = async (s) => {
    emitActivity?.("suggestion", s.id, { label: s.label, stageType: 'suggestion_click', origin: 'ui' });
    if (s.id === 'start_new') {
      resetConversation();
      return;
    }
    if (s.id === 'close_chat') {
      addBot('Closing this chat now. If you need anything else, start a new chat.');
      setChips([]);
      updateWf({ state: STATES.COMPLETE });
      emitActivity?.('action', 'close_chat', { stageType: 'action_close', origin: 'ui' });
      return;
    }
    if (s.id === 'report_problem') {
      setChips([
        { id: 'hint_order', icon: '📦', label: 'I have my Order ID', type: 'input_hint' },
        { id: 'hint_phone', icon: '📱', label: 'I have my Phone Number', type: 'input_hint' },
      ]);
      addBot('Okay — please share your Order ID or phone number, or describe the problem.');
      emitActivity?.('action', 'report_another_problem', { stageType: 'action_report', origin: 'ui' });
      return;
    }
    if (s.id === 'replacement' || s.id === 'refund') {
      // If order not known, ask for order id first
      if (!wf.order) {
        setInputMode('orderId');
        addBot('Please provide your Order ID so I can proceed with the request.');
        return;
      }
      const intent = s.id === 'replacement' ? 'replacement' : 'refund';
      handleIntentSelect(intent);
      return;
    }
  };
  const addUser   = (text) =>
    setMessages((m) => [...m, { from: "user", text }]);
  const addSystem = (text) =>
    setMessages((m) => [...m, { from: "system", text }]);

  const showThinking = () =>
    setMessages((m) => [...m, { from: "bot", text: THINKING_MSG }]);
  const hideThinking = () =>
    setMessages((m) => m.filter((msg) => msg.text !== THINKING_MSG));

  // ── Greeting & initial chips ─────────────────────────────
  useEffect(() => {
    // Emit trigger activity when chat starts, include task context if provided
    const taskLabel = task && task.name ? `Task triggered: ${task.name}` : null;
    if (taskLabel) emitActivity?.("trigger", "Task triggered", { task: task.name, stageType: 'init' });
    addBot("Hello! 👋 I'm the Flowcall AI support agent. I can help you with damaged product issues — replacements or refunds.");
    setTimeout(() => {
      addBot("To get started, please share your **Order ID** or **phone number** used when placing the order.");
      setChips([
        { id: "hint_order", icon: "📦", label: "I have my Order ID",    type: "input_hint", placeholder: "Enter Order ID  (e.g. ORD1001)" },
        { id: "hint_phone", icon: "📱", label: "I have my Phone Number", type: "input_hint", placeholder: "Enter phone number (10 digits)" },
      ]);
    }, 400);
    // eslint-disable-next-line
  }, []);

  // ── State updater ────────────────────────────────────────
  const updateWf = (patch) => setWf((prev) => ({ ...prev, ...patch }));

  // Emit a flow event whenever the workflow state changes so the timeline
  // can show which flow node was entered and why.
  const setWfAndEmit = (patch) => setWf((prev) => {
    const next = { ...prev, ...patch };
    if (patch.state && patch.state !== prev.state) {
      emitActivity?.("flow", `Entered node: ${patch.state}`, { node: patch.state, from: prev.state, stageType: 'flow_enter', origin: 'flow' });
    }
    return next;
  });

  const _taskLabel = task && task.name ? `[${task.name}] ` : "";

  // ════════════════════════════════════════════════════════
  //  GROQ NLU HELPERS
  // ════════════════════════════════════════════════════════
  const groqExtractOrder = async (text) => {
    try {
      showThinking();
      const { result } = await groqExtract({ message: text, context: "order_lookup" });
      hideThinking();
      if (!result || result.parse_error || !result.type || result.type === "unknown") return null;
      return result;
    } catch {
      hideThinking();
      return null;
    }
  };

  const groqExtractIntent = async (text) => {
    try {
      showThinking();
      const { result } = await groqExtract({ message: text, context: "intent" });
      hideThinking();
      return result;
    } catch {
      hideThinking();
      return null;
    }
  };

  const groqExtractUpi = async (text) => {
    try {
      showThinking();
      const { result } = await groqExtract({ message: text, context: "upi" });
      hideThinking();
      return result;
    } catch {
      hideThinking();
      return null;
    }
  };

  // ════════════════════════════════════════════════════════
  //  CHIP CLICK HANDLER
  // ════════════════════════════════════════════════════════
  const handleChipClick = (chip) => {
    if (chip.type === "input_hint") {
      // Just guide the user to type — change placeholder & focus
      setInputMode(chip.id === "hint_order" ? "orderId" : "phone");
      setChips([]);
      inputRef.current?.focus();
      return;
    }

    if (chip.type === "intent") {
      setChips([]);
      addUser(chip.label);
      handleIntentSelect(chip.value);
      return;
    }

    if (chip.type === "item") {
      setChips([]);
      handleItemSelect(chip.item);
      return;
    }

    if (chip.type === "refund_mode") {
      setChips([]);
      handleRefundModeSelect(chip.value);
      return;
    }

    if (chip.type === "confirm") {
      setChips([]);
      chip.action();
      return;
    }
  };

  // ════════════════════════════════════════════════════════
  //  HANDLE SEND (main dispatcher)
  // ════════════════════════════════════════════════════════
  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    if (text.toLowerCase() === "exit" || text.toLowerCase() === "restart") {
      addUser(text);
      resetConversation();
      setInput("");
      return;
    }

    addUser(text);
    setInput("");
    setGroqBadge(null);
    setChips([]);
    setInputMode(null);

    setLoading(true);
    try {
      switch (wf.state) {
        case STATES.GREETING:
        case STATES.IDENTIFY_ORDER:
        case STATES.ORDER_NOT_FOUND:
          await handleOrderLookup(text);
          break;

        case STATES.UNDERSTAND_INTENT:
          await handleIntentText(text);
          break;

        case STATES.REFUND_UPI_ID:
          await handleUpiId(text);
          break;

        default:
          addBot("Please use the options above to continue, or type \"restart\" to begin again.");
          break;
      }
    } finally {
      setLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════
  //  STEP 1: Order Lookup — fast path first, then Groq
  // ════════════════════════════════════════════════════════
  const handleOrderLookup = async (text) => {
    // Fast path: ORD#### anywhere in text
    const ordMatch   = text.match(/\bORD[\s\-]?\d+\b/i);
    // Fast path: 10-digit phone (strip spaces/dashes first)
    const digitsOnly = text.replace(/[\s\-]/g, "");
    const phoneMatch = digitsOnly.match(/\b[6-9]\d{9}\b/);

    let lookupType, lookupValue;
    let greetingNote = null;

    if (inputMode === "orderId" && !ordMatch && !phoneMatch) {
      // User is in order-ID mode but typed something non-standard — still try
    }

    if (ordMatch) {
      lookupType  = "orderId";
      lookupValue = ordMatch[0].replace(/[\s\-]/g, "").toUpperCase();
    } else if (/^\d{10}$/.test(digitsOnly)) {
      lookupType  = "phone";
      lookupValue = digitsOnly;
    } else if (phoneMatch) {
      lookupType  = "phone";
      lookupValue = phoneMatch[0];
    } else {
      // ── Groq NLU fallback ──
      const extracted = await groqExtractOrder(text);

      if (!extracted) {
        addBot(
          "I couldn't find an Order ID or phone number in that message. " +
          "Please share your Order ID (like **ORD1001**) or 10-digit phone number."
        );
        setChips([
          { id: "hint_order", icon: "📦", label: "I have my Order ID",     type: "input_hint" },
          { id: "hint_phone", icon: "📱", label: "I have my Phone Number",  type: "input_hint" },
        ]);
        updateWf({ state: STATES.IDENTIFY_ORDER });
        return;
      }

      lookupType  = extracted.type;
      lookupValue = extracted.value;

      const badgeParts = [];
      if (extracted.also_mentions_issue)  badgeParts.push(`Issue: ${extracted.also_mentions_issue}`);
      if (extracted.also_mentions_intent) badgeParts.push(`Intent hint: ${extracted.also_mentions_intent}`);
      if (badgeParts.length) setGroqBadge(badgeParts.join(" · "));
      if (extracted.also_mentions_intent) greetingNote = extracted.also_mentions_intent;
      if (extracted) emitActivity?.("nlp", "Order extracted by NLU", { extracted, stageType: 'order_extraction', origin: 'nlp' });
    }

    // ── API lookup ──
    try {
      const params = lookupType === "phone" ? { phone: lookupValue } : { orderId: lookupValue };
      const order  = await lookupOrder(params);
      updateWf({ state: STATES.UNDERSTAND_INTENT, order });
      emitActivity?.("api", "Order found", { source: "lookupOrder", orderId: order.orderId, order, stageType: 'order_lookup', origin: 'api' });

      // Render order summary card
      setMessages((m) => [...m, { from: "order-summary", order }]);

      if (greetingNote) {
        addBot(
          `I found your order for **${order.customerName}**! ` +
          `Also, I noticed you mentioned "${greetingNote}" — is that correct? ` +
          `Please confirm below or choose a different option.`
        );
      } else {
        addBot(`Great! I found the order for **${order.customerName}**. What would you like to do about the damaged item?`);
      }

      // Show intent chips
      setChips([
        { id: "intent_replacement", icon: "🔄", label: "Replacement",  type: "intent", value: "replacement" },
        { id: "intent_refund",      icon: "💰", label: "Refund",       type: "intent", value: "refund"       },
      ]);

    } catch {
      updateWf({ state: STATES.ORDER_NOT_FOUND });
      addBot(
        `I couldn't find an order with ${lookupType === "phone" ? "phone number" : "Order ID"} **"${lookupValue}"**. ` +
        `Could you double-check and try again?`
      );
      setChips([
        { id: "hint_order", icon: "📦", label: "Try a different Order ID", type: "input_hint" },
        { id: "hint_phone", icon: "📱", label: "Try my Phone Number",       type: "input_hint" },
      ]);
      emitActivity?.("api", "Order lookup failed", { lookupType, lookupValue, stageType: 'order_lookup', origin: 'api', success: false });
    }
  };

  // ════════════════════════════════════════════════════════
  //  STEP 2: Intent — chips first, Groq fallback
  // ════════════════════════════════════════════════════════
  const handleIntentText = async (text) => {
    const lower = text.toLowerCase();
    if (lower.includes("replac")) { handleIntentSelect("replacement"); return; }
    if (lower.includes("refund") || lower.includes("money back") || lower.includes("return money")) {
      handleIntentSelect("refund"); return;
    }

    const extracted = await groqExtractIntent(text);
    if (extracted && extracted.intent !== "unclear" && extracted.confidence !== "low") {
      setGroqBadge(`Understood: ${extracted.intent} (${extracted.confidence} confidence)`);
      emitActivity?.("nlp", "Intent extracted", { intent: extracted.intent, confidence: extracted.confidence, stageType: 'intent_extraction', origin: 'nlp' });
      handleIntentSelect(extracted.intent);
    } else {
      addBot(
        "I'm not sure which you prefer. Please choose an option — **Replacement** (new item) or **Refund** (money back):"
      );
      setChips([
        { id: "intent_replacement", icon: "🔄", label: "Replacement", type: "intent", value: "replacement" },
        { id: "intent_refund",      icon: "💰", label: "Refund",      type: "intent", value: "refund"      },
      ]);
    }
  };

  const handleIntentSelect = (intent) => {
    updateWf({ intent });
    emitActivity?.("nlp", "Intent selected", { intent, stageType: 'intent_selected', origin: 'user' });
    setChips([]);
    checkEligibility(intent);
  };

  // ════════════════════════════════════════════════════════
  //  STEP 3: Eligibility check
  // ════════════════════════════════════════════════════════
  const checkEligibility = (intent) => {
    const { order } = wf;

    if (order.status !== "Delivered") {
      updateWf({ state: STATES.NOT_ELIGIBLE });
      addBot(
        `Your order status is **"${order.status}"**. Damaged product claims can only be raised for delivered orders.`
      );
      addSystem("Session ended — order not delivered.");
      updateWf({ state: STATES.COMPLETE });
      return;
    }

    const daysSinceDelivery = daysBetween(order.deliveryDate, CURRENT_DATE);

    if (daysSinceDelivery > ELIGIBILITY_WINDOW_DAYS) {
      updateWf({ state: STATES.NOT_ELIGIBLE });
      addBot(
        `Sorry, ${intent} requests for damaged products are only allowed within ${ELIGIBILITY_WINDOW_DAYS} days of delivery. ` +
        `Your order was delivered on **${new Date(order.deliveryDate).toLocaleDateString("en-IN")}** — ` +
        `that's ${daysSinceDelivery} days ago.`
      );
      addSystem("Session ended — outside eligibility window.");
      updateWf({ state: STATES.COMPLETE });
      return;
    }

    updateWf({ state: STATES.SHOW_ITEMS });
    addBot(
      `Your order is within the ${ELIGIBILITY_WINDOW_DAYS}-day window ✅ ` +
      `(delivered ${daysSinceDelivery} day(s) ago). **Which item is damaged?**`
    );

    // Show item chips from order
    if (order?.items?.length > 0) {
      setChips(
        order.items.map((item) => ({
          id:   `item_${item.productId}`,
          icon: "📦",
          label: `${item.name}  (Qty: ${item.quantity} · ${formatCurrency(item.price)})`,
          type:  "item",
          item,
        }))
      );
    }
  };

  // ════════════════════════════════════════════════════════
  //  STEP 4: Select item
  // ════════════════════════════════════════════════════════
  const handleItemSelect = (item) => {
    updateWf({ selectedItem: item });
    addUser(`Selected item: ${item.name}`);
    emitActivity?.("decision", "Item selected", { item, stageType: 'item_selected', origin: 'user' });
    setChips([]);

    if (item.quantity > 1) {
      updateWf({ state: STATES.SELECT_QUANTITY });
      setQtyValue(1);
      addBot(`You ordered **${item.quantity}** of "${item.name}". How many are damaged?`);
    } else {
      updateWf({ selectedQuantity: 1 });
      proceedAfterQuantity(item, 1);
    }
  };

  // ════════════════════════════════════════════════════════
  //  STEP 5: Quantity selection
  // ════════════════════════════════════════════════════════
  const handleQuantityConfirm = () => {
    const item = wf.selectedItem;
    addUser(`Damaged quantity: ${qtyValue}`);
    updateWf({ selectedQuantity: qtyValue });
    proceedAfterQuantity(item, qtyValue);
  };

  const proceedAfterQuantity = async (item, qty) => {
    if (wf.intent === "replacement") {
      await showReplacementOptions(item, qty);
    } else {
      askRefundMode();
    }
  };

  // ════════════════════════════════════════════════════════
  //  STEP 6A: Replacement flow
  // ════════════════════════════════════════════════════════
  const showReplacementOptions = async (item, qty) => {
    setLoading(true);
    try {
      const category = getCategoryForProduct(item.productId);
      const products = await getReplacements(category);
      updateWf({ state: STATES.REPLACEMENT_OPTIONS, replacements: products });
      emitActivity?.("api", "Replacement options fetched", { category, count: (products || []).length, stageType: 'replacement_options', origin: 'api' });
      addBot("Here are the available replacement options — please select one:");
      setChips(
        products.map((p) => ({
          id:    `rep_${p.productId}`,
          icon:  "🏷️",
          label: `${p.name}  —  ${formatCurrency(p.price)}`,
          type:  "replacement",
          product: p,
        }))
      );
    } catch {
      addBot("Sorry, I couldn't fetch replacement options right now. Please try again.");
      emitActivity?.("api", "Replacement options fetch failed", { category, stageType: 'replacement_options', origin: 'api', success: false });
    } finally {
      setLoading(false);
    }
  };

  const handleReplacementSelect = async (product) => {
    const item = wf.selectedItem;
    const qty  = wf.selectedQuantity;
    const originalTotal    = item.price * qty;
    const replacementTotal = product.price * qty;
    const diff = replacementTotal - originalTotal;

    updateWf({ state: STATES.REPLACEMENT_PRICE, selectedReplacement: product, priceDifference: diff });
    addUser(`Selected replacement: ${product.name} (${formatCurrency(product.price)} each)`);

    let priceMsg;
    if (diff === 0) {
      priceMsg = "The replacement is the **same price** as your original item — no extra payment needed.";
    } else if (diff > 0) {
      priceMsg =
        `The selected replacement costs **${formatCurrency(diff)} more** than your original item ` +
        `(${qty} × ${formatCurrency(product.price)} = ${formatCurrency(replacementTotal)} vs original ${formatCurrency(originalTotal)}). ` +
        `You'll need to pay the extra amount.`;
    } else {
      priceMsg =
        `The replacement is **${formatCurrency(Math.abs(diff))} cheaper**. ` +
        `You'll receive a refund of ${formatCurrency(Math.abs(diff))} for the difference.`;
    }
    addBot(priceMsg);
    addBot("Would you like to confirm this replacement?");
    setChips([
      { id: "confirm_yes",  icon: "✅", label: "Yes, confirm replacement", type: "confirm", action: confirmReplacement },
      { id: "confirm_back", icon: "↩",  label: "Choose a different item",  type: "confirm", action: () => { addUser("Let me choose a different replacement"); showReplacementOptions(wf.selectedItem, wf.selectedQuantity); } },
    ]);
  };

  const confirmReplacement = async () => {
    setChips([]);
    setLoading(true);
    try {
      const result = await submitRequest({
        orderId:                wf.order.orderId,
        type:                   "replacement",
        itemProductId:          wf.selectedItem.productId,
        itemName:               wf.selectedItem.name,
        quantity:               wf.selectedQuantity,
        replacementProductId:   wf.selectedReplacement.productId,
        replacementProductName: wf.selectedReplacement.name,
        priceDifference:        wf.priceDifference,
      });
      updateWf({ state: STATES.REPLACEMENT_DONE, requestId: result.requestId });
      setMessages((m) => [
        ...m,
        {
          from:  "success",
          title: "Replacement Request Created ✅",
          text:  `Your replacement request has been placed. Request ID: **${result.requestId}**`,
        },
      ]);
      addBot("Your request has been processed and will be completed in 2-3 days. Would you like to close this chat?");
      setChips([
        { id: "close_yes", icon: "✅", label: "Yes, close chat", type: "confirm", action: () => { addBot("Thank you! The chat is now closed. If you need further help, type 'restart'."); setChips([]); updateWf({ state: STATES.COMPLETE }); } },
        { id: "close_no", icon: "💬", label: "No, keep chatting", type: "confirm", action: () => { addBot("You can continue chatting. If you have another issue, let me know!"); setChips([]); } },
      ]);
      emitActivity?.("api", "Replacement confirmed", { requestId: result.requestId, type: "replacement", stageType: 'replacement_confirm', origin: 'api' });
    } catch {
      addBot("Sorry, something went wrong while placing your replacement request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════
  //  STEP 6B: Refund flow
  // ════════════════════════════════════════════════════════
  const askRefundMode = () => {
    updateWf({ state: STATES.REFUND_MODE });
    addBot("How would you like to receive your refund?");
    setChips([
      { id: "refund_original", icon: "🏦", label: "Original Payment Method", type: "refund_mode", value: "original" },
      { id: "refund_upi",      icon: "📱", label: "UPI Transfer",            type: "refund_mode", value: "upi"      },
    ]);
  };

  const handleRefundModeSelect = (mode) => {
    updateWf({ refundMode: mode });
    addUser(mode === "original" ? "Original payment method" : "UPI Transfer");
    setChips([]);
    if (mode === "upi") {
      updateWf({ state: STATES.REFUND_UPI_ID });
      addBot("Please enter your UPI ID (e.g. **name@okaxis** or **name@upi**). You can also describe it naturally.");
    } else {
      confirmRefund(mode, null);
    }
  };

  const handleUpiId = async (text) => {
    if (/^[\w.\-]+@[\w.\-]+$/.test(text.trim())) {
      updateWf({ upiId: text.trim() });
      confirmRefund("upi", text.trim());
      return;
    }
    const extracted = await groqExtractUpi(text);
    if (extracted && extracted.valid && extracted.upiId) {
      setGroqBadge(`Extracted UPI: ${extracted.upiId}`);
      addBot(`Got it — I'll use UPI ID: **${extracted.upiId}**`);
      updateWf({ upiId: extracted.upiId });
      confirmRefund("upi", extracted.upiId);
    } else {
      addBot('That doesn\'t look like a valid UPI ID. Please enter it in the format **"name@bank"** (e.g. rahul@okaxis):');
    }
  };

  const confirmRefund = async (mode, upiId) => {
    setLoading(true);
    try {
      const refundAmount = wf.selectedItem.price * wf.selectedQuantity;
      const result = await submitRequest({
        orderId:       wf.order.orderId,
        type:          "refund",
        itemProductId: wf.selectedItem.productId,
        itemName:      wf.selectedItem.name,
        quantity:      wf.selectedQuantity,
        refundMode:    mode,
        upiId,
        refundAmount,
      });
      updateWf({ state: STATES.REFUND_DONE, requestId: result.requestId });
      setMessages((m) => [
        ...m,
        {
          from:  "success",
          title: "Refund Request Created ✅",
          text:
            `Your refund of **${formatCurrency(refundAmount)}** has been submitted. ` +
            `It will be processed to your ${mode === "upi" ? `UPI ID (${upiId})` : "original payment method"}. ` +
            `Request ID: **${result.requestId}**`,
        },
      ]);
      addBot("Your request has been processed and will be completed in 2-3 days. Would you like to close this chat?");
      setChips([
        { id: "close_yes", icon: "✅", label: "Yes, close chat", type: "confirm", action: () => { addBot("Thank you! The chat is now closed. If you need further help, type 'restart'."); setChips([]); updateWf({ state: STATES.COMPLETE }); } },
        { id: "close_no", icon: "💬", label: "No, keep chatting", type: "confirm", action: () => { addBot("You can continue chatting. If you have another issue, let me know!"); setChips([]); } },
      ]);
      emitActivity?.("api", "Refund submitted", { requestId: result.requestId, type: "refund", refundMode: mode, upiId, stageType: 'refund_submit', origin: 'api' });
    } catch {
      addBot("Sorry, something went wrong while processing your refund. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════
  //  RESET
  // ════════════════════════════════════════════════════════
  const resetConversation = () => {
    setMessages([]);
    setWf(initialWorkflowState());
    setInput("");
    setLoading(false);
    setGroqBadge(null);
    setChips([]);
    setInputMode(null);
    setTimeout(() => {
      addBot("Hello! 👋 I'm the Flowcall AI support agent. I can help you with damaged product issues.");
      setTimeout(() => {
        addBot("To get started, please share your **Order ID** or **phone number** used when placing the order.");
        setChips([
          { id: "hint_order", icon: "📦", label: "I have my Order ID",    type: "input_hint" },
          { id: "hint_phone", icon: "📱", label: "I have my Phone Number", type: "input_hint" },
        ]);
      }, 400);
    }, 200);
  };

  // ── Input placeholder ─────────────────────────────────
  const getPlaceholder = () => {
    if (wf.state === STATES.COMPLETE) return 'Type "restart" to start a new conversation';
    if (wf.state === STATES.REFUND_UPI_ID) return "Enter your UPI ID (e.g. name@okaxis)…";
    if (wf.state === STATES.UNDERSTAND_INTENT) return "Or type your preference (replacement / refund)…";
    if (inputMode === "orderId") return "Enter Order ID (e.g. ORD1001)…";
    if (inputMode === "phone")   return "Enter phone number (10 digits)…";
    return "Type your Order ID, phone, or describe your issue…";
  };

  // ════════════════════════════════════════════════════════
  //  RENDER
  // ════════════════════════════════════════════════════════
  return (
    <div className="chat-panel" onWheel={onPanelWheel} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {showHeader && (
        <>
          {/* Sticky Header */}
          <div className="chat-header" style={{ position: 'sticky', top: 0, zIndex: 10, background: '#fff', borderBottom: '1px solid #f0f0f0' }}>
            <div className="avatar">F</div>
            <div>
              <h3>Flowcall Support Agent</h3>
              <div className="status">
                ● Online · <span style={{ color: "#a78bfa", fontWeight: 600 }}>AI-Powered by Groq</span>
              </div>
            </div>
            <button
              onClick={resetConversation}
              style={{ marginLeft: "auto", padding: "6px 14px", borderRadius: 16, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontSize: 13 }}
            >
              New Conversation
            </button>
          </div>

          {/* Step Progress Bar (sticky) */}
          <div style={{ position: 'sticky', top: 56, zIndex: 9, background: '#fff' }}>
            <StepBar currentState={wf.state} />
          </div>

          {/* Groq badge (sticky) */}
          {groqBadge && (
            <div style={{ position: 'sticky', top: 96, zIndex: 8, background: "#f5f3ff", borderBottom: "1px solid #ede9fe", padding: "6px 16px", fontSize: 12, color: "#6d28d9", display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14 }}>🧠</span>
              <strong>AI understood:</strong> {groqBadge}
              <button onClick={() => setGroqBadge(null)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#a78bfa", fontSize: 16 }}>×</button>
            </div>
          )}
        </>
      )}

      {/* Messages (scrollable area) */}
      <div className="messages" ref={messagesRef} style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {/* ...existing code... */}
        {messages.map((msg, i) => {
          if (msg.from === "order-summary") {
            const o = msg.order;
            return (
              <div key={i} className="order-summary">
                <h4>Order Details — {o.orderId}</h4>
                <div className="detail-row"><span>Customer</span><span>{o.customerName}</span></div>
                <div className="detail-row"><span>Phone</span><span>{o.phone}</span></div>
                <div className="detail-row"><span>Status</span><span>{o.status}</span></div>
                <div className="detail-row">
                  <span>Order Date</span>
                  <span>{new Date(o.orderDate).toLocaleDateString("en-IN")}</span>
                </div>
                {o.deliveryDate && (
                  <div className="detail-row">
                    <span>Delivery Date</span>
                    <span>{new Date(o.deliveryDate).toLocaleDateString("en-IN")}</span>
                  </div>
                )}
                <div className="detail-row"><span>Payment</span><span>{o.paymentMethod}</span></div>
                <div className="detail-row">
                  <span>Total</span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(o.totalAmount)}</span>
                </div>
                {/* Items list inside the card */}
                {o.items?.length > 0 && (
                  <div style={{ marginTop: 8, borderTop: "1px solid #f0f0f0", paddingTop: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Items</div>
                    {o.items.map((it) => (
                      <div key={it.productId} className="detail-row" style={{ fontSize: 12 }}>
                        <span>{it.name} × {it.quantity}</span>
                        <span>{formatCurrency(it.price * it.quantity)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          if (msg.from === "success") {
            return (
              <div key={i} className="success-card">
                <div className="icon">✅</div>
                <h4>{msg.title}</h4>
                <p dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
              </div>
            );
          }
          if (msg.from === "system") {
            return <div key={i} className="msg system">{msg.text}</div>;
          }
          // Use new Message component for user/agent/typing
          return <Message key={i} msg={msg} />;
        })}

        {/* ...existing code... */}
        {wf.state === STATES.SELECT_QUANTITY && wf.selectedItem && (
          <div className="quantity-selector">
            <button onClick={() => setQtyValue((v) => Math.max(1, v - 1))} disabled={qtyValue <= 1}>−</button>
            <span className="qty-display">{qtyValue}</span>
            <button onClick={() => setQtyValue((v) => Math.min(wf.selectedItem.quantity, v + 1))} disabled={qtyValue >= wf.selectedItem.quantity}>+</button>
            <button className="confirm-qty" onClick={handleQuantityConfirm}>Confirm quantity</button>
          </div>
        )}

        {/* ...existing code... */}
        {wf.state === STATES.REPLACEMENT_OPTIONS && wf.replacements.length > 0 && (
          <div className="items-list">
            {wf.replacements.map((p) => (
              <div key={p.productId} className="item-card" onClick={() => handleReplacementSelect(p)}>
                <div>
                  <div className="item-name">{p.name}</div>
                  <div className="item-details">{p.category}</div>
                </div>
                <div className="item-price">{formatCurrency(p.price)}</div>
              </div>
            ))}
          </div>
        )}

        {/* ...existing code... */}
        {loading && (
          <div className="flex justify-start mb-3">
            <div className="cw-avatar-agent">AI</div>
            <div className="cw-msg-bubble agent typing">
              <span className="cw-typing-dot" />
              <span className="cw-typing-dot" />
              <span className="cw-typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Quick reply chips shown above input ── */}
      {chips.length > 0 && (
        <QuickReplies chips={chips} onSelect={handleChipClick} disabled={loading} />
      )}

      {/* Persistent suggestion bar (default quick actions + contextual options) */}
      <div className="cw-suggestion-bar" style={{ padding: '8px 16px', borderTop: '1px solid #f0f0f0', background: '#fff' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {defaultSuggestions.map((s) => (
            <button key={s.id} onClick={() => handleSuggestionClick(s)} className="cw-chip-modern" style={{ padding: '8px 12px', fontSize: 13 }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input bar (sticky at bottom) */}
      <div className="input-bar" style={{ position: 'sticky', bottom: 0, zIndex: 10, background: '#fff' }}>
        {inputMode && (
          <div className="cw-input-mode-badge">
            {inputMode === "orderId" ? "📦 Order ID" : "📱 Phone"}
            <button onClick={() => setInputMode(null)} style={{ marginLeft: 4, background: "none", border: "none", cursor: "pointer", color: "#6b7280", fontSize: 13 }}>×</button>
          </div>
        )}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder={getPlaceholder()}
          disabled={loading}
        />
        <button onClick={handleSend} disabled={loading || !input.trim()}>
          {loading ? "…" : "Send"}
        </button>
      </div>
    </div>
  );
}
