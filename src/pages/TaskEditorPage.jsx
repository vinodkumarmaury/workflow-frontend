import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchTask, updateTask, createTask, fetchDataPoints, fetchTasks } from "../api";

/* ── tiny uid ── */
const uid = () => "obj_" + Math.random().toString(36).slice(2, 8);

/* ── Operators (matching original Angular app) ── */
const CONDITION_OPERATORS = [
  { value: "equals", label: "equals" },
  { value: "notEquals", label: "notEquals" },
  { value: "contains", label: "contains" },
  { value: "notContains", label: "notContains" },
  { value: "regex", label: "regex" },
  { value: "gt", label: ">" },
  { value: "lt", label: "<" },
  { value: "in", label: "in" },
  { value: "exists", label: "exists" },
  { value: "hasValidValue", label: "hasValidValue" },
];

const noValueOps = ["exists", "hasValidValue"];

/* ── blank templates ── */
const blankObjective = () => ({
  _id: uid(), name: "", type: "manual", order: 0,
  output: { enabled: true, acceptedValues: [], description: "", modality: [] },
  askUser: {
    enabled: true, prompt: "", responseType: "text",
    options: [], optionsFromData: null, maxCount: 3, askAtLeastOnce: false,
    buttonOption: null, followupPrompt: "", standalone: false, sendImage: false,
  },
  dataPointId: null,
  assignToHumanAgent: false,
  humanAgentInstruction: "", humanAgentHint: "", humanAgentValues: [], humanAgentTaskTags: [],
  parentConditionId: null,
  childConditions: [], transitions: [], isRequired: true,
});

const blankTransition = () => ({
  _id: uid(),
  conditions: [{ operator: "equals", value: "" }],
  type: "task",
  completionPrompt: "",
  replyPrompt: "",
  targetTaskId: null,
  standalone: false,
  order: 0,
});

const blankChildCondition = () => ({
  _id: uid(),
  conditionType: "assign",
  sourceObjective: "",
  operator: "equals",
  value: "",
  label: "",
  isRequiredCondition: false,
  childObjectives: [],
});

/* ═══════════════════════════════════════════════════════════
   DATA FIELD LIBRARY — predefined fields from Flowcall
   ═══════════════════════════════════════════════════════════ */
const DATA_FIELD_LIBRARY = [
  { key: "isFirstOrder", value: "", description: "Is this the customer's first order" },
  { key: "isPaidOrder", value: "", description: "Has the order been paid for" },
  { key: "isRefunded", value: "", description: "Has a refund been issued" },
  { key: "addressLine1", value: "", description: "Shipping address line 1" },
  { key: "addressLine2", value: "", description: "Shipping address line 2" },
  { key: "addressCity", value: "", description: "Shipping city" },
  { key: "addressState", value: "", description: "Shipping state" },
  { key: "addressAlternatePhone", value: "", description: "Alternate phone number" },
  { key: "addressCountry", value: "", description: "Shipping country" },
  { key: "addressPostalCode", value: "", description: "Postal / ZIP code" },
  { key: "customerName", value: "", description: "Customer full name" },
  { key: "hasNoUnmatchedProducts", value: "", description: "All products matched in order" },
  { key: "hasRecentOpenCases", value: "", description: "Customer has recent open cases" },
  { key: "selectedCaseCreatedHoursAgo", value: "", description: "Hours since selected case created" },
  { key: "selectedCaseCreatedDaysAgo", value: "", description: "Days since selected case created" },
  { key: "selectedCaseStatus", value: "", description: "Status of selected case" },
  { key: "selectedCaseNumber", value: "", description: "Case number of selected case" },
  { key: "selectedCaseType", value: "", description: "Type of selected case" },
  { key: "fromOrderDetail", value: "", description: "Order detail source reference" },
  { key: "currentTimeIST", value: "", description: "Current time in IST" },
  { key: "currentDateIST", value: "", description: "Current date in IST" },
  { key: "currentTimeISO", value: "", description: "Current time in ISO format" },
  { key: "imageUrls", value: "", description: "Image URLs from conversation" },
  { key: "imagesCount", value: "", description: "Number of images sent" },
  { key: "pdfUrl", value: "", description: "PDF URL from conversation" },
];

/* ═══════════════════════════════════════════════════════════
   OBJECTIVE LIBRARY — predefined objectives to add from library
   ═══════════════════════════════════════════════════════════ */
const OBJECTIVE_LIBRARY = [
  { name: "isOrderDelayed", type: "use_data", label: "Is Order Delayed", description: "Check if the customer's order is delayed beyond expected delivery",
    output: { enabled: true, acceptedValues: [], description: "Whether the order is delayed" },
    askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "isOrderFulfilled", type: "use_data", label: "Is Order Fulfilled", description: "Check if the order has been fulfilled/shipped",
    output: { enabled: true, acceptedValues: [], description: "Whether the order is fulfilled" },
    askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "hasValidOrder", type: "use_data", label: "Has Valid Order", description: "Verify the order ID is valid and exists in the system",
    output: { enabled: true, acceptedValues: [], description: "Whether the order is valid" },
    askUser: { enabled: true, prompt: "Tell the user their order could not be found. Ask them to provide the order id again.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "hasRecentOrder", type: "use_data", label: "Has Recent Order", description: "Check if the customer has a recent order on file",
    output: { enabled: true, acceptedValues: [], description: "Whether the customer has a recent order" },
    askUser: { enabled: true, prompt: "Ask user to provide order id and phone number.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "isOrderDelivered", type: "use_data", label: "Is Order Delivered", description: "Check if the order has been delivered to the customer",
    output: { enabled: true, acceptedValues: [], description: "Whether the order is delivered" },
    askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "numberOfPastReturns", type: "use_data", label: "Past Returns Count", description: "Number of past returns by this customer",
    output: { enabled: true, acceptedValues: [], description: "Number of past returns" },
    askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "howManyOrders", type: "use_data", label: "Order Count", description: "Total number of orders by this customer",
    output: { enabled: true, acceptedValues: [], description: "Number of orders" },
    askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
  { name: "deliveryDaysAgo", type: "use_data", label: "Delivery Days Ago", description: "How many days since the order was delivered",
    output: { enabled: true, acceptedValues: [], description: "Days since delivery" },
    askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
];

/* ═══════════════════════════════════════════════════════════
   ACTIONS — post-completion actions the AI can execute
   ═══════════════════════════════════════════════════════════ */
const ACTIONS_LIST = [
  "AI Disabled",
  "COD Accepted",
  "COD Rejected",
  "Send COD Conversion Pay Now",
  "Send Payment Link",
  "Aggressive User",
  "Send Tracking Info",
  "Escalate to Human",
  "Create Ticket",
  "Send Discount Code",
  "Send Return Label",
];

/* ═══════════════════════════════════════════════════════════
   TEAMS — team assignment options
   ═══════════════════════════════════════════════════════════ */
const TEAMS_LIST = [
  "Default",
  "Support",
  "Sales",
  "Returns & Refunds",
  "Technical",
  "Escalations",
  "VIP",
];

/* ═══════════════════════════════════════════════════════════
   TASK TEMPLATES — predefined workflow templates
   ═══════════════════════════════════════════════════════════ */
const TASK_TEMPLATES = [
  { id: "DAMAGED_PRODUCT_ORDER", label: "Damaged Product", icon: "📦", color: "#dc2626",
    description: "Handle damaged product complaints, verify with images, offer replacement/refund.",
    tags: ["damaged-product", "returns", "refund"],
    completionInstruction: "if the order isn't delivered, tell the user that their order isn't delivered yet, hence a damaged product request cannot be processed.\n\nelse tell them we have escalated this issue to the relevant team. they will get back to the user.",
    markCompletePrompt: "Is the order not delivered?",
    resolveOn: "Is the order not delivered?",
    dataFields: [{ key: "currentDateIST", value: "", description: "Current date in IST for eligibility checks" }],
    objectives: [
      { name: "has_recent_order", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Ask user to provide order id and phone number of contact detail from which the order was placed. If the have already provided these info, then tell them their order has not been processed yet and if they have places order recently, wait for some time.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "order_id", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "show user their most recent orders. ask user for which order id there is a damaged product. if there are no recent orders, ask them for which order id they want to file a damaged product complaint", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "order_name_valid", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Tell the user their order with the id could not be found. Ask them to provide order id again", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "damaged_products_title", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Get details of order before asking this. if the selected order has multiple line items with different title, show the user the list of all items in the order and ask the user which products are damaged", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "is_order_delivered", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "how_many_order", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "number_of_past_returns", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "created_unboxing_video", type: "manual", output: { enabled: true, acceptedValues: [], description: "has the customer created an unboxing video.\nIf order is not delivered, set this to 'Not Applicable'", modality: [] },
        askUser: { enabled: true, prompt: "has the customer created an unboxing video", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "unboxing_video_sent", type: "manual", output: { enabled: true, acceptedValues: [], description: "If order is not delivered, set this to 'Not Applicable'\n\nif the user has not created an unboxing video, then set it to 'Not Applicable'.\n\nif the user has created an unboxing video\n - set it to Yes if user has sent unboxing video\n - set it to null if user has not sent unboxing video", modality: [] },
        askUser: { enabled: true, prompt: "ask the user to send the unboxing video.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "found_damage_in_product_image", type: "manual", output: { enabled: true, acceptedValues: [], description: "If order is not delivered, set this to 'Not Applicable'\n\ncheck if user has already provided images showing damage in the product. set this to true if the user has provided images of the damaged product. The damage in the product should be clearly visibly, only then set this to true\n\nif they have not sent the damaged product images, then set it to null.", modality: ["image"] },
        askUser: { enabled: true, prompt: "If user has not provided image of the damage, ask the user to send the image of the damage. If they have already sent an image and damage was not found, ask the user to provide a better photo of the damage", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "found_damaged_item_label_in_image", type: "manual", output: { enabled: true, acceptedValues: [], description: "Does the image show a readable item label of the damaged product. the label on the product should match the damaged item name.\n\nif the label on the product doesn't match the damaged item name, then set this to empty string.\n\nif the label on the product matches the damaged item name, then set this to 'yes'.\nIf order is not delivered, set this to 'Not Applicable'", modality: ["image"] },
        askUser: { enabled: true, prompt: "Image sent by user does not show the label of the product. Ask the user to provide another photo of the damaged item showing its label", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "product_name_matches_order", type: "manual", output: { enabled: true, acceptedValues: [], description: "Does the product in the image match the product name in the order?\nExample if the product name is 'T-shirt', then the product in the image should be a T-shirt.\nIf order is not delivered, set this to 'Not Applicable'.\n\nIf the product in the image matches the product name in the order, set this to 'true'.\n\nIf the product name in the image does not match the product name in the order, set this to 'false'.", modality: ["image"] },
        askUser: { enabled: true, prompt: "The product in the image does not appear to match the product in your order. Please confirm that the damaged product is the same as what you ordered.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "open_for_replacement", type: "manual", output: { enabled: true, acceptedValues: [], description: "If order is not delivered, set this to 'Not Applicable'\n\nIs the customer open to replacement?", modality: [] },
        askUser: { enabled: true, prompt: "Is the customer open to replacement? Do not offer refund as an option by yourself.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
    ],
  },
  { id: "BUY_PRODUCT", label: "Buy Product", icon: "🛒", color: "#16a34a",
    description: "Help customer browse, select, and complete a product purchase.",
    tags: ["buy", "purchase", "product"],
    completionInstruction: "Confirm the order has been placed successfully. Provide the order ID and expected delivery date.",
    dataFields: [{ key: "currentDateIST", value: "", description: "Current date" }],
    objectives: [
      { name: "product_search", type: "manual", output: { enabled: true, acceptedValues: [], description: "What product the customer is looking for" },
        askUser: { enabled: true, prompt: "Ask the customer what product they are looking for or browsing.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: true, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "product_selection", type: "manual", output: { enabled: true, acceptedValues: [], description: "The product selected by the customer including name, price, and ID" },
        askUser: { enabled: true, prompt: "Show matching products and ask the customer to select one.", responseType: "options", options: [], maxCount: 3, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: true } },
      { name: "shipping_address", type: "manual", output: { enabled: true, acceptedValues: [], description: "Customer's shipping address" },
        askUser: { enabled: true, prompt: "Ask for the delivery address.", responseType: "address_form", options: [], maxCount: 2, askAtLeastOnce: true, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "payment_method", type: "manual", output: { enabled: true, acceptedValues: ["cod", "prepaid", "upi"], description: "Payment method chosen" },
        askUser: { enabled: true, prompt: "Ask how they want to pay: COD, Prepaid, or UPI.", responseType: "options", options: ["COD", "Prepaid", "UPI"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "order_confirmation", type: "manual", output: { enabled: true, acceptedValues: ["confirmed", "cancelled"], description: "Order confirmed or cancelled" },
        askUser: { enabled: true, prompt: "Show order summary and ask the customer to confirm.", responseType: "options", options: ["Confirm", "Cancel"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
    ],
  },
  { id: "CANCEL_ORDER", label: "Cancel Order", icon: "❌", color: "#ef4444",
    description: "Process order cancellation request.",
    tags: ["cancel", "order"],
    completionInstruction: "Confirm the cancellation has been processed. Mention refund timeline if applicable.",
    dataFields: [{ key: "currentDateIST", value: "", description: "Current date" }],
    objectives: [
      { name: "has_recent_order", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Ask user to provide order id and phone number of contact detail from which the order was placed. If they have already provided these info, then tell them their order has not been processed yet and if they have placed order recently, wait for some time.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "cancellation_order_name", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Show user their most recent orders. Ask user which order they want to cancel. If there are no recent orders, ask them for the order id they want to cancel.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "order_name_valid", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Tell the user their order with the id could not be found. Ask them to provide order id again.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "is_order_fulfilled", type: "use_data", output: { enabled: true, acceptedValues: [], description: "Check if the order has already been fulfilled/shipped" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "cancellation_reason", type: "manual", output: { enabled: true, acceptedValues: [], description: "Why the customer wants to cancel" },
        askUser: { enabled: true, prompt: "Ask why they want to cancel the order.", responseType: "options", options: ["Changed mind", "Found cheaper", "Ordered wrong item", "Delivery too slow", "Other"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "cancellation_confirmation", type: "manual", output: { enabled: true, acceptedValues: ["yes", "no"], description: "Customer confirms cancellation" },
        askUser: { enabled: true, prompt: "Confirm with the customer that they want to proceed with cancellation.", responseType: "options", options: ["Yes, cancel", "No, keep order"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
    ],
  },
  { id: "RETURN_ORDER", label: "Return Order", icon: "↩️", color: "#f59e0b",
    description: "Process return requests for delivered orders.",
    tags: ["return", "order"],
    completionInstruction: "Confirm the return request has been initiated. Share the return shipping label if available.",
    dataFields: [{ key: "currentDateIST", value: "", description: "Current date" }],
    objectives: [
      { name: "order_id", type: "manual", output: { enabled: true, acceptedValues: [], description: "Order ID for return" },
        askUser: { enabled: true, prompt: "Ask which order the customer wants to return.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: true, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "return_items", type: "manual", output: { enabled: true, acceptedValues: [], description: "Items to return" },
        askUser: { enabled: true, prompt: "Show order items and ask which items to return.", responseType: "options", options: [], maxCount: 3, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "return_reason", type: "manual", output: { enabled: true, acceptedValues: [], description: "Reason for return" },
        askUser: { enabled: true, prompt: "Ask why they want to return.", responseType: "options", options: ["Defective", "Wrong item", "Not as described", "Changed mind", "Other"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
    ],
  },
  { id: "REFUND_ORDER", label: "Refund Order", icon: "💰", color: "#0891b2",
    description: "Process refund for an order or specific items.",
    tags: ["refund", "order"],
    completionInstruction: "Confirm the refund has been initiated. Mention the refund amount and expected timeline.",
    dataFields: [{ key: "currentDateIST", value: "", description: "Current date" }],
    objectives: [
      { name: "has_recent_order", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Ask user to provide order id and phone number of contact detail from which the order was placed.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "order_id", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Show user their most recent orders. Ask user for which order id they want a refund. If there are no recent orders, ask them for the order id.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "order_name_valid", type: "use_data", output: { enabled: true, acceptedValues: [], description: "" },
        askUser: { enabled: true, prompt: "Tell the user their order with the id could not be found. Ask them to provide order id again.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "products_to_refund", type: "use_data", output: { enabled: true, acceptedValues: [], description: "Which products the customer wants refunded" },
        askUser: { enabled: true, prompt: "Get details of order. If the order has multiple line items, show the list and ask which products to refund.", responseType: "text", options: [], maxCount: 3, askAtLeastOnce: false, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "is_product_delivered", type: "use_data", output: { enabled: true, acceptedValues: [], description: "Is the product delivered" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "reason_for_refund", type: "manual", output: { enabled: true, acceptedValues: [], description: "Refund reason" },
        askUser: { enabled: true, prompt: "Ask why they need a refund.", responseType: "options", options: ["Defective product", "Wrong item received", "Not as described", "Late delivery", "Changed mind", "Other"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
      { name: "delivery_days_ago", type: "use_data", output: { enabled: true, acceptedValues: [], description: "How many days ago the product was delivered" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "how_many_order", type: "use_data", output: { enabled: true, acceptedValues: [], description: "Number of orders by this customer" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "number_of_past_returns", type: "use_data", output: { enabled: true, acceptedValues: [], description: "Number of past returns by this customer" },
        askUser: { enabled: false, prompt: "", responseType: "text", options: [], maxCount: 0, askAtLeastOnce: false, buttonOption: null, followupPrompt: "", standalone: false, sendImage: false } },
      { name: "open_to_exchange", type: "manual", output: { enabled: true, acceptedValues: [], description: "Is the customer open to exchange instead of refund" },
        askUser: { enabled: true, prompt: "Ask the customer if they would be open to an exchange instead of a refund.", responseType: "options", options: ["Yes, exchange", "No, refund only"], maxCount: 2, askAtLeastOnce: true, buttonOption: "quick_reply", followupPrompt: "", standalone: false, sendImage: false } },
    ],
  },
  { id: "EXCHANGE_PRODUCT_ORDER", label: "Exchange Product", icon: "🔄", color: "#7c3aed", description: "Exchange a product for a different size/color/variant.", tags: ["exchange"], completionInstruction: "Confirm exchange request submitted.", dataFields: [], objectives: [] },
  { id: "PRODUCT_RECOMMENDATION", label: "Product Recommendation", icon: "⭐", color: "#0d9488", description: "Recommend products based on customer preferences.", tags: ["recommend", "product"], completionInstruction: "Hope you found the right product!", dataFields: [], objectives: [] },
  { id: "COD_ACCEPTED", label: "COD Accepted", icon: "✅", color: "#16a34a", description: "Cash on delivery order accepted.", tags: ["cod"], completionInstruction: "COD order confirmed.", dataFields: [], objectives: [] },
  { id: "COD_REJECTED", label: "COD Rejected", icon: "🚫", color: "#dc2626", description: "Cash on delivery order rejected.", tags: ["cod"], completionInstruction: "COD is not available for this order.", dataFields: [], objectives: [] },
  { id: "PRODUCT_NOT_RECIEVED", label: "Product Not Received", icon: "📭", color: "#ea580c", description: "Customer hasn't received their order yet.", tags: ["not-received"], completionInstruction: "We'll look into the delivery status.", dataFields: [], objectives: [] },
  { id: "CHANGE_SHIPPING_DETAILS", label: "Change Shipping Details", icon: "📍", color: "#2563eb", description: "Update shipping address or contact details for an order.", tags: ["shipping", "address"], completionInstruction: "Shipping details updated.", dataFields: [], objectives: [] },
  { id: "STORE_LOCATOR", label: "Store Locator", icon: "🗺️", color: "#4f46e5", description: "Help find nearest physical store.", tags: ["store", "location"], completionInstruction: "Here are the nearest stores.", dataFields: [], objectives: [] },
  { id: "RECOMMEND_PRODUCT", label: "Recommend Product", icon: "💡", color: "#a855f7", description: "AI-powered product recommendation.", tags: ["recommend"], completionInstruction: "Recommended products shown.", dataFields: [], objectives: [] },
  { id: "MISSING_PRODUCT_ORDER", label: "Missing Product", icon: "❓", color: "#d97706", description: "Items missing from a delivered order.", tags: ["missing", "order"], completionInstruction: "Missing item claim submitted.", dataFields: [], objectives: [] },
  { id: "EXPIRED_PRODUCT_ORDER", label: "Expired Product", icon: "⏰", color: "#b91c1c", description: "Received expired/spoiled product.", tags: ["expired"], completionInstruction: "Expired product complaint registered.", dataFields: [], objectives: [] },
  { id: "INCORRECT_PRODUCT_ORDER", label: "Incorrect Product", icon: "🔀", color: "#9333ea", description: "Received wrong product.", tags: ["incorrect", "wrong-product"], completionInstruction: "Incorrect product complaint registered.", dataFields: [], objectives: [] },
];

/* helper: normalize legacy transition format */
const normTransition = (tr) => {
  if (tr.conditions) return tr;
  const cond = tr.condition || { operator: "equals", value: "" };
  return {
    ...tr,
    conditions: [cond],
    type: tr.action === "complete_resolve" ? "complete" : tr.action === "transition_to_task" ? "task" : (tr.type || "task"),
  };
};

/* ── SVG Icons ── */
const BackIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const ChevronIcon = ({ open }) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}><polyline points="6 9 12 15 18 9"/></svg>;
const TrashIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const UpIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>;
const DownIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>;
const PlusIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const GraphIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="9" y="15" width="6" height="6" rx="1"/><line x1="9" y1="6" x2="15" y2="6"/><line x1="12" y1="9" x2="12" y2="15"/></svg>;
const CloseIcon2 = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>;

/* ── Label + input row used in sub-sections ── */
function FRow({ label, hint, children, stretch }) {
  return (
    <div className="te-frow" style={stretch ? { alignItems: "flex-start" } : {}}>
      <label className="te-frow-label">{label}{hint && <span className="te-hint"> — {hint}</span>}</label>
      <div className="te-frow-field">{children}</div>
    </div>
  );
}

/* ── Chip-list input (comma-separated tags) ── */
function ChipInput({ values = [], onChange, placeholder }) {
  const [inputVal, setInputVal] = useState("");
  const add = (raw) => {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...new Set([...values, ...parts])];
    onChange(next);
    setInputVal("");
  };
  return (
    <div className="chip-input-wrap">
      {values.map((v) => (
        <span key={v} className="chip-pill">
          {v}
          <button className="chip-x" onClick={() => onChange(values.filter((t) => t !== v))}>×</button>
        </span>
      ))}
      <input
        className="chip-inner-input"
        value={inputVal}
        onChange={(e) => setInputVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(inputVal); } }}
        onBlur={() => { if (inputVal.trim()) add(inputVal); }}
        placeholder={values.length === 0 ? placeholder : ""}
      />
    </div>
  );
}

/* ── Type badge ── */
const TYPE_META = {
  manual: { label: "Manual", color: "#4f46e5", bg: "#ede9fe" },
  use_data: { label: "Use Data", color: "#0284c7", bg: "#e0f2fe" },
  execute_action: { label: "Execute Action", color: "#d97706", bg: "#fef3c7" },
};

function TypeBadge({ type }) {
  const m = TYPE_META[type] || { label: type, color: "#6b7280", bg: "#f3f4f6" };
  return <span className="te-type-badge" style={{ color: m.color, background: m.bg }}>{m.label}</span>;
}

/* ── Objective Card ── */
function ObjectiveCard({
  obj, idx, total, expanded,
  onToggle, onMove, onRemove,
  onPatch, onPatchNested,
  onAddChild, onPatchChild, onRemoveChild,
  onAddTrans, onPatchTrans, onRemoveTrans,
  dataPoints, allTasks, taskObjectiveNames,
}) {
  const RESPONSE_TYPES = [
    { value: "text",                 label: "Text" },
    { value: "options",              label: "Options (Dropdown / Quick Reply)" },
    { value: "number",               label: "Number" },
    { value: "address_form",         label: "Address Form" },
    { value: "ask_location",         label: "Ask Location" },
    { value: "flow_form",            label: "Flow Form (WhatsApp)" },
    { value: "product_recommendation", label: "Product Recommendation" },
    { value: "quick_reply",          label: "Quick Reply Buttons" },
  ];

  const OPERATORS = ["equals", "not_equals", "greater_than", "less_than", "contains", "not_empty", "is_null"];

  /* normalize transitions for backward compat */
  const transitions = (obj.transitions || []).map(normTransition);

  return (
    <div className={"te-obj-card" + (expanded ? " expanded" : "")}>
      {/* Collapsed row */}
      <div className="te-obj-header" onClick={() => onToggle(idx)}>
        <span className="te-obj-num">{idx + 1}</span>
        <span className="te-obj-name">{obj.name || <em style={{ color: "#9ca3af" }}>unnamed</em>}</span>
        <TypeBadge type={obj.type} />
        {obj.assignToHumanAgent && (
          <span className="te-obj-meta-badge" style={{ background: "#fef3c7", color: "#d97706" }}>Human Agent</span>
        )}
        {(obj.childConditions || []).length > 0 && (
          <span className="te-obj-meta-badge">
            {obj.childConditions.length} condition{obj.childConditions.length !== 1 ? "s" : ""}
          </span>
        )}
        {transitions.length > 0 && (
          <span className="te-obj-meta-badge te-obj-meta-trans">
            {transitions.length} transition{transitions.length !== 1 ? "s" : ""}
          </span>
        )}
        <span className="te-obj-chevron"><ChevronIcon open={expanded} /></span>
      </div>

      {expanded && (
        <div className="te-obj-body">
          {/* Move / Remove toolbar */}
          <div className="te-obj-toolbar">
            <button className="te-icon-btn" onClick={() => onMove(idx, -1)} disabled={idx === 0} title="Move up"><UpIcon /></button>
            <button className="te-icon-btn" onClick={() => onMove(idx, 1)} disabled={idx === total - 1} title="Move down"><DownIcon /></button>
            <div style={{ flex: 1 }} />
            <button className="te-icon-btn te-icon-btn-danger" onClick={() => onRemove(idx)} title="Remove objective"><TrashIcon /></button>
          </div>

          {/* Name */}
          <FRow label="Parameter Name" hint="unique key used in conditions and @references">
            <input className="te-input" value={obj.name} onChange={(e) => onPatch(idx, { name: e.target.value })} placeholder="e.g. order_id" />
          </FRow>

          {/* Data Source Mode — radio buttons like original */}
          <div className="te-subsection">
            <div className="te-subsection-title">Data Source</div>
            <div className="te-radio-group">
              {[
                { value: "manual", label: "Manual" },
                { value: "use_data", label: "Use Data" },
                { value: "execute_action", label: "Execute Action" },
              ].map((opt) => (
                <label key={opt.value} className={"te-radio-pill" + (obj.type === opt.value ? " active" : "")}>
                  <input type="radio" name={`dsm_${obj._id}`} value={opt.value} checked={obj.type === opt.value}
                    onChange={() => onPatch(idx, { type: opt.value, dataPointId: opt.value === "manual" ? null : obj.dataPointId })} />
                  {opt.label}
                </label>
              ))}
            </div>
            <div className="te-field-hint">Choose how to populate this objective's value</div>
          </div>

          {/* Use Data / Execute Action — data point selector */}
          {(obj.type === "use_data" || obj.type === "execute_action") && (
            <div className="te-subsection">
              <div className="te-subsection-title">{obj.type === "use_data" ? "Data Point" : "Action"}</div>
              <FRow label={obj.type === "use_data" ? "Select Data Point" : "Select Action"}>
                <select className="te-input" value={obj.dataPointId || ""} onChange={(e) => onPatch(idx, { dataPointId: e.target.value || null })}>
                  <option value="">— Select —</option>
                  {dataPoints.map((dp) => (
                    <option key={dp._id} value={dp._id}>{dp.name}</option>
                  ))}
                </select>
              </FRow>
              {obj.dataPointId && (
                <div className="te-use-data-note">
                  ℹ This objective's value will be automatically populated from the selected {obj.type === "use_data" ? "data point" : "action"}.
                </div>
              )}
            </div>
          )}

          {/* Assign to Human Agent */}
          <div className="te-subsection">
            <div className="te-subsection-title-row">
              <span className="te-subsection-title">Human Agent</span>
              <label className="te-toggle-row">
                <input type="checkbox" checked={obj.assignToHumanAgent ?? false}
                  onChange={(e) => onPatch(idx, { assignToHumanAgent: e.target.checked })} />
                <span className="te-toggle-label">Assign to Human Agent</span>
              </label>
            </div>
            <div className="te-field-hint">This objective will be handled by a human agent instead of AI</div>
            {obj.assignToHumanAgent && (
              <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                <FRow label="Handover Message" stretch>
                  <textarea className="te-input te-textarea" value={obj.humanAgentInstruction || ""}
                    onChange={(e) => onPatch(idx, { humanAgentInstruction: e.target.value })}
                    rows={2} placeholder="Instructions for the human agent…" />
                </FRow>
                <FRow label="Accepted Values" hint="comma-separated">
                  <input className="te-input" value={(obj.humanAgentValues || []).join(", ")}
                    onChange={(e) => onPatch(idx, { humanAgentValues: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                    placeholder="e.g. resolved, escalated" />
                </FRow>
                <FRow label="Agent Hint">
                  <input className="te-input" value={obj.humanAgentHint || ""}
                    onChange={(e) => onPatch(idx, { humanAgentHint: e.target.value })}
                    placeholder="Hint displayed to the agent" />
                </FRow>
                <FRow label="Agent Team Tags" hint="comma-separated">
                  <input className="te-input" value={(obj.humanAgentTaskTags || []).join(", ")}
                    onChange={(e) => onPatch(idx, { humanAgentTaskTags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                    placeholder="e.g. support, billing" />
                </FRow>
              </div>
            )}
          </div>

          {/* Parent Condition */}
          {taskObjectiveNames.length > 0 && idx > 0 && (
            <div className="te-subsection">
              <div className="te-subsection-title">Parent Condition</div>
              <FRow label="Link to Parent Condition">
                <select className="te-input" value={obj.parentConditionId || ""} onChange={(e) => onPatch(idx, { parentConditionId: e.target.value || null })}>
                  <option value="">— None —</option>
                  {taskObjectiveNames.filter((_, oi) => oi < idx).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </FRow>
              <div className="te-field-hint">Link this objective to a condition defined on a prior objective</div>
            </div>
          )}

          {/* Output configuration */}
          {obj.type === "manual" && !obj.assignToHumanAgent && (
            <div className="te-subsection">
              <div className="te-subsection-title-row">
                <span className="te-subsection-title">Output</span>
                <label className="te-toggle-row">
                  <input type="checkbox" checked={obj.output?.enabled ?? true} onChange={(e) => onPatchNested(idx, "output", { enabled: e.target.checked })} />
                  <span className="te-toggle-label">Collect output</span>
                </label>
              </div>
              {(obj.output?.enabled ?? true) && (
                <>
                  <FRow label="Accepted Values" hint="comma-separated; leave empty for free text">
                    <input className="te-input"
                      value={Array.isArray(obj.output?.acceptedValues) ? obj.output.acceptedValues.join(", ") : ""}
                      onChange={(e) => onPatchNested(idx, "output", { acceptedValues: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                      placeholder="e.g. replacement, refund, cancel" />
                  </FRow>
                  {/* Advanced Multimodal */}
                  <div className="te-checkbox-row" style={{ marginBottom: 8 }}>
                    <label>
                      <input type="checkbox"
                        checked={Array.isArray(obj.output?.modality) && obj.output.modality.length > 0}
                        onChange={(e) => onPatchNested(idx, "output", { modality: e.target.checked ? ["image"] : [] })} />
                      Advanced Multimodal
                    </label>
                  </div>
                  {Array.isArray(obj.output?.modality) && obj.output.modality.length > 0 && (
                    <FRow label="Modalities">
                      <div style={{ display: "flex", gap: 12 }}>
                        {[{ value: "pdf", label: "PDF" }, { value: "image", label: "Image" }].map((mod) => (
                          <label key={mod.value} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                            <input type="checkbox" checked={(obj.output?.modality || []).includes(mod.value)}
                              onChange={(e) => {
                                const cur = obj.output?.modality || [];
                                onPatchNested(idx, "output", { modality: e.target.checked ? [...cur, mod.value] : cur.filter((m) => m !== mod.value) });
                              }} />
                            {mod.label}
                          </label>
                        ))}
                      </div>
                    </FRow>
                  )}
                  <FRow label="Describe Output" stretch>
                    <textarea className="te-input te-textarea" value={obj.output?.description || ""}
                      onChange={(e) => onPatchNested(idx, "output", { description: e.target.value })}
                      rows={3} placeholder="Describe how the AI should extract/format this value. Type @ to reference other params." />
                  </FRow>
                </>
              )}
            </div>
          )}

          {/* Ask User */}
          {obj.type === "manual" && !obj.assignToHumanAgent && (
            <div className="te-subsection">
              <div className="te-subsection-title-row">
                <span className="te-subsection-title">Ask User</span>
                <label className="te-toggle-row">
                  <input type="checkbox" checked={obj.askUser?.enabled ?? true} onChange={(e) => onPatchNested(idx, "askUser", { enabled: e.target.checked })} />
                  <span className="te-toggle-label">Enable ask user</span>
                </label>
              </div>
              {(obj.askUser?.enabled ?? true) && (
                <>
                  <FRow label="What to ask" stretch>
                    <textarea className="te-input te-textarea" value={obj.askUser?.prompt || ""}
                      onChange={(e) => onPatchNested(idx, "askUser", { prompt: e.target.value })}
                      rows={3} placeholder="What to ask the user. Type @ to reference other params." />
                  </FRow>
                  <div className="te-section-grid2">
                    <FRow label="Response Type">
                      <select className="te-input" value={obj.askUser?.responseType || "text"} onChange={(e) => onPatchNested(idx, "askUser", { responseType: e.target.value })}>
                        {RESPONSE_TYPES.map((rt) => <option key={rt.value} value={rt.value}>{rt.label}</option>)}
                      </select>
                    </FRow>
                    <FRow label="Button Option">
                      <select className="te-input" value={obj.askUser?.buttonOption || ""} onChange={(e) => onPatchNested(idx, "askUser", { buttonOption: e.target.value || null })}>
                        <option value="">— None —</option>
                        <option value="quick_reply">Quick Reply</option>
                        <option value="list">List</option>
                      </select>
                    </FRow>
                  </div>

                  {/* Static options */}
                  {(obj.askUser?.responseType === "options" || obj.askUser?.responseType === "quick_reply" || obj.askUser?.buttonOption) && (
                    <FRow label="Selectable Options" hint="comma-separated static list">
                      <div>
                        <input className="te-input"
                          value={(obj.askUser?.options || []).join(", ")}
                          onChange={(e) => onPatchNested(idx, "askUser", { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                          placeholder="e.g. Replacement, Refund, Exchange" />
                        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                          {[["Yes / No", "Yes, No"], ["True / False", "True, False"]].map(([label, val]) => (
                            <button key={label} className="te-preset-btn" onClick={() => onPatchNested(idx, "askUser", { options: val.split(", ") })}>{label}</button>
                          ))}
                        </div>
                      </div>
                    </FRow>
                  )}

                  {/* Options from data point */}
                  <FRow label="Options from Data" hint="dynamic list from data point">
                    <select className="te-input" value={obj.askUser?.optionsFromData || ""} onChange={(e) => onPatchNested(idx, "askUser", { optionsFromData: e.target.value || null })}>
                      <option value="">— None (use static options) —</option>
                      {dataPoints.map((dp) => <option key={dp._id} value={dp.name}>{dp.name}</option>)}
                    </select>
                  </FRow>

                  <div className="te-section-grid2">
                    <FRow label="Max Ask Count">
                      <input type="number" min={1} max={20} className="te-input" value={obj.askUser?.maxCount ?? 3} onChange={(e) => onPatchNested(idx, "askUser", { maxCount: Number(e.target.value) })} />
                    </FRow>
                    <FRow label="Follow-up Prompt">
                      <input className="te-input" value={obj.askUser?.followupPrompt || ""}
                        onChange={(e) => onPatchNested(idx, "askUser", { followupPrompt: e.target.value })}
                        placeholder="Prompt if user doesn't answer" />
                    </FRow>
                  </div>

                  <div style={{ display: "flex", gap: 20, marginTop: 8 }}>
                    <label className="te-toggle-row">
                      <input type="checkbox" checked={obj.askUser?.askAtLeastOnce ?? false} onChange={(e) => onPatchNested(idx, "askUser", { askAtLeastOnce: e.target.checked })} />
                      <span className="te-toggle-label">Ask at least once</span>
                    </label>
                    <label className="te-toggle-row">
                      <input type="checkbox" checked={obj.askUser?.standalone ?? false} onChange={(e) => onPatchNested(idx, "askUser", { standalone: e.target.checked })} />
                      <span className="te-toggle-label">Standalone</span>
                    </label>
                    <label className="te-toggle-row">
                      <input type="checkbox" checked={obj.askUser?.sendImage ?? false} onChange={(e) => onPatchNested(idx, "askUser", { sendImage: e.target.checked })} />
                      <span className="te-toggle-label">Send Image</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Child Conditions */}
          <div className="te-subsection">
            <div className="te-subsection-title-row">
              <span className="te-subsection-title">Parent Conditions <span className="te-count-badge">{(obj.childConditions || []).length}</span></span>
              <button className="te-add-link" onClick={() => onAddChild(idx)}><PlusIcon /> Add Condition</button>
            </div>
            {!obj.name && <div className="te-field-hint" style={{ color: "#d97706" }}>Please set a parameter name before adding conditions</div>}
            {(obj.childConditions || []).map((cc, ci) => (
              <div key={cc._id || ci} className="te-condition-card">
                {/* Condition Type Radio */}
                <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
                  <label className={"te-radio-pill sm" + ((cc.conditionType || (cc.isRequiredCondition ? "required" : "assign")) === "assign" ? " active" : "")}>
                    <input type="radio" checked={(cc.conditionType || (cc.isRequiredCondition ? "required" : "assign")) === "assign"}
                      onChange={() => onPatchChild(idx, ci, { conditionType: "assign", isRequiredCondition: false })} />
                    Assign child
                  </label>
                  <label className={"te-radio-pill sm" + ((cc.conditionType || (cc.isRequiredCondition ? "required" : "assign")) === "required" ? " active" : "")}>
                    <input type="radio" checked={(cc.conditionType || (cc.isRequiredCondition ? "required" : "assign")) === "required"}
                      onChange={() => onPatchChild(idx, ci, { conditionType: "required", isRequiredCondition: true })} />
                    Required Gate
                  </label>
                </div>
                <div className="te-condition-row">
                  <div className="te-fg te-fg-sm">
                    <label className="te-label-sm">Label</label>
                    <input className="te-input" value={cc.label || ""} onChange={(e) => onPatchChild(idx, ci, { label: e.target.value })} placeholder="Condition label" />
                  </div>
                  <div className="te-fg te-fg-sm">
                    <label className="te-label-sm">Operator</label>
                    <select className="te-input" value={cc.operator} onChange={(e) => onPatchChild(idx, ci, { operator: e.target.value })}>
                      {CONDITION_OPERATORS.map((op) => <option key={op.value} value={op.value}>{op.label}</option>)}
                    </select>
                  </div>
                  {!noValueOps.includes(cc.operator) && (
                    <div className="te-fg">
                      <label className="te-label-sm">Value</label>
                      <input className="te-input" value={cc.value || ""} onChange={(e) => onPatchChild(idx, ci, { value: e.target.value })} placeholder="expected value" />
                    </div>
                  )}
                  {noValueOps.includes(cc.operator) && (
                    <div className="te-fg"><label className="te-label-sm">&nbsp;</label><div className="te-field-hint">Value not required</div></div>
                  )}
                  <button className="te-icon-btn te-icon-btn-danger" style={{ marginTop: 18 }} onClick={() => onRemoveChild(idx, ci)}><TrashIcon /></button>
                </div>
                {/* Child objectives for "assign" type */}
                {(cc.conditionType || (cc.isRequiredCondition ? "required" : "assign")) === "assign" && (
                  <div style={{ marginTop: 8 }}>
                    <label className="te-label-sm">Child Objectives (enabled when condition met)</label>
                    <select className="te-input" multiple value={cc.childObjectives || []}
                      onChange={(e) => onPatchChild(idx, ci, { childObjectives: Array.from(e.target.selectedOptions, (o) => o.value) })}
                      style={{ minHeight: 60 }}>
                      {taskObjectiveNames.filter((n) => n !== obj.name).map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                    <div className="te-field-hint">These objectives will be enabled when the condition is met</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Transitions */}
          <div className="te-subsection">
            <div className="te-subsection-title-row">
              <span className="te-subsection-title">Transitions <span className="te-count-badge">{transitions.length}</span></span>
              <button className="te-add-link" onClick={() => onAddTrans(idx)}><PlusIcon /> Add Transition</button>
            </div>
            {!obj.name && <div className="te-field-hint" style={{ color: "#d97706" }}>Please set a parameter name before adding transitions</div>}
            <p className="te-hint-p">Define what happens when condition(s) on this objective's value are met.</p>
            {transitions.map((tr, ti) => (
              <div key={tr._id || ti} className="te-condition-card">
                {/* AND Conditions */}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <label className="te-label-sm">Conditions (AND)</label>
                    <button className="te-add-link" style={{ fontSize: 11 }} onClick={() => {
                      const conds = [...(tr.conditions || []), { operator: "equals", value: "" }];
                      onPatchTrans(idx, ti, { conditions: conds });
                    }}><PlusIcon /> Add Condition</button>
                  </div>
                  <div className="te-field-hint" style={{ marginBottom: 6 }}>All conditions must be satisfied for this transition to trigger</div>
                  {(tr.conditions || []).map((cond, ci) => (
                    <div key={ci} className="te-condition-row" style={{ marginBottom: 4 }}>
                      {ci > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: "#4f46e5", minWidth: 30, textAlign: "center" }}>AND</span>}
                      <div className="te-fg te-fg-sm">
                        <select className="te-input" value={cond.operator || "equals"} onChange={(e) => {
                          const conds = [...tr.conditions]; conds[ci] = { ...conds[ci], operator: e.target.value };
                          onPatchTrans(idx, ti, { conditions: conds });
                        }}>
                          {CONDITION_OPERATORS.map((op) => <option key={op.value} value={op.value}>{op.label}</option>)}
                        </select>
                      </div>
                      {!noValueOps.includes(cond.operator) && cond.operator !== "in" && (
                        <div className="te-fg">
                          <input className="te-input" value={cond.value || ""} onChange={(e) => {
                            const conds = [...tr.conditions]; conds[ci] = { ...conds[ci], value: e.target.value };
                            onPatchTrans(idx, ti, { conditions: conds });
                          }} placeholder="value" />
                        </div>
                      )}
                      {cond.operator === "in" && (
                        <div className="te-fg">
                          <input className="te-input" value={cond.value || ""} onChange={(e) => {
                            const conds = [...tr.conditions]; conds[ci] = { ...conds[ci], value: e.target.value };
                            onPatchTrans(idx, ti, { conditions: conds });
                          }} placeholder="comma-separated values" />
                        </div>
                      )}
                      {noValueOps.includes(cond.operator) && (
                        <div className="te-fg"><span className="te-field-hint">Value not required</span></div>
                      )}
                      {(tr.conditions || []).length > 1 && (
                        <button className="te-icon-btn te-icon-btn-danger" onClick={() => {
                          const conds = tr.conditions.filter((_, i) => i !== ci);
                          onPatchTrans(idx, ti, { conditions: conds });
                        }}><TrashIcon /></button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Transition Type Radio */}
                <div style={{ marginBottom: 10 }}>
                  <label className="te-label-sm">Transition Type</label>
                  <div className="te-radio-group" style={{ marginTop: 4 }}>
                    {[
                      { value: "task", label: "Transition to Task" },
                      { value: "complete", label: "Complete & Resolve" },
                      { value: "reply", label: "Reply & Proceed" },
                    ].map((opt) => (
                      <label key={opt.value} className={"te-radio-pill sm" + ((tr.type || "task") === opt.value ? " active" : "")}>
                        <input type="radio" name={`ttype_${tr._id}`} value={opt.value}
                          checked={(tr.type || "task") === opt.value}
                          onChange={() => onPatchTrans(idx, ti, { type: opt.value })} />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Type-specific fields */}
                {(tr.type || "task") === "task" && (
                  <FRow label="Next Task">
                    <select className="te-input" value={tr.targetTaskId || ""} onChange={(e) => onPatchTrans(idx, ti, { targetTaskId: e.target.value || null })}>
                      <option value="">— Select Task —</option>
                      {allTasks.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                  </FRow>
                )}
                {(tr.type || "task") === "complete" && (
                  <div>
                    <FRow label="Completion Prompt" stretch>
                      <textarea className="te-input te-textarea" value={tr.completionPrompt || ""}
                        onChange={(e) => onPatchTrans(idx, ti, { completionPrompt: e.target.value })}
                        rows={2} placeholder="Message to send. Type @ to reference other params." />
                    </FRow>
                    <div className="te-checkbox-row" style={{ marginTop: 6 }}>
                      <label>
                        <input type="checkbox" checked={tr.standalone ?? false}
                          onChange={(e) => onPatchTrans(idx, ti, { standalone: e.target.checked })} />
                        Standalone — Run completion prompt independently
                      </label>
                    </div>
                  </div>
                )}
                {(tr.type || "task") === "reply" && (
                  <div>
                    <FRow label="Reply Prompt" stretch>
                      <textarea className="te-input te-textarea" value={tr.replyPrompt || ""}
                        onChange={(e) => onPatchTrans(idx, ti, { replyPrompt: e.target.value })}
                        rows={2} placeholder="Reply to send. Type @ to reference params. Task will continue." />
                    </FRow>
                    <div className="te-field-hint">The reply will be sent and the task will continue processing.</div>
                    <div className="te-checkbox-row" style={{ marginTop: 6 }}>
                      <label>
                        <input type="checkbox" checked={tr.standalone ?? false}
                          onChange={(e) => onPatchTrans(idx, ti, { standalone: e.target.checked })} />
                        Standalone — Reuse generated response across conversation
                      </label>
                    </div>
                  </div>
                )}

                <div style={{ marginTop: 10, textAlign: "right" }}>
                  <button className="te-add-link" style={{ color: "#dc2626" }} onClick={() => onRemoveTrans(idx, ti)}>
                    <TrashIcon /> Remove Transition
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Required */}
          <div className="te-checkbox-row" style={{ marginTop: 12 }}>
            <label>
              <input type="checkbox" checked={obj.isRequired ?? true} onChange={(e) => onPatch(idx, { isRequired: e.target.checked })} />
              Required objective (task cannot complete without this value)
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================================================================
   MINI WORKFLOW GRAPH — DAG visualization with auto-layout
   Supports horizontal (LTR) and vertical (top-down) directions.
   Branches are laid out based on childConditions & transitions.
   ================================================================= */
function MiniGraph({ objectives, allTasks, dataPoints, selectedIdx, onSelectNode, onDeleteNode, onAddAfter, onRenameNode, onChangeType, onAddObjective }) {
  const [hoveredNode, setHoveredNode] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [editingIdx, setEditingIdx] = useState(null);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("");

  /* resolve dataPointId → name */
  const dpMap = useMemo(() => {
    const m = {};
    (dataPoints || []).forEach((dp) => { m[dp._id] = dp.name; });
    return m;
  }, [dataPoints]);

  const layout = useMemo(() => {
    if (objectives.length === 0) return null;
    const n = objectives.length;
    const objNameToIdx = {};
    objectives.forEach((o, i) => { if (o.name) objNameToIdx[o.name] = i; });

    /* — Build adjacency from childConditions & sequential order — */
    const childEdges = Array.from({ length: n }, () => []);
    const parentCnt = new Array(n).fill(0);
    const conditionalSet = new Set();

    objectives.forEach((obj, i) => {
      (obj.childConditions || []).forEach((cc) => {
        if (!cc.sourceObjective) return;
        const srcName = cc.sourceObjective.split(".")[0];
        const srcIdx = objNameToIdx[srcName];
        if (srcIdx !== undefined && srcIdx !== i) {
          conditionalSet.add(i);
          childEdges[srcIdx].push({ idx: i, label: `${cc.operator} "${cc.value}"` });
          parentCnt[i]++;
        }
      });
    });

    let prevSeq = -1;
    for (let i = 0; i < n; i++) {
      if (!conditionalSet.has(i)) {
        if (prevSeq >= 0) {
          childEdges[prevSeq].push({ idx: i, label: "" });
          parentCnt[i]++;
        }
        prevSeq = i;
      }
    }

    /* — Topological layering (longest-path) — */
    const layer = new Array(n).fill(0);
    const inDeg = [...parentCnt];
    const q = [];
    for (let i = 0; i < n; i++) { if (inDeg[i] === 0) q.push(i); }
    if (q.length === 0) q.push(0);
    const seen = new Set(q);
    let qi = 0;
    while (qi < q.length) {
      const c = q[qi++];
      childEdges[c].forEach(({ idx: j }) => {
        layer[j] = Math.max(layer[j], layer[c] + 1);
        inDeg[j]--;
        if (inDeg[j] <= 0 && !seen.has(j)) { seen.add(j); q.push(j); }
      });
    }
    for (let i = 0; i < n; i++) { if (!seen.has(i)) { layer[i] = i; seen.add(i); } }

    const maxLayer = Math.max(...layer);
    const layerBuckets = Array.from({ length: maxLayer + 1 }, () => []);
    for (let i = 0; i < n; i++) layerBuckets[layer[i]].push(i);

    /* — Assign slot within each layer — */
    const slot = new Array(n).fill(0);
    layerBuckets.forEach((bucket) => {
      bucket.forEach((idx, j) => { slot[idx] = j - (bucket.length - 1) / 2; });
    });
    const minSlot = Math.min(...slot);
    slot.forEach((_, i) => { slot[i] -= minSlot; });

    /* — Gather render edges (for transitions) — */
    const renderEdges = [];
    for (let i = 0; i < n; i++) {
      childEdges[i].forEach(({ idx: j, label }) => {
        renderEdges.push({ from: i, to: j, label, type: "flow" });
      });
      (objectives[i].transitions || []).map(normTransition).forEach((tr) => {
        const condParts = (tr.conditions || []).map((c) =>
          noValueOps.includes(c.operator) ? c.operator : `${c.operator} "${c.value}"`
        );
        const condLabel = condParts.join(" & ");
        if (tr.type === "complete" || tr.action === "complete_resolve") {
          renderEdges.push({ from: i, to: -1, label: condLabel || "", type: "complete" });
        } else if ((tr.type || "task") === "task" && tr.targetTaskId) {
          const ext = allTasks.find((t) => t._id === tr.targetTaskId);
          renderEdges.push({ from: i, to: -2, label: condLabel, type: "external", targetName: ext?.name || tr.targetTaskId });
        }
      });
    }

    /* — Vertical layout: Origin at top, objectives, Completion at bottom — */
    const nodeW = 220;
    const nodeH = 90;
    const gapX = 80;
    const gapY = 32;
    const pad = 50;
    const originH = 36; /* Origin terminal node height */
    const compH = 36;   /* Completion terminal node height */

    /* Origin position */
    const originY = pad;
    const objectivesStartY = originY + originH + gapY;

    /* Objective positions — layer offset +1 because Origin takes layer 0 */
    const positions = new Array(n);
    for (let i = 0; i < n; i++) {
      positions[i] = {
        x: pad + slot[i] * (nodeW + gapX),
        y: objectivesStartY + layer[i] * (nodeH + gapY),
      };
    }

    /* Completion position */
    const lastObjY = Math.max(...positions.map((p) => p.y));
    const compY = lastObjY + nodeH + gapY;

    /* Center everything horizontally — find min/max X and center Origin + Completion */
    const allXs = positions.map((p) => p.x);
    const minX = Math.min(...allXs);
    const maxX = Math.max(...allXs);
    const centerX = (minX + maxX + nodeW) / 2;
    const originX = centerX - 50; /* origin node width = 100 */
    const compX = centerX - 50;   /* completion node width = 100 */

    /* SVG size */
    const svgW = Math.max(maxX + nodeW + pad + 140, 400);
    const svgH = compY + compH + pad + 40;

    return {
      nodes: objectives.map((o, i) => ({
        ...positions[i], id: o._id || i, name: o.name || `obj_${i}`,
        type: o.type, index: i, isConditional: conditionalSet.has(i),
        hasOutput: o.output?.enabled !== false,
        hasAskUser: o.askUser?.enabled === true,
        dpName: o.dataPointId ? (dpMap[o.dataPointId] || o.dataPointId) : null,
      })),
      edges: renderEdges,
      svgW, svgH, nodeW, nodeH,
      originX, originY, originW: 100, originH,
      compX, compY, compW: 100, compH,
      branchCount: Math.max(...layerBuckets.map((b) => b.length)),
    };
  }, [objectives, allTasks, dpMap]);

  if (objectives.length === 0) {
    return (
      <div className="te-empty-inline" style={{ padding: 40, textAlign: "center" }}>
        <div style={{ color: "#9ca3af", marginBottom: 12 }}>Add objectives to see the graph</div>
        {onAddObjective && (
          <button className="btn-primary" onClick={onAddObjective} style={{ fontSize: 12, padding: "5px 14px" }}>
            <PlusIcon /> Add First Objective
          </button>
        )}
      </div>
    );
  }
  if (!layout) return null;

  const { nodes, edges, svgW, svgH, nodeW, nodeH, originX, originY, originW, originH: oH, compX, compY, compW, compH: cH } = layout;
  const typeColors = { manual: "#4f46e5", use_data: "#0284c7", execute_action: "#d97706" };

  /* — Vertical edge path builder — */
  const edgePath = (fromX, fromY, fromW, fromH, toX, toY, toW) => {
    const x1 = fromX + fromW / 2, y1 = fromY + fromH;
    const x2 = toX + toW / 2, y2 = toY;
    const my = (y1 + y2) / 2;
    return { d: `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`, mx: (x1 + x2) / 2, my, x1, y1, x2, y2 };
  };

  /* Find root nodes (first layer) for Origin→node edges */
  const rootIdxs = nodes.filter((_, i) => {
    return !edges.some((e) => e.type === "flow" && e.to === i);
  }).map((n2) => n2.index);

  /* Find leaf nodes (last layer) for node→Completion edges */
  const leafIdxs = nodes.filter((n2) => {
    return !edges.some((e) => e.type === "flow" && e.from === n2.index && e.to >= 0);
  }).map((n2) => n2.index);

  return (
    <div>
      <div style={{ overflow: "auto", background: "#fafafa", borderRadius: 10, border: "1px solid #e5e7eb" }}>
        <svg width={svgW} height={svgH} style={{ display: "block" }}>
          <defs>
            <marker id="mgArr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L0,7 L7,4z" fill="#94a3b8" /></marker>
            <marker id="mgArrG" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L0,7 L7,4z" fill="#16a34a" /></marker>
            <marker id="mgArrC" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L0,7 L7,4z" fill="#0891b2" /></marker>
            <marker id="mgArrP" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L0,7 L7,4z" fill="#6366f1" /></marker>
          </defs>

          {/* ── Origin terminal node ── */}
          <g>
            <rect x={originX} y={originY} width={originW} height={oH} rx={oH / 2}
              fill="#f0fdf4" stroke="#86efac" strokeWidth="1.5"
              style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.06))" }} />
            <text x={originX + originW / 2} y={originY + oH / 2 + 4.5} textAnchor="middle"
              fontSize="12" fontWeight="700" fill="#16a34a" fontFamily="Poppins,sans-serif">Origin</text>
          </g>

          {/* ── Origin → root edges ── */}
          {rootIdxs.map((ri) => {
            const n2 = nodes[ri];
            const { d } = edgePath(originX, originY, originW, oH, n2.x, n2.y, nodeW);
            return <path key={`orig-${ri}`} d={d} fill="none" stroke="#86efac" strokeWidth="1.5" markerEnd="url(#mgArrG)" />;
          })}

          {/* ── Flow edges ── */}
          {edges.filter((e) => e.type === "flow" && e.to >= 0).map((edge, i) => {
            const from = nodes[edge.from], to = nodes[edge.to];
            if (!from || !to) return null;
            const { d, mx, my } = edgePath(from.x, from.y, nodeW, nodeH, to.x, to.y, nodeW);
            const hasLabel = !!edge.label;
            const isHover = hoveredEdge === i;
            const stroke = hasLabel ? "#6366f1" : "#94a3b8";
            return (
              <g key={`fe${i}`}
                onMouseEnter={() => setHoveredEdge(i)} onMouseLeave={() => setHoveredEdge(null)}>
                <path d={d} fill="none" stroke={stroke} strokeWidth={isHover ? 2.5 : 1.5}
                  markerEnd={hasLabel ? "url(#mgArrP)" : "url(#mgArr)"}
                  style={{ transition: "stroke-width 0.15s" }} />
                {hasLabel && (
                  <g>
                    <rect x={mx - 55} y={my - 11} width={110} height={20} rx={5}
                      fill="#eef2ff" stroke="#c7d2fe" strokeWidth={0.5} />
                    <text x={mx} y={my + 3} textAnchor="middle" fontSize="9" fill="#4f46e5"
                      fontWeight="500" fontFamily="Poppins,sans-serif">
                      {edge.label.length > 20 ? edge.label.slice(0, 20) + "…" : edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* ── Leaf → Completion edges ── */}
          {leafIdxs.map((li) => {
            const n2 = nodes[li];
            const { d } = edgePath(n2.x, n2.y, nodeW, nodeH, compX, compY, compW);
            return <path key={`comp-${li}`} d={d} fill="none" stroke="#86efac" strokeWidth="1.5" markerEnd="url(#mgArrG)" />;
          })}

          {/* ── Complete / External terminal edges ── */}
          {edges.filter((e) => e.type === "complete" || e.type === "external").map((edge, i) => {
            const from = nodes[edge.from];
            if (!from) return null;
            const isComplete = edge.type === "complete";
            const col = isComplete ? "#16a34a" : "#0891b2";
            const bg = isComplete ? "#f0fdf4" : "#ecfeff";
            const label = isComplete ? "✓ Complete" : `→ ${edge.targetName || "Task"}`;
            const condLabel = edge.label;
            const marker = isComplete ? "url(#mgArrG)" : "url(#mgArrC)";
            const x1 = from.x + nodeW; const y1 = from.y + nodeH / 2;
            const x2 = x1 + 30; const y2 = y1;
            return (
              <g key={`te${i}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth="1.5" strokeDasharray="5 3" markerEnd={marker} />
                <rect x={x2 + 4 - 2} y={y1 - 12}
                  width={Math.max(label.length * 6.5 + 12, 88)} height={22} rx={6} fill={bg} stroke={col + "40"} strokeWidth="0.5" />
                <text x={x2 + 8} y={y1 + 2}
                  textAnchor="start" fontSize="10" fontWeight="600" fill={col} fontFamily="Poppins,sans-serif">{label}</text>
                {condLabel && (
                  <text x={x2 + 8} y={y1 + 16}
                    textAnchor="start" fontSize="8" fill={col + "99"} fontFamily="Poppins,sans-serif">
                    {condLabel.length > 22 ? condLabel.slice(0, 22) + "…" : condLabel}
                  </text>
                )}
              </g>
            );
          })}

          {/* ── Objective Nodes ── */}
          {nodes.map((node) => {
            const col = typeColors[node.type] || "#6b7280";
            const isHover = hoveredNode === node.index;
            const isSelected = selectedIdx === node.index;
            const badges = [];
            if (node.hasOutput) badges.push({ label: "Output", bg: "#dbeafe", color: "#1d4ed8" });
            if (node.hasAskUser) badges.push({ label: "Ask User", bg: "#fef3c7", color: "#92400e" });
            return (
              <g key={node.id}
                onMouseEnter={() => setHoveredNode(node.index)}
                onMouseLeave={() => setHoveredNode(null)}
                style={{ cursor: "pointer" }}
                onClick={() => { onSelectNode && onSelectNode(node.index); }}>
                {/* Selection ring */}
                {isSelected && (
                  <rect x={node.x - 3} y={node.y - 3} width={nodeW + 6} height={nodeH + 6} rx={13}
                    fill="none" stroke={col} strokeWidth="2.5" strokeDasharray="5 3" opacity="0.7" />
                )}
                {/* Card background */}
                <rect x={node.x} y={node.y} width={nodeW} height={nodeH} rx={10}
                  fill={isSelected ? col + "0a" : "#fff"}
                  stroke={isSelected ? col : isHover ? col : "#d1d5db"}
                  strokeWidth={isSelected ? 2.5 : isHover ? 2 : 1}
                  style={{ transition: "stroke-width 0.15s, stroke 0.15s", filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.07))" }} />
                {/* Objective name */}
                <text x={node.x + nodeW / 2} y={node.y + 20} textAnchor="middle"
                  fontSize="12" fontWeight="700" fill="#111827" fontFamily="Poppins,sans-serif">
                  {node.name.length > 22 ? node.name.slice(0, 22) + "…" : node.name}
                </text>
                {/* Badges row: Output + Ask User */}
                {badges.length > 0 && (
                  <g>
                    {badges.map((b, bi) => {
                      const bw = b.label.length * 6.5 + 12;
                      const totalW = badges.reduce((s, bb) => s + bb.label.length * 6.5 + 12 + 6, -6);
                      const startX = node.x + (nodeW - totalW) / 2;
                      const bx = startX + badges.slice(0, bi).reduce((s, bb) => s + bb.label.length * 6.5 + 12 + 6, 0);
                      return (
                        <g key={b.label}>
                          <rect x={bx} y={node.y + 30} width={bw} height={18} rx={4}
                            fill={b.bg} stroke={b.color + "30"} strokeWidth="0.5" />
                          <text x={bx + bw / 2} y={node.y + 42.5} textAnchor="middle"
                            fontSize="9.5" fontWeight="600" fill={b.color} fontFamily="Poppins,sans-serif">{b.label}</text>
                        </g>
                      );
                    })}
                  </g>
                )}
                {/* Data point name (below badges) */}
                {node.dpName && (
                  <text x={node.x + nodeW / 2} y={node.y + 64} textAnchor="middle"
                    fontSize="10.5" fontWeight="500" fill="#6b7280" fontStyle="italic" fontFamily="monospace">
                    {node.dpName.length > 24 ? node.dpName.slice(0, 24) + "…" : node.dpName}
                  </text>
                )}
                {/* Type indicator line at bottom */}
                <line x1={node.x + 10} y1={node.y + nodeH - 6} x2={node.x + nodeW - 10} y2={node.y + nodeH - 6}
                  stroke={col} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
                {/* Type label under the line */}
                <text x={node.x + nodeW / 2} y={node.y + nodeH - 0.5} textAnchor="middle"
                  fontSize="7.5" fill={col} fontFamily="Poppins,sans-serif" opacity="0.7">
                  {TYPE_META[node.type]?.label || node.type}
                </text>
                {node.isConditional && (
                  <circle cx={node.x + nodeW - 12} cy={node.y + 12} r={5} fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
                )}
                {/* Hover action buttons */}
                {(isHover || isSelected) && (
                  <foreignObject x={node.x} y={node.y - 30} width={nodeW} height={28}
                    style={{ overflow: "visible" }}>
                    <div style={{ display: "flex", gap: 3, justifyContent: "center", alignItems: "center" }}
                      onClick={(e) => e.stopPropagation()}>
                      <button title="Rename"
                        onClick={(e) => { e.stopPropagation(); setEditingIdx(node.index); setEditName(node.name); setEditType(node.type); }}
                        style={{ fontSize: 10, background: "#4f46e5", color: "#fff", border: "none", borderRadius: 4, padding: "2px 6px", cursor: "pointer" }}>
                        ✏️
                      </button>
                      <select title="Change type" value={node.type}
                        onChange={(e) => { e.stopPropagation(); onChangeType && onChangeType(node.index, e.target.value); }}
                        style={{ fontSize: 9, border: "1px solid #e5e7eb", borderRadius: 4, padding: "1px 2px", cursor: "pointer", background: "#fff", color: "#374151", maxWidth: 72 }}>
                        <option value="manual">Manual</option>
                        <option value="use_data">Use Data</option>
                        <option value="execute_action">Execute</option>
                      </select>
                      <button title="Add objective after this"
                        onClick={(e) => { e.stopPropagation(); onAddAfter && onAddAfter(node.index); }}
                        style={{ fontSize: 10, background: "#16a34a", color: "#fff", border: "none", borderRadius: 4, padding: "2px 6px", cursor: "pointer" }}>
                        +
                      </button>
                      <button title="Delete objective"
                        onClick={(e) => { e.stopPropagation(); if (window.confirm(`Remove objective "${node.name}"?`)) { onDeleteNode && onDeleteNode(node.index); } }}
                        style={{ fontSize: 10, background: "#dc2626", color: "#fff", border: "none", borderRadius: 4, padding: "2px 6px", cursor: "pointer" }}>
                        🗑
                      </button>
                    </div>
                  </foreignObject>
                )}
              </g>
            );
          })}

          {/* ── Completion terminal node ── */}
          <g>
            <rect x={compX} y={compY} width={compW} height={cH} rx={cH / 2}
              fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.5"
              style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.06))" }} />
            <text x={compX + compW / 2} y={compY + cH / 2 + 4.5} textAnchor="middle"
              fontSize="11" fontWeight="700" fill="#dc2626" fontFamily="Poppins,sans-serif">Completion</text>
          </g>
        </svg>
      </div>

      {/* Inline rename/type editor */}
      {editingIdx !== null && (
        <div style={{ marginTop: 12, padding: "12px 16px", background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 8, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#0369a1" }}>editing: objective {editingIdx + 1}</span>
          <input value={editName} onChange={(e) => setEditName(e.target.value)}
            placeholder="Objective name"
            style={{ fontSize: 12, border: "1px solid #7dd3fc", borderRadius: 5, padding: "4px 8px", flex: 1, minWidth: 120 }}
            autoFocus />
          <select value={editType} onChange={(e) => setEditType(e.target.value)}
            style={{ fontSize: 12, border: "1px solid #7dd3fc", borderRadius: 5, padding: "4px 4px" }}>
            <option value="manual">Manual</option>
            <option value="use_data">Use Data</option>
            <option value="execute_action">Execute Action</option>
          </select>
          <button onClick={() => { onRenameNode && onRenameNode(editingIdx, editName, editType); setEditingIdx(null); }}
            style={{ fontSize: 12, background: "#4f46e5", color: "#fff", border: "none", borderRadius: 5, padding: "4px 12px", cursor: "pointer" }}>Apply</button>
          <button onClick={() => setEditingIdx(null)}
            style={{ fontSize: 12, background: "none", color: "#6b7280", border: "1px solid #e5e7eb", borderRadius: 5, padding: "4px 10px", cursor: "pointer" }}>Cancel</button>
        </div>
      )}

      {/* Add Objective button at bottom */}
      {onAddObjective && (
        <div style={{ marginTop: 10, display: "flex", justifyContent: "center" }}>
          <button onClick={onAddObjective} style={{ fontSize: 12, background: "#f0fdf4", color: "#16a34a", border: "1px dashed #86efac", borderRadius: 6, padding: "5px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
            <PlusIcon /> Add Objective
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TEMPLATE PICKER — shown when creating a new task
   ═══════════════════════════════════════════════════════════ */
function TemplatePicker({ onSelect, onSkip }) {
  const [search, setSearch] = useState("");
  const filtered = TASK_TEMPLATES.filter((t) =>
    t.label.toLowerCase().includes(search.toLowerCase()) || t.id.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="te-tpl-picker">
      <div className="te-tpl-header">
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Choose a Template</h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#6b7280" }}>Start with a pre-built workflow or create from scratch</p>
        </div>
        <button className="btn-secondary" onClick={onSkip} style={{ flexShrink: 0 }}>Start from Scratch</button>
      </div>
      <input className="te-input" value={search} onChange={(e) => setSearch(e.target.value)}
        placeholder="Search templates…" style={{ margin: "16px 0" }} />
      <div className="te-tpl-grid">
        {filtered.map((tpl) => (
          <button key={tpl.id} className="te-tpl-card" onClick={() => onSelect(tpl)}>
            <div className="te-tpl-icon" style={{ background: tpl.color + "14", color: tpl.color }}>{tpl.icon}</div>
            <div className="te-tpl-info">
              <div className="te-tpl-label">{tpl.label}</div>
              <div className="te-tpl-desc">{tpl.description}</div>
              {tpl.objectives.length > 0 ? (
                <>
                  {/* Flow chain preview */}
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3, marginTop: 8 }}>
                    {tpl.objectives.slice(0, 4).map((o, i) => (
                      <React.Fragment key={i}>
                        <span style={{
                          fontSize: 9, background: "#f0f0f0", color: "#4b5563",
                          padding: "1px 5px", borderRadius: 3, fontFamily: "monospace",
                          maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                          display: "inline-block",
                        }}>{o.name || `step_${i + 1}`}</span>
                        {i < Math.min(3, tpl.objectives.length - 1) && (
                          <span style={{ fontSize: 9, color: "#d1d5db" }}>→</span>
                        )}
                      </React.Fragment>
                    ))}
                    {tpl.objectives.length > 4 && (
                      <span style={{ fontSize: 9, color: "#9ca3af" }}>+{tpl.objectives.length - 4} more</span>
                    )}
                  </div>
                  <span className="te-tpl-obj-count">{tpl.objectives.length} objectives</span>
                </>
              ) : (
                <span className="te-tpl-obj-count" style={{ background: "#f3f4f6", color: "#9ca3af" }}>No objectives yet</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DATA FIELD LIBRARY PICKER — select from predefined fields
   ═══════════════════════════════════════════════════════════ */
function DataFieldLibrary({ existingKeys, onAdd }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const available = DATA_FIELD_LIBRARY.filter((f) =>
    !existingKeys.includes(f.key) &&
    (f.key.toLowerCase().includes(search.toLowerCase()) || f.description.toLowerCase().includes(search.toLowerCase()))
  );
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button className="te-add-link" onClick={() => setOpen(!open)}><PlusIcon /> Select from Library</button>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setOpen(false)} />
          <div className="te-df-library-dropdown">
            <input className="te-input" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fields…" style={{ marginBottom: 8 }} autoFocus />
            <div className="te-df-library-list">
              {available.length === 0 && <div style={{ padding: 8, color: "#9ca3af", fontSize: 12 }}>No matching fields</div>}
              {available.map((f) => (
                <button key={f.key} className="te-df-library-item"
                  onClick={() => { onAdd(f); setOpen(false); setSearch(""); }}>
                  <span className="te-df-lib-key">{f.key}</span>
                  <span className="te-df-lib-desc">{f.description}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   OBJECTIVE LIBRARY PICKER — select predefined objectives
   ═══════════════════════════════════════════════════════════ */
function ObjectiveLibrary({ existingNames, onAdd }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const available = OBJECTIVE_LIBRARY.filter((o) =>
    !existingNames.includes(o.name) &&
    (o.name.toLowerCase().includes(search.toLowerCase()) || o.description.toLowerCase().includes(search.toLowerCase()) || o.label.toLowerCase().includes(search.toLowerCase()))
  );
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button className="te-add-link" onClick={() => setOpen(!open)}><PlusIcon /> Select Objective from Library</button>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setOpen(false)} />
          <div className="te-df-library-dropdown" style={{ width: 380 }}>
            <input className="te-input" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search objectives…" style={{ marginBottom: 8 }} autoFocus />
            <div className="te-df-library-list">
              {available.length === 0 && <div style={{ padding: 8, color: "#9ca3af", fontSize: 12 }}>No matching objectives</div>}
              {available.map((o) => (
                <button key={o.name} className="te-df-library-item"
                  onClick={() => { onAdd(o); setOpen(false); setSearch(""); }}>
                  <span className="te-df-lib-key">{o.label || o.name}</span>
                  <span className="te-df-lib-desc">{o.description}</span>
                  <span style={{ fontSize: 10, color: "#4f46e5", marginTop: 2 }}>{o.type === "use_data" ? "Use Data" : o.type === "execute_action" ? "Execute Action" : "Manual"}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* =================================================================
   TASK EDITOR PAGE — main component
   ================================================================= */
export default function TaskEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [dataPoints, setDataPoints] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedObj, setExpandedObj] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showGraph, setShowGraph] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [graphSelectedIdx, setGraphSelectedIdx] = useState(null);
  const objRefs = useRef({});
  const editorScrollRef = useRef(null);
  const isNew = id === "new";

  /* load */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isNew) {
        const [dp, tasks] = await Promise.all([fetchDataPoints(), fetchTasks()]);
        setTask({
          name: "", description: "", taskTags: [], disabled: false,
          onlyAllowTransitions: false, enableOnlyOnTrigger: false,
          autoResolveTicket: true, dataFields: [], objectives: [],
          completionInstruction: "", triggers: [], actions: [], team: "Default",
          followUpGapHours: 0, followUpGapMinutes: 30, internalOnly: false,
        });
        setDataPoints(dp);
        setAllTasks(tasks);
        setDirty(true);
        setShowTemplatePicker(true);
      } else {
        const [t, dp, tasks] = await Promise.all([fetchTask(id), fetchDataPoints(), fetchTasks()]);
        t.objectives = (t.objectives || []).map((o, i) => ({
          ...blankObjective(), ...o, order: o.order ?? i,
          output: { ...blankObjective().output, ...o.output },
          askUser: { ...blankObjective().askUser, ...o.askUser },
        }));
        t.dataFields = t.dataFields || [];
        t.taskTags = t.taskTags || [];
        t.triggers = t.triggers || [];
        t.actions = t.actions || [];
        t.team = t.team || "Default";
        setTask(t);
        setDataPoints(dp);
        setAllTasks(tasks.filter((tsk) => tsk._id !== id));
        // detect template
        const match = TASK_TEMPLATES.find((tpl) => tpl.label === t.name || tpl.id === t.templateId);
        if (match) setSelectedTemplate(match.id);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [id, isNew]);

  useEffect(() => { load(); }, [load]);

  /* apply template */
  const applyTemplate = (tpl) => {
    const objectives = tpl.objectives.map((o, i) => ({
      ...blankObjective(),
      ...o,
      _id: uid(),
      order: i,
      output: { ...blankObjective().output, ...o.output },
      askUser: { ...blankObjective().askUser, ...o.askUser },
    }));
    setTask((t) => ({
      ...t,
      name: tpl.label,
      description: tpl.description,
      taskTags: tpl.tags || [],
      dataFields: tpl.dataFields || [],
      objectives,
      completionInstruction: tpl.completionInstruction || "",
      markCompletePrompt: tpl.markCompletePrompt || "",
      resolveOn: tpl.resolveOn || "",
      templateId: tpl.id,
    }));
    setSelectedTemplate(tpl.id);
    setDirty(true);
  };

  /* template change handler */
  const handleTemplateChange = (tplId) => {
    if (!tplId) {
      setSelectedTemplate("");
      return;
    }
    const tpl = TASK_TEMPLATES.find((t) => t.id === tplId);
    if (tpl) { applyTemplate(tpl); setShowGraph(true); }
  };

  /* patch helpers */
  const patch = (updates) => { setTask((t) => ({ ...t, ...updates })); setDirty(true); };
  const patchObj = (idx, updates) => {
    setTask((t) => { const o = [...t.objectives]; o[idx] = { ...o[idx], ...updates }; return { ...t, objectives: o }; });
    setDirty(true);
  };
  const patchObjNested = (idx, key, updates) => {
    setTask((t) => { const o = [...t.objectives]; o[idx] = { ...o[idx], [key]: { ...o[idx][key], ...updates } }; return { ...t, objectives: o }; });
    setDirty(true);
  };

  /* save */
  const handleSave = async () => {
    setSaving(true);
    try {
      if (isNew) {
        const created = await createTask(task);
        setDirty(false);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
        if (created?._id) navigate(`/workflows/${created._id}`, { replace: true });
      } else {
        await updateTask(id, task);
        setDirty(false);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      }
    } catch (e) {
      alert("Save failed: " + e.message);
    }
    setSaving(false);
  };

  /* objective CRUD */
  const addObjective = () => {
    const obj = { ...blankObjective(), order: task.objectives.length };
    patch({ objectives: [...task.objectives, obj] });
    setExpandedObj(task.objectives.length);
    setGraphSelectedIdx(task.objectives.length);
  };
  const removeObjective = (idx) => {
    if (!window.confirm("Remove this objective?")) return;
    const objs = task.objectives.filter((_, i) => i !== idx).map((o, i) => ({ ...o, order: i }));
    patch({ objectives: objs });
    setExpandedObj(null);
    setGraphSelectedIdx(null);
  };
  const moveObjective = (idx, dir) => {
    const objs = [...task.objectives];
    const t2 = idx + dir;
    if (t2 < 0 || t2 >= objs.length) return;
    [objs[idx], objs[t2]] = [objs[t2], objs[idx]];
    objs.forEach((o, i) => (o.order = i));
    patch({ objectives: objs });
    setExpandedObj(t2);
  };

  /* ── Graph edit callbacks ── */
  const handleGraphSelect = (idx) => {
    setGraphSelectedIdx(idx);
    setExpandedObj(idx);
    const el = objRefs.current[idx];
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    else if (editorScrollRef.current) { editorScrollRef.current.scrollTop = 0; }
  };
  const handleGraphDelete = (idx) => {
    const objs = task.objectives.filter((_, i) => i !== idx).map((o, i) => ({ ...o, order: i }));
    patch({ objectives: objs });
    setExpandedObj(null);
    setGraphSelectedIdx(null);
  };
  const handleGraphAddAfter = (idx) => {
    const obj = { ...blankObjective(), order: idx + 1 };
    const objs = [
      ...task.objectives.slice(0, idx + 1),
      obj,
      ...task.objectives.slice(idx + 1),
    ].map((o, i) => ({ ...o, order: i }));
    patch({ objectives: objs });
    setExpandedObj(idx + 1);
    setGraphSelectedIdx(idx + 1);
    setTimeout(() => {
      const el = objRefs.current[idx + 1];
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
  };
  const handleGraphRename = (idx, newName, newType) => {
    const objs = [...task.objectives];
    objs[idx] = { ...objs[idx], name: newName, type: newType };
    patch({ objectives: objs });
  };
  const handleGraphChangeType = (idx, newType) => {
    patchObj(idx, { type: newType });
  };

  /* child conditions */
  const addChildCondition = (objIdx) => {
    const objs = [...task.objectives];
    objs[objIdx] = { ...objs[objIdx], childConditions: [...(objs[objIdx].childConditions || []), blankChildCondition()] };
    setTask((t) => ({ ...t, objectives: objs }));
    setDirty(true);
  };
  const removeChildCondition = (objIdx, ci) => {
    const objs = [...task.objectives];
    objs[objIdx] = { ...objs[objIdx], childConditions: objs[objIdx].childConditions.filter((_, i) => i !== ci) };
    setTask((t) => ({ ...t, objectives: objs }));
    setDirty(true);
  };
  const patchChildCondition = (objIdx, ci, updates) => {
    const objs = [...task.objectives];
    const conds = [...objs[objIdx].childConditions];
    conds[ci] = { ...conds[ci], ...updates };
    objs[objIdx] = { ...objs[objIdx], childConditions: conds };
    setTask((t) => ({ ...t, objectives: objs }));
    setDirty(true);
  };

  /* transitions */
  const addTransition = (objIdx) => {
    const objs = [...task.objectives];
    objs[objIdx] = { ...objs[objIdx], transitions: [...(objs[objIdx].transitions || []), blankTransition()] };
    setTask((t) => ({ ...t, objectives: objs }));
    setDirty(true);
  };
  const removeTransition = (objIdx, ti) => {
    const objs = [...task.objectives];
    objs[objIdx] = { ...objs[objIdx], transitions: objs[objIdx].transitions.filter((_, i) => i !== ti) };
    setTask((t) => ({ ...t, objectives: objs }));
    setDirty(true);
  };
  const patchTransition = (objIdx, ti, updates) => {
    const objs = [...task.objectives];
    const trans = [...objs[objIdx].transitions];
    trans[ti] = { ...trans[ti], ...updates };
    objs[objIdx] = { ...objs[objIdx], transitions: trans };
    setTask((t) => ({ ...t, objectives: objs }));
    setDirty(true);
  };

  /* data fields */
  const addDataField = () => patch({ dataFields: [...(task.dataFields || []), { key: "", value: "", description: "" }] });
  const addDataFieldFromLib = (f) => patch({ dataFields: [...(task.dataFields || []), { ...f }] });
  const patchDataField = (idx, u) => {
    const df = [...task.dataFields];
    df[idx] = { ...df[idx], ...u };
    patch({ dataFields: df });
  };
  const removeDataField = (idx) => patch({ dataFields: task.dataFields.filter((_, i) => i !== idx) });

  /* add objective from library */
  const addObjectiveFromLib = (libObj) => {
    const obj = {
      ...blankObjective(),
      name: libObj.name,
      type: libObj.type,
      output: { ...blankObjective().output, ...libObj.output },
      askUser: { ...blankObjective().askUser, ...libObj.askUser },
      order: task.objectives.length,
    };
    patch({ objectives: [...task.objectives, obj] });
    setExpandedObj(task.objectives.length);
  };

  /* triggers */
  const addTrigger = () => patch({ triggers: [...(task.triggers || []), ""] });
  const patchTrigger = (idx, val) => {
    const tr = [...(task.triggers || [])];
    tr[idx] = val;
    patch({ triggers: tr });
  };
  const removeTrigger = (idx) => patch({ triggers: (task.triggers || []).filter((_, i) => i !== idx) });

  if (loading) return <div className="loading-state"><div className="spinner" /><span>Loading task…</span></div>;
  if (!task) return <div className="empty-state"><h3>Task not found</h3><p>The task &quot;{id}&quot; does not exist.</p></div>;

  const taskObjectiveNames = task.objectives.map((o) => o.name).filter(Boolean);

  return (
    <div className="page-task-editor">
      {/* Template Picker Overlay — shown for new tasks until a template is chosen */}
      {showTemplatePicker && (
        <div style={{ position: "fixed", inset: 0, background: "#f8fafc", zIndex: 200, overflowY: "auto", padding: "40px 24px" }}>
          <TemplatePicker
            onSelect={(tpl) => { applyTemplate(tpl); setShowTemplatePicker(false); setShowGraph(true); }}
            onSkip={() => setShowTemplatePicker(false)}
          />
        </div>
      )}
      {/* Header */}
      <div className="te-header">
        <div className="te-header-left">
          <button className="te-back-btn" onClick={() => navigate("/workflows")}>
            <BackIcon /> Workflows
          </button>
          <div className="te-separator" />
          <div className="te-title-block">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h1 className="te-title">{task.name || "Untitled Task"}</h1>
              {task.disabled && <span className="te-disabled-badge">Disabled</span>}
              {task.onlyAllowTransitions && <span className="te-only-trans-badge">Transitions Only</span>}
            </div>
            <span className="te-task-id">{task._id}</span>
          </div>
        </div>
        <div className="te-header-right">
          {dirty && <span className="te-unsaved">● Unsaved changes</span>}
          <button className={"te-graph-toggle" + (showGraph ? " active" : "")} onClick={() => setShowGraph(!showGraph)} title="Toggle workflow graph">
            <GraphIcon /> {showGraph ? "Hide Graph" : "Show Graph"}
          </button>
          <button className="btn-primary" onClick={handleSave} disabled={saving} style={{ minWidth: 100 }}>
            {saving ? "Saving…" : saveSuccess ? "✓ Saved" : "Save Task"}
          </button>
        </div>
      </div>

      {/* Main content area with optional graph side panel */}
      <div className={"te-split-layout" + (showGraph ? " has-graph" : "")}>
        {/* Left: single scrollable editor */}
        <div className="te-split-editor" ref={editorScrollRef}>
          <div className="te-body">

            {/* ═══ TASK NAME + TEMPLATE ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Task Details</h2></div>
              <FRow label="Task Name">
                <input className="te-input te-input-lg" value={task.name || ""} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. order_status_lookup" />
              </FRow>
              <FRow label="Template">
                <select className="te-input" value={selectedTemplate} onChange={(e) => handleTemplateChange(e.target.value)}>
                  <option value="">— Select Template —</option>
                  {TASK_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>{tpl.icon} {tpl.label}</option>
                  ))}
                </select>
                <div className="te-field-hint">Changing template will replace current objectives with template objectives</div>
              </FRow>
              <FRow label="Description / Trigger Prompt" stretch>
                <textarea className="te-input te-textarea" value={task.description || ""} onChange={(e) => patch({ description: e.target.value })} rows={4} placeholder="Trigger when customer asks about order status, tracking, delivery date…" />
                <div className="te-field-hint">This prompt tells the AI when to trigger this task.</div>
              </FRow>
              <FRow label="Task Tags" hint="comma-separated, press Enter">
                <ChipInput values={task.taskTags || []} onChange={(v) => patch({ taskTags: v })} placeholder="Add tags…" />
              </FRow>
            </div>

            {/* ═══ TASK TRIGGERS ═══ */}
            <div className="te-section">
              <div className="te-section-header">
                <div>
                  <h2>Task Triggers</h2>
                  <p className="te-section-subtitle">Keywords or phrases that trigger this task</p>
                </div>
                <button className="te-add-link" onClick={addTrigger}><PlusIcon /> Add Trigger</button>
              </div>
              {(task.triggers || []).length === 0 ? (
                <p className="te-empty-inline">No triggers configured. The task will rely on the description prompt for automatic triggering.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {(task.triggers || []).map((tr, i) => (
                    <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input className="te-input" value={tr} onChange={(e) => patchTrigger(i, e.target.value)} placeholder="e.g. cancel my order" style={{ flex: 1 }} />
                      <button className="te-icon-btn te-icon-btn-danger" onClick={() => removeTrigger(i)}><TrashIcon /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ═══ BEHAVIOUR FLAGS ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Task Settings</h2></div>
              <div className="te-flags-grid">
                {[
                  { key: "enableOnlyOnTrigger", def: false, title: "Enable Only On Trigger", desc: "Task is available only when explicitly triggered." },
                  { key: "onlyAllowTransitions", def: false, title: "Use As Default Task", desc: "This task can only be reached via a transition from another task." },
                  { key: "internalOnly", def: false, title: "Internal Only", desc: "This task is for internal use only." },
                  { key: "disabled", def: false, title: "Disable Task", desc: "Disabled tasks are never triggered automatically." },
                  { key: "thinkingReply", def: false, title: "Thinking Reply", desc: "Show a 'thinking' indicator to the user while processing." },
                ].map((flag) => (
                  <label key={flag.key} className="te-flag-item">
                    <input type="checkbox" checked={task[flag.key] ?? flag.def} onChange={(e) => patch({ [flag.key]: e.target.checked })} />
                    <div>
                      <div className="te-flag-title">{flag.title}</div>
                      <div className="te-flag-desc">{flag.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* ═══ INSTRUCTIONS ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Instructions</h2></div>
              <FRow label="Task Instructions" stretch>
                <textarea className="te-input te-textarea" value={task.instructions || ""} onChange={(e) => patch({ instructions: e.target.value })} rows={3} placeholder="General instructions / system prompt for this task…" />
              </FRow>
              <FRow label="Additional Instructions" stretch>
                <textarea className="te-input te-textarea" value={task.additionalInstructions || ""} onChange={(e) => patch({ additionalInstructions: e.target.value })} rows={2} placeholder="Extra context or overrides…" />
              </FRow>
            </div>

            {/* ═══ PARENT TASK ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Parent Task</h2></div>
              <FRow label="Parent Task">
                <select className="te-input" value={task.parentTaskId || ""} onChange={(e) => patch({ parentTaskId: e.target.value || null })}>
                  <option value="">— None —</option>
                  {allTasks.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </FRow>
            </div>

            {/* ═══ PRODUCT RECOMMENDATION ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Product Recommendation</h2></div>
              <FRow label="Show Products">
                <div className="te-radio-group">
                  {[
                    { value: "yes", label: "Yes" },
                    { value: "onCompletion", label: "On Completion" },
                    { value: "never", label: "Never" },
                  ].map((opt) => (
                    <label key={opt.value} className={"te-radio-pill sm" + ((task.showProductRecommendation || "never") === opt.value ? " active" : "")}>
                      <input type="radio" name="prodRec" value={opt.value} checked={(task.showProductRecommendation || "never") === opt.value}
                        onChange={() => patch({ showProductRecommendation: opt.value })} />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </FRow>
              {(task.showProductRecommendation === "yes" || task.showProductRecommendation === "onCompletion") && (
                <FRow label="Number of Recommended Products">
                  <input type="number" min={1} max={20} className="te-input" value={task.numRecommendedProducts ?? 3}
                    onChange={(e) => patch({ numRecommendedProducts: Number(e.target.value) })} />
                </FRow>
              )}
            </div>

            {/* ═══ FOLLOW-UP ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Follow-up Settings</h2></div>
              <label className="te-flag-item" style={{ marginBottom: 10 }}>
                <input type="checkbox" checked={task.enableFollowUp ?? false} onChange={(e) => patch({ enableFollowUp: e.target.checked })} />
                <div>
                  <div className="te-flag-title">Enable Follow-up</div>
                  <div className="te-flag-desc">Send follow-up messages after inactivity</div>
                </div>
              </label>
              {task.enableFollowUp && (
                <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
                  <div style={{ flex: 1 }}>
                    <label className="te-label-sm">Hours</label>
                    <input type="number" min={0} max={72} className="te-input" value={task.followUpGapHours ?? 0}
                      onChange={(e) => patch({ followUpGapHours: Number(e.target.value) })} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="te-label-sm">Minutes</label>
                    <input type="number" min={0} max={59} className="te-input" value={task.followUpGapMinutes ?? 30}
                      onChange={(e) => patch({ followUpGapMinutes: Number(e.target.value) })} />
                  </div>
                </div>
              )}
            </div>

            {/* ═══ ACTIONS ═══ */}
            <div className="te-section">
              <div className="te-section-header">
                <div>
                  <h2>Actions</h2>
                  <p className="te-section-subtitle">Post-completion actions the AI can execute</p>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {ACTIONS_LIST.map((action) => {
                  const selected = (task.actions || []).includes(action);
                  return (
                    <label key={action} className={"te-radio-pill sm" + (selected ? " active" : "")} style={{ cursor: "pointer" }}>
                      <input type="checkbox" style={{ display: "none" }} checked={selected}
                        onChange={() => {
                          const cur = task.actions || [];
                          patch({ actions: selected ? cur.filter((a) => a !== action) : [...cur, action] });
                        }} />
                      {action}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* ═══ TEAM ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Team</h2></div>
              <FRow label="Assign to Team">
                <select className="te-input" value={task.team || "Default"} onChange={(e) => patch({ team: e.target.value })}>
                  {TEAMS_LIST.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </FRow>
            </div>

            {/* ═══ OPENING ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Opening</h2></div>
              <FRow label="Opening Instruction" stretch>
                <textarea className="te-input te-textarea" value={task.openingInstruction || ""} onChange={(e) => patch({ openingInstruction: e.target.value })} rows={2} placeholder="Starting message or greeting for this task…" />
              </FRow>
            </div>

            {/* ═══ DATA FIELDS ═══ */}
            <div className="te-section">
              <div className="te-section-header">
                <div>
                  <h2>Data Fields</h2>
                  <p className="te-section-subtitle">Data collected by the AI based on conversation with the customer</p>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <DataFieldLibrary existingKeys={(task.dataFields || []).map((d) => d.key)} onAdd={addDataFieldFromLib} />
                  <button className="te-add-link" onClick={addDataField}><PlusIcon /> Add Custom</button>
                </div>
              </div>
              {(task.dataFields || []).length === 0 ? (
                <p className="te-empty-inline">No data fields. Select from the library or add custom fields above.</p>
              ) : (
                <div className="te-df-list">
                  <div className="te-df-header-row">
                    <span className="te-df-cell">Key</span>
                    <span className="te-df-cell">Value</span>
                    <span className="te-df-cell te-df-grow">Description</span>
                    <span style={{ width: 28 }} />
                  </div>
                  {task.dataFields.map((df, i) => (
                    <div key={i} className="te-df-row">
                      <input className="te-input te-df-cell" value={df.key || ""} onChange={(e) => patchDataField(i, { key: e.target.value })} placeholder="key_name" />
                      <input className="te-input te-df-cell" value={df.value || ""} onChange={(e) => patchDataField(i, { value: e.target.value })} placeholder="value" />
                      <input className="te-input te-df-grow" value={df.description || ""} onChange={(e) => patchDataField(i, { description: e.target.value })} placeholder="description (optional)" />
                      <button className="te-icon-btn te-icon-btn-danger" onClick={() => removeDataField(i)}><TrashIcon /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ═══ OBJECTIVES ═══ */}
            <div className="te-section">
              <div className="te-section-header">
                <div>
                  <h2>Objectives <span className="te-tab-count">{task.objectives.length}</span></h2>
                  <p className="te-section-subtitle">Define the data points to collect from the customer</p>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <ObjectiveLibrary existingNames={taskObjectiveNames} onAdd={addObjectiveFromLib} />
                  <button className="btn-primary btn-sm" onClick={addObjective}><PlusIcon /> Add Objective</button>
                </div>
              </div>

              {task.objectives.length === 0 && (
                <div className="te-empty-box">
                  <div className="te-empty-box-title">No objectives yet</div>
                  <p>Add objectives to define the steps in this conversation flow, or select a template above.</p>
                  <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                    <button className="btn-primary" onClick={addObjective}><PlusIcon /> Add Objective</button>
                  </div>
                </div>
              )}

              {task.objectives.map((obj, idx) => (
                <div key={obj._id || idx} ref={(el) => { objRefs.current[idx] = el; }}>
                  <ObjectiveCard
                    obj={obj}
                    idx={idx}
                    total={task.objectives.length}
                    expanded={expandedObj === idx}
                    onToggle={(i) => setExpandedObj(expandedObj === i ? null : i)}
                    onMove={moveObjective}
                    onRemove={removeObjective}
                    onPatch={patchObj}
                    onPatchNested={patchObjNested}
                    onAddChild={addChildCondition}
                    onPatchChild={patchChildCondition}
                    onRemoveChild={removeChildCondition}
                    onAddTrans={addTransition}
                    onPatchTrans={patchTransition}
                    onRemoveTrans={removeTransition}
                    dataPoints={dataPoints}
                    allTasks={allTasks}
                    taskObjectiveNames={taskObjectiveNames}
                  />
                </div>
              ))}
            </div>

            {/* ═══ TASK TRANSITIONS OVERVIEW ═══ */}
            <div className="te-section">
              <div className="te-section-header">
                <h2>Task Transitions</h2>
                <label className="te-toggle-row">
                  <input type="checkbox" checked={task.onlyAllowTransitions ?? false} onChange={(e) => patch({ onlyAllowTransitions: e.target.checked })} />
                  <span className="te-toggle-label">Only Allow Transitions</span>
                </label>
              </div>
              <p className="te-hint-p">Define conditions to switch to different tasks based on objective outputs. Add transitions inside each objective section.</p>

              {(() => {
                const allTransitions = [];
                (task.objectives || []).forEach((obj) => {
                  (obj.transitions || []).map(normTransition).forEach((tr, ti) => {
                    allTransitions.push({ obj, tr, ti });
                  });
                });
                if (allTransitions.length === 0) return <div className="te-empty-inline">No transitions configured. Add transitions inside each objective section above.</div>;

                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {allTransitions.map(({ obj, tr }, i) => {
                      const type = tr.type || "task";
                      const conds = (tr.conditions || []).map((c) => `${c.operator}${noValueOps.includes(c.operator) ? "" : ` "${c.value}"`}`).join(" AND ");
                      let target = "?";
                      if (type === "task") {
                        const t2 = allTasks.find((t3) => t3._id === tr.targetTaskId);
                        target = t2?.name || tr.targetTaskId || "—";
                      } else if (type === "complete") target = "Complete";
                      else if (type === "reply") target = "Reply & Proceed";

                      const bgColor = type === "complete" ? "#f0fdf4" : type === "reply" ? "#fef3c7" : "#f0f9ff";
                      const borderColor = type === "complete" ? "#16a34a" : type === "reply" ? "#d97706" : "#0891b2";
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: bgColor, borderLeft: `3px solid ${borderColor}`, borderRadius: 6 }}>
                          <span style={{ fontWeight: 600, fontSize: 13, minWidth: 100 }}>{obj.name || "unnamed"}</span>
                          <span style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>{conds}</span>
                          <span style={{ fontSize: 13 }}>→</span>
                          <span style={{ fontWeight: 600, fontSize: 13, color: borderColor }}>{target}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* ═══ COMPLETION INSTRUCTIONS ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Completion Instructions</h2></div>
              <FRow label="How should the AI respond when the task is completed" stretch>
                <textarea className="te-input te-textarea" value={task.completionInstruction || ""} onChange={(e) => patch({ completionInstruction: e.target.value })} rows={4}
                  placeholder="Instructions after all objectives done. Type @ to reference objective params." />
                <div className="te-field-hint">Type @ to reference other parameters in the completion prompt</div>
              </FRow>
              <FRow label="Additional Completion Instructions" stretch>
                <textarea className="te-input te-textarea" value={task.additionalCompletionInstructions || ""} onChange={(e) => patch({ additionalCompletionInstructions: e.target.value })} rows={2}
                  placeholder="Extra instructions for completion…" />
              </FRow>
              <label className="te-flag-item" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={task.standaloneCompletion ?? false} onChange={(e) => patch({ standaloneCompletion: e.target.checked })} />
                <div>
                  <div className="te-flag-title">Standalone Completion</div>
                  <div className="te-flag-desc">Run completion prompt independently without combining with other prompts</div>
                </div>
              </label>
            </div>

            {/* ═══ TICKETING ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Ticketing</h2></div>
              <div className="te-flags-grid">
                <label className="te-flag-item">
                  <input type="checkbox" checked={task.autoResolveTicket ?? true} onChange={(e) => patch({ autoResolveTicket: e.target.checked })} />
                  <div><div className="te-flag-title">Auto-resolve ticket</div><div className="te-flag-desc">Auto resolve ticket without AI evaluation</div></div>
                </label>
                <label className="te-flag-item">
                  <input type="checkbox" checked={task.createInternalTicket ?? false} onChange={(e) => patch({ createInternalTicket: e.target.checked })} />
                  <div><div className="te-flag-title">Create Internal Ticket</div><div className="te-flag-desc">Tickets created by this task will be marked as internal only</div></div>
                </label>
                <label className="te-flag-item">
                  <input type="checkbox" checked={task.skipCsat ?? false} onChange={(e) => patch({ skipCsat: e.target.checked })} />
                  <div><div className="te-flag-title">Skip CSAT</div><div className="te-flag-desc">Skip Customer Satisfaction survey after task completion</div></div>
                </label>
              </div>
            </div>

            {/* ═══ MARK COMPLETE PROMPT ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Mark Complete Prompt</h2></div>
              <FRow label="Condition" stretch>
                <textarea className="te-input te-textarea" value={task.markCompletePrompt || ""} onChange={(e) => patch({ markCompletePrompt: e.target.value })} rows={2}
                  placeholder="The prompt should return true or false. If true, the task will be completed without asking the user for any follow-up." />
              </FRow>
              <div className="te-field-hint">Returns true/false. If true, auto-completes the task.</div>
            </div>

            {/* ═══ RESOLVE ON ═══ */}
            <div className="te-section">
              <div className="te-section-header"><h2>Resolve On</h2></div>
              <FRow label="Resolve Condition" stretch>
                <input className="te-input" value={task.resolveOn || ""} onChange={(e) => patch({ resolveOn: e.target.value })} placeholder="Based on this prompt condition, the task will be resolved automatically." />
              </FRow>
            </div>

            {/* ═══ VERSION HISTORY ═══ */}
            <div className="te-section te-version-history">
              <div className="te-section-header"><h2>Version History</h2></div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#16a34a" }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>Current Version</div>
                  <div style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>
                    {task._id ? `Task ID: ${task._id}` : "Not saved yet"} {task.updatedAt ? ` • Last updated: ${new Date(task.updatedAt).toLocaleString()}` : ""}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Right: Graph panel — collapsible */}
        {showGraph && (
          <div className="te-split-graph">
            <div className="te-graph-panel-header">
              <span style={{ fontWeight: 600, fontSize: 13 }}>Workflow Graph</span>
              <button className="te-icon-btn" onClick={() => setShowGraph(false)} title="Close graph"><CloseIcon2 /></button>
            </div>
            <div className="te-graph-panel-body">
              <MiniGraph
                objectives={task.objectives}
                allTasks={allTasks}
                dataPoints={dataPoints}
                selectedIdx={graphSelectedIdx}
                onSelectNode={handleGraphSelect}
                onDeleteNode={handleGraphDelete}
                onAddAfter={handleGraphAddAfter}
                onRenameNode={handleGraphRename}
                onChangeType={handleGraphChangeType}
                onAddObjective={addObjective}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
