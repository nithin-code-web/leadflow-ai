import { useState } from "react";
import api, { TOKEN_STORAGE_KEY, getApiErrorMessage } from "../api/api";

function AuthPanel({ onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/auth/register" : "/auth/login";
      const payload =
        mode === "register"
          ? { name, email, password }
          : { email, password };

      const response = await api.post(endpoint, payload);
      localStorage.setItem(TOKEN_STORAGE_KEY, response.data.token);
      onAuthSuccess(response.data.user);
    } catch (err) {
      setError(getApiErrorMessage(err, "Authentication failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const response = await api.post("/auth/demo");
      localStorage.setItem(TOKEN_STORAGE_KEY, response.data.token);
      onAuthSuccess(response.data.user);
    } catch (err) {
      setError(getApiErrorMessage(err, "Demo login failed."));
    } finally {
      setDemoLoading(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 14px",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-md)",
    color: "var(--text-primary)",
    fontSize: "0.9rem",
    fontFamily: "var(--font-sans)",
    outline: "none",
  };

  return (
    <div className="section-card" style={{ maxWidth: "480px", margin: "0 auto var(--space-8)" }}>
      <div className="section-header">
        <div className="section-icon">🔐</div>
        <div>
          <div className="section-title">
            {mode === "login" ? "Sign in to LeadFlow AI" : "Create your account"}
          </div>
          <div className="section-subtitle">
            Save your imports, browse history, and export cleaned CRM data
          </div>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          <button className="error-close" type="button" onClick={() => setError(null)}>
            ✕
          </button>
        </div>
      )}

      {/* 1-Click Demo */}
      <button
        type="button"
        className="btn btn-success btn-full"
        onClick={handleDemoLogin}
        disabled={loading || demoLoading}
        style={{ marginBottom: "20px" }}
      >
        {demoLoading ? (
          <>
            <span className="spinner" style={{ borderColor: "rgba(2,26,18,0.3)", borderTopColor: "#021a12" }} />
            Signing into Demo…
          </>
        ) : (
          <>
            <span>⚡</span>
            Try 1-Click Demo Account
          </>
        )}
      </button>

      <div style={{
        display: "flex", alignItems: "center", gap: "12px",
        marginBottom: "20px", color: "var(--text-muted)", fontSize: "0.75rem",
        textTransform: "uppercase", letterSpacing: "0.08em"
      }}>
        <div style={{ flex: 1, height: "1px", background: "var(--border-subtle)" }} />
        <span>or continue with email</span>
        <div style={{ flex: 1, height: "1px", background: "var(--border-subtle)" }} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {mode === "register" && (
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "6px" }}>
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
            />
          </div>
        )}

        <div>
          <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "6px" }}>
            Email
          </label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "6px" }}>
            Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={loading || demoLoading}
          style={{ marginTop: "6px" }}
        >
          {loading ? (
            <>
              <span className="spinner" />
              {mode === "login" ? "Signing in…" : "Creating account…"}
            </>
          ) : mode === "login" ? (
            "Sign In"
          ) : (
            "Create Account"
          )}
        </button>
      </form>

      <p style={{ textAlign: "center", marginTop: "18px", fontSize: "0.83rem", color: "var(--text-secondary)" }}>
        {mode === "login" ? "Don't have an account? " : "Already have an account? "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError(null);
          }}
          style={{
            background: "none", border: "none", color: "var(--accent-blue)",
            cursor: "pointer", fontWeight: 600, fontSize: "0.83rem"
          }}
        >
          {mode === "login" ? "Register" : "Sign In"}
        </button>
      </p>
    </div>
  );
}

export default AuthPanel;
