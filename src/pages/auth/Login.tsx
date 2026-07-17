import { useLogin } from "@refinedev/core";
import { Input, Button, Typography } from "antd";
import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

const { Text } = Typography;

export default function LoginPage() {
  const { mutate: login } = useLogin() as any;
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<any>(null);

  // If already authenticated, redirect away
  useEffect(() => {
    const token = localStorage.getItem("nv_admin_access_token");
    if (token) {
      const from = (location.state as any)?.from?.pathname ?? "/";
      navigate(from, { replace: true });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null);
    setLoading(true);

    login(
      { email, password },
      {
        onSuccess: () => {
          const from = (location.state as any)?.from?.pathname ?? "/";
          navigate(from, { replace: true });
        },
        onError: () => {
          setError("Invalid email or password.");
          setLoading(false);
        },
      }
    );
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      background: "#ffffff",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    }}>
      {/* Left panel — form */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "48px 40px",
        maxWidth: 520,
        margin: "0 auto",
      }}>
        {/* Wordmark */}
        <div style={{ width: "100%", maxWidth: 380, marginBottom: 48 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 2 }}>
            <img
              src="/logo.svg"
              alt="Meroe"
              style={{ width: 30, height: 30, display: "block" }}
            />
            <span style={{ fontSize: 16, fontWeight: 700, color: "#0a0f1e", letterSpacing: "-0.3px" }}>
              Meroe
            </span>
          </div>
        </div>

        {/* Heading */}
        <div style={{ width: "100%", maxWidth: 380, marginBottom: 32 }}>
          <h1 style={{
            margin: "0 0 8px",
            fontSize: 26,
            fontWeight: 700,
            color: "#0a0f1e",
            letterSpacing: "-0.6px",
            lineHeight: 1.2,
          }}>
            Sign in to Admin
          </h1>
          <Text style={{ color: "#6b7280", fontSize: 14 }}>
            Platform admin access only
          </Text>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 380 }}>
          {/* Email */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 500, color: "#374151", marginBottom: 6 }}>
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && passwordRef.current?.focus()}
              placeholder="you@company.com"
              autoComplete="email"
              autoFocus
              style={{
                width: "100%",
                height: 42,
                padding: "0 14px",
                fontSize: 14,
                color: "#0a0f1e",
                background: "#fff",
                border: `1.5px solid ${error ? "#ef4444" : "#e5e7eb"}`,
                borderRadius: 8,
                outline: "none",
                transition: "border-color 0.15s",
                boxSizing: "border-box",
              }}
              onFocus={e => { if (!error) e.target.style.borderColor = "#0a0f1e"; }}
              onBlur={e => { if (!error) e.target.style.borderColor = "#e5e7eb"; }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: error ? 12 : 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>Password</label>
            </div>
            <input
              ref={passwordRef}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              style={{
                width: "100%",
                height: 42,
                padding: "0 14px",
                fontSize: 14,
                color: "#0a0f1e",
                background: "#fff",
                border: `1.5px solid ${error ? "#ef4444" : "#e5e7eb"}`,
                borderRadius: 8,
                outline: "none",
                transition: "border-color 0.15s",
                boxSizing: "border-box",
              }}
              onFocus={e => { if (!error) e.target.style.borderColor = "#0a0f1e"; }}
              onBlur={e => { if (!error) e.target.style.borderColor = "#e5e7eb"; }}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              marginBottom: 16,
              padding: "10px 14px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: 8,
              fontSize: 13,
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}>
              <span>⚠</span> {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !email || !password}
            style={{
              width: "100%",
              height: 42,
              background: loading || !email || !password ? "#9ca3af" : "#0a0f1e",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: loading || !email || !password ? "not-allowed" : "pointer",
              transition: "background 0.15s, transform 0.1s",
              letterSpacing: "-0.1px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
            onMouseEnter={e => { if (!loading && email && password) (e.target as HTMLButtonElement).style.background = "#111827"; }}
            onMouseLeave={e => { if (!loading && email && password) (e.target as HTMLButtonElement).style.background = "#0a0f1e"; }}
          >
            {loading ? (
              <>
                <span style={{
                  width: 15, height: 15,
                  border: "2px solid rgba(255,255,255,0.3)",
                  borderTopColor: "#fff",
                  borderRadius: "50%",
                  display: "inline-block",
                  animation: "spin 0.7s linear infinite",
                }} />
                Signing in…
              </>
            ) : "Continue"}
          </button>
        </form>

        {/* Footer */}
        <div style={{ width: "100%", maxWidth: 380, marginTop: "auto", paddingTop: 48 }}>
          <Text style={{ fontSize: 12, color: "#9ca3af" }}>
            © 2026 Meroe · Admin Panel · v1.0
          </Text>
        </div>
      </div>

      {/* Right panel — brand */}
      <div style={{
        flex: 1,
        background: "#0a0f1e",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: 64,
        position: "relative",
        overflow: "hidden",
      }}>
        {/* Subtle grid */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: "radial-gradient(rgba(0,212,255,0.06) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }} />

        {/* Glow orbs */}
        <div style={{
          position: "absolute", width: 400, height: 400,
          background: "radial-gradient(circle, rgba(0,212,255,0.08) 0%, transparent 70%)",
          top: "10%", right: "-10%", borderRadius: "50%",
        }} />
        <div style={{
          position: "absolute", width: 300, height: 300,
          background: "radial-gradient(circle, rgba(0,102,204,0.1) 0%, transparent 70%)",
          bottom: "15%", left: "5%", borderRadius: "50%",
        }} />

        {/* Content */}
        <div style={{ position: "relative", maxWidth: 400, width: "100%" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "rgba(0,212,255,0.08)", border: "1px solid rgba(0,212,255,0.2)",
            borderRadius: 20, padding: "6px 14px", marginBottom: 32,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#00d4ff", display: "inline-block" }} />
            <span style={{ fontSize: 12, color: "#00d4ff", fontWeight: 500 }}>Platform Admin</span>
          </div>

          <h2 style={{
            fontSize: 36, fontWeight: 700, color: "#fff",
            letterSpacing: "-1px", lineHeight: 1.15, margin: "0 0 16px",
          }}>
            The control plane for Meroe infrastructure
          </h2>
          <p style={{ fontSize: 15, color: "rgba(255,255,255,0.4)", lineHeight: 1.65, margin: "0 0 48px" }}>
            KYC reviews, ledger health, reconciliation, developer management — everything in one place.
          </p>

          {/* Stat pills */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { label: "Developers onboarded", value: "48" },
              { label: "Platform volume", value: "₦4.8B" },
              { label: "Ledger status", value: "Healthy ✓" },
            ].map(({ label, value }) => (
              <div key={label} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "14px 18px",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 10,
              }}>
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>{label}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        input::placeholder { color: #9ca3af; }
        input:focus { border-color: #0a0f1e !important; box-shadow: 0 0 0 3px rgba(10,15,30,0.08); }
        @media (max-width: 768px) {
          .right-panel { display: none; }
        }
      `}</style>
    </div>
  );
}
