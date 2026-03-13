import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({ baseURL: API_BASE });

// ---- Orders ----
export async function lookupOrder({ orderId, phone }) {
  const params = orderId ? { orderId } : { phone };
  const { data } = await api.get("/orders/lookup", { params });
  return data;
}

export async function listOrdersByPhone(phone) {
  const { data } = await api.get("/orders/list", { params: { phone } });
  return data;
}

export async function lookupCustomer(phone) {
  const { data } = await api.get("/orders/customer", { params: { phone } });
  return data;
}

export async function getReplacements(category) {
  const { data } = await api.get("/orders/replacements", { params: { category } });
  return data;
}

export async function submitRequest(payload) {
  const { data } = await api.post("/workflow/submit", payload);
  return data;
}

// ---- Tasks (Workflows) ----
export async function fetchTasks() {
  const { data } = await api.get("/tasks");
  return data;
}

export async function fetchTask(id) {
  const { data } = await api.get(`/tasks/${encodeURIComponent(id)}`);
  return data;
}

export async function createTask(task) {
  const { data } = await api.post("/tasks", task);
  return data;
}

export async function updateTask(id, task) {
  const { data } = await api.put(`/tasks/${encodeURIComponent(id)}`, task);
  return data;
}

export async function deleteTask(id) {
  const { data } = await api.delete(`/tasks/${encodeURIComponent(id)}`);
  return data;
}

export async function cloneTask(id) {
  const { data } = await api.post(`/tasks/${encodeURIComponent(id)}/clone`);
  return data;
}

// ---- Data Points ----
export async function fetchDataPoints() {
  const { data } = await api.get("/datapoints");
  return data;
}

// ---- Overview ----
export async function fetchOverview() {
  const { data } = await api.get("/overview");
  return data;
}

export async function fetchDataPoint(id) {
  const { data } = await api.get(`/datapoints/${encodeURIComponent(id)}`);
  return data;
}

export async function createDataPoint(dp) {
  const { data } = await api.post("/datapoints", dp);
  return data;
}

export async function updateDataPoint(id, dp) {
  const { data } = await api.put(`/datapoints/${encodeURIComponent(id)}`, dp);
  return data;
}

// ---- Events ----
export const fetchEvents = (params) => api.get("/events", { params }).then(r => r.data);
export const createEvent = (body) => api.post("/events", body).then(r => r.data);
export const updateEvent = (id, body) => api.put(`/events/${id}`, body).then(r => r.data);
export const deleteEvent = (id) => api.delete(`/events/${id}`).then(r => r.data);

// ---- Campaigns ----
export const fetchCampaigns = (params) => api.get("/campaigns", { params }).then(r => r.data);
export const createCampaign = (body) => api.post("/campaigns", body).then(r => r.data);
export const updateCampaign = (id, body) => api.put(`/campaigns/${id}`, body).then(r => r.data);
export const deleteCampaign = (id) => api.delete(`/campaigns/${id}`).then(r => r.data);

// ---- Templates ----
export const fetchTemplates = (params) => api.get("/templates", { params }).then(r => r.data);
export const createTemplate = (body) => api.post("/templates", body).then(r => r.data);
export const updateTemplate = (id, body) => api.put(`/templates/${id}`, body).then(r => r.data);
export const deleteTemplate = (id) => api.delete(`/templates/${id}`).then(r => r.data);

// ---- Flows ----
export const fetchFlows = (params) => api.get("/flows", { params }).then(r => r.data);
export const createFlow = (body) => api.post("/flows", body).then(r => r.data);
export const updateFlow = (id, body) => api.put(`/flows/${id}`, body).then(r => r.data);
export const deleteFlow = (id) => api.delete(`/flows/${id}`).then(r => r.data);

// ---- Contacts ----
export const fetchContacts = (params) => api.get("/contacts", { params }).then(r => r.data);
export const createContact = (body) => api.post("/contacts", body).then(r => r.data);
export const updateContact = (id, body) => api.put(`/contacts/${id}`, body).then(r => r.data);
export const deleteContact = (id) => api.delete(`/contacts/${id}`).then(r => r.data);

// ---- Segments ----
export const fetchSegments = (params) => api.get("/segments", { params }).then(r => r.data);
export const createSegment = (body) => api.post("/segments", body).then(r => r.data);
export const updateSegment = (id, body) => api.put(`/segments/${id}`, body).then(r => r.data);
export const deleteSegment = (id) => api.delete(`/segments/${id}`).then(r => r.data);

// ---- Tickets ----
export const fetchTickets = (params) => api.get("/tickets", { params }).then(r => r.data);
export const fetchTicketStats = () => api.get("/tickets/stats").then(r => r.data);
export const createTicket = (body) => api.post("/tickets", body).then(r => r.data);
export const updateTicket = (id, body) => api.put(`/tickets/${id}`, body).then(r => r.data);
export const deleteTicket = (id) => api.delete(`/tickets/${id}`).then(r => r.data);

// ---- Task Runs ----
export const fetchTaskRuns = (params) => api.get("/task-runs", { params }).then(r => r.data);

// ---- Products ----
export const fetchProducts = (params) => api.get("/products", { params }).then(r => r.data);
export const fetchTopProducts = () => api.get("/products/top").then(r => r.data);
export const createProduct = (body) => api.post("/products", body).then(r => r.data);
export const updateProduct = (id, body) => api.put(`/products/${id}`, body).then(r => r.data);
export const deleteProduct = (id) => api.delete(`/products/${id}`).then(r => r.data);

// ---- Businesses ----
export const fetchBusinesses = (params) => api.get("/businesses", { params }).then(r => r.data);
export const createBusiness = (body) => api.post("/businesses", body).then(r => r.data);
export const updateBusiness = (id, body) => api.put(`/businesses/${id}`, body).then(r => r.data);
export const deleteBusiness = (id) => api.delete(`/businesses/${id}`).then(r => r.data);

// ---- Stores ----
export const fetchStores = (params) => api.get("/stores", { params }).then(r => r.data);
export const createStore = (body) => api.post("/stores", body).then(r => r.data);
export const updateStore = (id, body) => api.put(`/stores/${id}`, body).then(r => r.data);
export const deleteStore = (id) => api.delete(`/stores/${id}`).then(r => r.data);

// ---- Teams ----
export const fetchTeams = (params) => api.get("/teams", { params }).then(r => r.data);
export const createTeam = (body) => api.post("/teams", body).then(r => r.data);
export const updateTeam = (id, body) => api.put(`/teams/${id}`, body).then(r => r.data);
export const deleteTeam = (id) => api.delete(`/teams/${id}`).then(r => r.data);

// ---- Agents ----
export const fetchAgents = (params) => api.get("/agents", { params }).then(r => r.data);

// ---- Ticket Fields ----
export const fetchTicketFields = (params) => api.get("/ticket-fields", { params }).then(r => r.data);
export const createTicketField = (body) => api.post("/ticket-fields", body).then(r => r.data);
export const updateTicketField = (id, body) => api.put(`/ticket-fields/${id}`, body).then(r => r.data);
export const deleteTicketField = (id) => api.delete(`/ticket-fields/${id}`).then(r => r.data);

export async function deleteDataPoint(id) {
  const { data } = await api.delete(`/datapoints/${encodeURIComponent(id)}`);
  return data;
}

// ---- Conversations (Inbox) ----
export const fetchConversations = (params) => api.get("/conversations", { params }).then(r => r.data);
export const fetchConversationTags = () => api.get("/conversations/tags").then(r => r.data);
export const fetchConversation = (id) => api.get(`/conversations/${id}`).then(r => r.data);
export const createConversation = (body) => api.post("/conversations", body).then(r => r.data);
export const updateConversation = (id, body) => api.put(`/conversations/${id}`, body).then(r => r.data);
export const addMessage = (id, body) => api.post(`/conversations/${id}/messages`, body).then(r => r.data);
export const deleteConversation = (id) => api.delete(`/conversations/${id}`).then(r => r.data);

// ---- Issues ----
export const fetchIssues = (params) => api.get("/issues", { params }).then(r => r.data);
export const createIssue = (body) => api.post("/issues", body).then(r => r.data);
export const updateIssue = (id, body) => api.put(`/issues/${id}`, body).then(r => r.data);
export const deleteIssue = (id) => api.delete(`/issues/${id}`).then(r => r.data);

// ---- API Configs ----
export const fetchApiConfigs = (params) => api.get("/api-configs", { params }).then(r => r.data);
export const createApiConfig = (body) => api.post("/api-configs", body).then(r => r.data);
export const updateApiConfig = (id, body) => api.put(`/api-configs/${id}`, body).then(r => r.data);
export const deleteApiConfig = (id) => api.delete(`/api-configs/${id}`).then(r => r.data);

// ---- API Logs ----
export const fetchApiLogs = (params) => api.get("/api-logs", { params }).then(r => r.data);
export const fetchApiLogStats = () => api.get("/api-logs/stats").then(r => r.data);

// ---- Channels ----
export const fetchChannels = () => api.get("/channels").then(r => r.data);
export const createChannel = (body) => api.post("/channels", body).then(r => r.data);
export const updateChannel = (id, body) => api.put(`/channels/${id}`, body).then(r => r.data);
export const deleteChannel = (id) => api.delete(`/channels/${id}`).then(r => r.data);

// ---- Google Sheets ----
export const fetchGoogleSheets = () => api.get("/google-sheets").then(r => r.data);
export const createGoogleSheet = (body) => api.post("/google-sheets", body).then(r => r.data);
export const updateGoogleSheet = (id, body) => api.put(`/google-sheets/${id}`, body).then(r => r.data);
export const deleteGoogleSheet = (id) => api.delete(`/google-sheets/${id}`).then(r => r.data);

// ---- Account ----
export const fetchAccount = () => api.get("/accounts").then(r => r.data);
export const updateAccount = (body) => api.put("/accounts", body).then(r => r.data);

// ---- Settings ----
export const fetchSettings = () => api.get("/settings").then(r => r.data);
export const updateSetting = (body) => api.put("/settings", body).then(r => r.data);
export const updateSettingsBulk = (settings) => api.put("/settings/bulk", { settings }).then(r => r.data);

// ---- Notification Prefs ----
export const fetchNotificationPrefs = () => api.get("/notification-prefs").then(r => r.data);
export const updateNotificationPref = (id, body) => api.put(`/notification-prefs/${id}`, body).then(r => r.data);

// ---- E-Commerce ----
export const fetchECommerceIntegrations = () => api.get("/ecommerce").then(r => r.data);
export const createECommerceIntegration = (body) => api.post("/ecommerce", body).then(r => r.data);
export const updateECommerceIntegration = (id, body) => api.put(`/ecommerce/${id}`, body).then(r => r.data);
export const deleteECommerceIntegration = (id) => api.delete(`/ecommerce/${id}`).then(r => r.data);

// ---- CSAT ----
export const fetchCsatStats = () => api.get("/tickets/csat").then(r => r.data);

// ---- SLA ----
export const fetchSlaStats = () => api.get("/tickets/sla").then(r => r.data);

// ---- My Overview ----
export const fetchMyOverview = () => api.get("/tickets/my-overview").then(r => r.data);

// ---- Users / Auth ----
export const registerUser = (body) => api.post("/users/register", body).then(r => r.data);
export const loginUser = (body) => api.post("/users/login", body).then(r => r.data);
export const fetchUsers = () => api.get("/users").then(r => r.data);
export const updateUser = (id, body) => api.put(`/users/${id}`, body).then(r => r.data);

// ---- Groq NLU ----
export const groqExtract = (body) => api.post("/groq/extract", body).then(r => r.data);
export const groqChat    = (body) => api.post("/groq/chat",    body).then(r => r.data);
