import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import WorkflowsPage from "./pages/WorkflowsPage";
import TaskEditorPage from "./pages/TaskEditorPage";
import DataLibraryPage from "./pages/DataLibraryPage";
import AllInboxPage from "./pages/AllInboxPage";
import OverviewPage from "./pages/OverviewPage";
import ApiLogsPage from "./pages/ApiLogsPage";
import ApiLibraryPage from "./pages/ApiLibraryPage";
import ApiPlaygroundPage from "./pages/ApiPlaygroundPage";
import GoogleSheetsPage from "./pages/GoogleSheetsPage";
import SettingsPage from "./pages/SettingsPage";
/* Inbox channel pages */
import InboxWhatsappPage from "./pages/InboxWhatsappPage";
import InboxInstagramPage from "./pages/InboxInstagramPage";
import InboxLiveChatPage from "./pages/InboxLiveChatPage";
import InboxMailsPage from "./pages/InboxMailsPage";
/* Tickets */
import TicketsPage from "./pages/TicketsPage";
/* Broadcast pages */
import EventsPage from "./pages/EventsPage";
import CampaignsPage from "./pages/CampaignsPage";
import TemplatesPage from "./pages/TemplatesPage";
import FlowsPage from "./pages/FlowsPage";
import ContactsPage from "./pages/ContactsPage";
import SegmentsPage from "./pages/SegmentsPage";
import BroadcastLogsPage from "./pages/BroadcastLogsPage";
/* Insights pages */
import InsightsTicketsPage from "./pages/InsightsTicketsPage";
import TaskRunsPage from "./pages/TaskRunsPage";
import SalesPage from "./pages/SalesPage";
import CsatPage from "./pages/CsatPage";
import IssuesPage from "./pages/IssuesPage";
import AgentActivityPage from "./pages/AgentActivityPage";
import SlaPage from "./pages/SlaPage";
import MyOverviewPage from "./pages/MyOverviewPage";
/* Workflow pages */
import ProductsPage from "./pages/ProductsPage";
import BusinessesPage from "./pages/BusinessesPage";
import StoresPage from "./pages/StoresPage";
import TicketFieldsPage from "./pages/TicketFieldsPage";
/* Integration pages */
import ChannelsPage from "./pages/ChannelsPage";
import ECommercePage from "./pages/ECommercePage";
/* Settings sub-pages */
import TeamsPage from "./pages/TeamsPage";
import AccountsPage from "./pages/AccountsPage";
import NotificationsPage from "./pages/NotificationsPage";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public route */}
          <Route path="/login" element={<LoginPage />} />

          {/* All authenticated routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              {/* Inbox – agent+ */}
              <Route path="/inbox/all" element={<AllInboxPage />} />
              <Route path="/inbox/whatsapp" element={<InboxWhatsappPage />} />
              <Route path="/inbox/instagram" element={<InboxInstagramPage />} />
              <Route path="/inbox/livechat" element={<InboxLiveChatPage />} />
              <Route path="/inbox/mails" element={<InboxMailsPage />} />
              {/* Tickets */}
              <Route path="/tickets" element={<TicketsPage />} />
              {/* Broadcasts */}
              <Route path="/broadcasts/events" element={<EventsPage />} />
              <Route path="/broadcasts/campaigns" element={<CampaignsPage />} />
              <Route path="/broadcasts/templates" element={<TemplatesPage />} />
              <Route path="/broadcasts/flows" element={<FlowsPage />} />
              <Route path="/broadcasts/contacts" element={<ContactsPage />} />
              <Route path="/broadcasts/segments" element={<SegmentsPage />} />
              <Route path="/broadcasts/logs" element={<BroadcastLogsPage />} />
              {/* Insights */}
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/insights/tickets" element={<InsightsTicketsPage />} />
              <Route path="/insights/task-runs" element={<TaskRunsPage />} />
              <Route path="/insights/sales" element={<SalesPage />} />
              <Route path="/insights/csat" element={<CsatPage />} />
              <Route path="/insights/issues" element={<IssuesPage />} />
              <Route path="/insights/agents" element={<AgentActivityPage />} />
              <Route path="/insights/sla" element={<SlaPage />} />
              <Route path="/insights/my-overview" element={<MyOverviewPage />} />
              {/* Workflow */}
              <Route path="/workflows" element={<WorkflowsPage />} />
              <Route path="/workflows/:id" element={<TaskEditorPage />} />
              <Route path="/data-library" element={<DataLibraryPage />} />
              <Route path="/workflow/products" element={<ProductsPage />} />
              <Route path="/workflow/businesses" element={<BusinessesPage />} />
              <Route path="/workflow/stores" element={<StoresPage />} />
              <Route path="/workflow/ticket-fields" element={<TicketFieldsPage />} />
              {/* Integrations */}
              <Route path="/channels" element={<ChannelsPage />} />
              <Route path="/ecommerce" element={<ECommercePage />} />
              <Route path="/api-library" element={<ApiLibraryPage />} />
              <Route path="/api-playground" element={<ApiPlaygroundPage />} />
              <Route path="/api-logs" element={<ApiLogsPage />} />
              <Route path="/google-sheets" element={<GoogleSheetsPage />} />
              {/* Settings – admin+ only */}
              <Route path="/settings/teams" element={<TeamsPage />} />
              <Route path="/settings/accounts" element={<AccountsPage />} />
              <Route path="/settings/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* Fallback */}
              <Route path="*" element={<Navigate to="/workflows" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
