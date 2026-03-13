import React, { useState, useEffect } from "react";
import { useFetch } from "../hooks/useFetch";
import { fetchIssues, createIssue, updateIssue, deleteIssue } from "../api";
import Pagination, { PAGE_SIZE } from "../components/Pagination";

const statusStyle = (s) => ({
  Open: { bg: "#fef3c7", color: "#d97706" }, "In Progress": { bg: "#e0f2fe", color: "#0284c7" }, Resolved: { bg: "#f0fdf4", color: "#16a34a" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });
const sevStyle = (s) => ({
  Critical: { bg: "#fef2f2", color: "#dc2626" }, High: { bg: "#fff7ed", color: "#ea580c" }, Medium: { bg: "#fef3c7", color: "#d97706" }, Low: { bg: "#f0fdf4", color: "#16a34a" },
}[s] || { bg: "#f3f4f6", color: "#6b7280" });

export default function IssuesPage() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const { data: issues, loading, refetch } = useFetch(() => fetchIssues({ status: filterStatus !== "All" ? filterStatus : undefined, search: search || undefined }), [search, filterStatus], []);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [issues]);
  const allIssues = issues || [];
  const paginated = allIssues.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleCreate = async () => {
    const title = prompt("Issue title:");
    if (!title) return;
    await createIssue({ title, type: "Bug", status: "Open", priority: "Medium", reporter: "Current User" });
    refetch();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this issue?")) return;
    await deleteIssue(id);
    refetch();
  };

  return (
    <div className="page-container">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingTop: 20 }}>
        <div>
          <h1 className="page-title">Issues Reported</h1>
          <p className="page-subtitle">Track reported issues and bugs</p>
        </div>
        <button className="btn-primary" onClick={handleCreate}>+ Report Issue</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input className="search-input" placeholder="Search issues…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 280 }} />
        <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option>All</option><option>Open</option><option>In Progress</option><option>Resolved</option>
        </select>
      </div>
      {loading ? <div style={{ textAlign: "center", color: "#6b7280", padding: 40 }}>Loading…</div> : (
      <>
      <table className="data-table">
        <thead><tr><th>Issue</th><th>Type</th><th>Priority</th><th>Status</th><th>Reporter</th><th>Created</th><th></th></tr></thead>
        <tbody>
          {paginated.map((i) => {
            const ss = statusStyle(i.status); const sv = sevStyle(i.priority);
            return (
              <tr key={i._id}>
                <td style={{ fontWeight: 600, maxWidth: 300 }}>{i.title}</td>
                <td><span className="tag-pill">{i.type}</span></td>
                <td><span style={{ background: sv.bg, color: sv.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{i.priority}</span></td>
                <td><span style={{ background: ss.bg, color: ss.color, padding: "2px 10px", borderRadius: 100, fontSize: 11, fontWeight: 600 }}>{i.status}</span></td>
                <td>{i.reporter}</td>
                <td style={{ color: "rgba(0,0,0,0.55)", fontSize: 12 }}>{new Date(i.createdAt).toLocaleDateString()}</td>
                <td><button className="btn-link-danger" style={{ fontSize: 11 }} onClick={() => handleDelete(i._id)}>Delete</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} totalItems={allIssues.length} onPageChange={setPage} />
      </>
      )}
    </div>
  );
}
