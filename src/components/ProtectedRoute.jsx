import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Wraps routes that require authentication.
 * Optional `minRole` prop restricts access to users at or above that role level.
 * Role hierarchy: owner > admin > manager > agent > viewer
 */
export default function ProtectedRoute({ minRole }) {
  const { user, loading, hasRole } = useAuth();

  if (loading) return null; // wait for localStorage hydration

  if (!user) return <Navigate to="/login" replace />;

  if (minRole && !hasRole(minRole)) {
    return <Navigate to="/workflows" replace />;
  }

  return <Outlet />;
}
