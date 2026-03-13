/*
  Workflow state machine for the Damaged Product support flow.

  States:
    GREETING          -> ask for order ID or phone
    IDENTIFY_ORDER    -> lookup order via API
    ORDER_NOT_FOUND   -> dead-end, re-ask
    UNDERSTAND_INTENT -> replacement or refund?
    CHECK_ELIGIBILITY -> within 10 days?
    NOT_ELIGIBLE      -> inform & end
    SHOW_ITEMS        -> display line items
    SELECT_QUANTITY   -> pick qty (skip if qty == 1)
    REPLACEMENT_OPTIONS -> show replacement products
    REPLACEMENT_PRICE -> show price diff & confirm
    REPLACEMENT_DONE  -> confirmation
    REFUND_MODE       -> original / upi
    REFUND_UPI_ID     -> collect UPI id
    REFUND_DONE       -> confirmation
    COMPLETE          -> end
    TASK_CREATION    -> task creation
*/

// Simple CURRENT_DATE constant.  In Flowcall this is injected as a data field.
// The assignment says current date is March 10, 2026.
export const CURRENT_DATE = new Date("2026-03-10");

export const STATES = {
  GREETING: "GREETING",
  IDENTIFY_ORDER: "IDENTIFY_ORDER",
  ORDER_NOT_FOUND: "ORDER_NOT_FOUND",
  UNDERSTAND_INTENT: "UNDERSTAND_INTENT",
  CHECK_ELIGIBILITY: "CHECK_ELIGIBILITY",
  NOT_ELIGIBLE: "NOT_ELIGIBLE",
  SHOW_ITEMS: "SHOW_ITEMS",
  SELECT_QUANTITY: "SELECT_QUANTITY",
  REPLACEMENT_OPTIONS: "REPLACEMENT_OPTIONS",
  REPLACEMENT_PRICE: "REPLACEMENT_PRICE",
  REPLACEMENT_DONE: "REPLACEMENT_DONE",
  REFUND_MODE: "REFUND_MODE",
  REFUND_UPI_ID: "REFUND_UPI_ID",
  REFUND_DONE: "REFUND_DONE",
  COMPLETE: "COMPLETE",
  TASK_CREATION: "TASK_CREATION",
};

export function initialWorkflowState() {
  return {
    state: STATES.GREETING,
    order: null,
    intent: null, // "replacement" | "refund"
    selectedItem: null,
    selectedQuantity: 1,
    replacements: [],
    selectedReplacement: null,
    priceDifference: 0,
    refundMode: null, // "original" | "upi"
    upiId: null,
    requestId: null,
  };
}

export function handleTaskCreationInWorkflow(wf, task) {
  if (!wf || !task) return wf;

  // Add task creation as a workflow objective
  const updatedWorkflow = {
    ...wf,
    state: STATES.TASK_CREATION,
    currentTask: task,
  };

  return updatedWorkflow;
}
