import React, { createContext, useContext, useState, useEffect } from "react";
import { loginUser as apiLogin } from "../api";

const AuthContext = createContext(null);

const ROLE_HIERARCHY = { owner: 4, admin: 3, manager: 2, agent: 1, viewer: 0 };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("flowcall_user");
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch { /* corrupted – ignore */ }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const data = await apiLogin({ email, password });
    setUser(data);
    localStorage.setItem("flowcall_user", JSON.stringify(data));
    return data;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("flowcall_user");
  };

  /** Check if current user has at least the given minimum role */
  const hasRole = (minRole) => {
    if (!user) return false;
    return (ROLE_HIERARCHY[user.role] ?? 0) >= (ROLE_HIERARCHY[minRole] ?? 99);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
