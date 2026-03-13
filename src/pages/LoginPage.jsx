import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { registerUser } from "../api";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/workflows" replace />;

  const switchMode = () => {
    setMode((m) => (m === "login" ? "register" : "login"));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "register") {
        await registerUser({ name, email, password });
        // auto-login after registration
        await login(email, password);
      } else {
        await login(email, password);
      }
      navigate("/workflows", { replace: true });
    } catch (err) {
      const msg = err?.response?.data?.error || (mode === "register" ? "Registration failed." : "Login failed. Please check your credentials.");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
            <rect width="24" height="24" rx="4" fill="#4f46e5"/>
            <path d="M7 8h10M7 12h6M7 16h8" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <span style={{ fontSize: 22, fontWeight: 700, color: "#1e293b", marginLeft: 10 }}>Flowcall</span>
        </div>
        <h2 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 600, color: "#1e293b" }}>
          {isRegister ? "Create your account" : "Sign in to your account"}
        </h2>
        <p style={{ margin: "0 0 24px", fontSize: 13, color: "#64748b" }}>
          {isRegister ? "Fill in your details to get started" : "Enter your credentials to continue"}
        </p>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label style={styles.label}>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required
                style={styles.input}
              />
            </>
          )}

          <label style={styles.label}>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
            style={styles.input}
          />

          <label style={styles.label}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            style={styles.input}
          />

          {isRegister && (
            <>
              <label style={styles.label}>Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={styles.input}
              />
            </>
          )}

          <button type="submit" disabled={loading} style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}>
            {loading ? (isRegister ? "Creating account…" : "Signing in…") : (isRegister ? "Create account" : "Sign in")}
          </button>
        </form>

        <p style={{ margin: "20px 0 0", fontSize: 13, color: "#64748b", textAlign: "center" }}>
          {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
          <span onClick={switchMode} style={{ color: "#4f46e5", fontWeight: 600, cursor: "pointer" }}>
            {isRegister ? "Sign in" : "Register"}
          </span>
        </p>

        {!isRegister && (
          <p style={{ margin: "10px 0 0", fontSize: 11, color: "#94a3b8", textAlign: "center" }}>
            Default: admin@flowcall.com / admin123
          </p>
        )}
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)",
  },
  card: {
    width: 380,
    padding: 36,
    background: "#fff",
    borderRadius: 12,
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
  },
  logo: {
    display: "flex",
    alignItems: "center",
    marginBottom: 24,
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 500,
    color: "#475569",
    marginBottom: 6,
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    marginBottom: 16,
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.15s",
  },
  btn: {
    width: "100%",
    padding: "11px 0",
    background: "#4f46e5",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 4,
  },
  error: {
    padding: "10px 12px",
    marginBottom: 16,
    background: "#fef2f2",
    border: "1px solid #fecaca",
    borderRadius: 8,
    color: "#dc2626",
    fontSize: 13,
  },
};
