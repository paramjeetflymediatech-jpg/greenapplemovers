"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import type { PublicTurnstileConfig } from "@/lib/turnstile";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [turnstile, setTurnstile] = useState<PublicTurnstileConfig | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  useEffect(() => {
    fetch("/api/turnstile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { turnstile?: PublicTurnstileConfig } | null) => {
        if (data?.turnstile) setTurnstile(data.turnstile);
      })
      .catch(() => {
        // ignore config fetch error
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const requiresTurnstile = Boolean(
      turnstile?.enabled && turnstile?.protectAdminLogin && turnstile?.siteKey
    );
    if (requiresTurnstile && !turnstileToken) {
      setError("Please complete the security check before signing in.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          ...(requiresTurnstile ? { turnstileToken } : {}),
        }),
      });
      const data = (await res.json()) as { authenticated?: boolean; error?: string };
      if (res.ok && data.authenticated) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.error || "Invalid credentials");
      }
    } catch {
      setError("Unable to reach authentication server.");
    } finally {
      if (requiresTurnstile) {
        setTurnstileResetKey((k) => k + 1);
      }
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "radial-gradient(circle at top, #ecfdf5 0%, #f4f7f6 55%)",
      }}
    >
      <div className="adm-card" style={{ width: "100%", maxWidth: 430, padding: "32px 28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div className="adm-brand-badge" style={{ width: 44, height: 44 }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 style={{ fontFamily: "var(--font-heading)", fontSize: "1.45rem", margin: 0 }}>
              Green Apple CMS
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "#64748b" }}>
              Dynamic SEO, Blogs &amp; FAQs Manager
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="adm-field">
            <label htmlFor="adm-user" className="adm-label">
              Username
            </label>
            <input
              id="adm-user"
              name="username"
              type="text"
              className="adm-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </div>

          <div className="adm-field">
            <label htmlFor="adm-pass" className="adm-label">
              Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="adm-pass"
                name="password"
                type={showPassword ? "text" : "password"}
                className="adm-input"
                style={{ paddingRight: 44 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                placeholder="Enter admin password"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#64748b",
                  cursor: "pointer",
                  padding: 6,
                  display: "flex",
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {turnstile?.enabled && turnstile.protectAdminLogin && turnstile.siteKey && (
            <div style={{ marginBottom: 14 }}>
              <TurnstileWidget
                siteKey={turnstile.siteKey}
                theme={turnstile.theme}
                resetKey={turnstileResetKey}
                onToken={setTurnstileToken}
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                color: "#991B1B",
                borderRadius: 10,
                padding: "10px 12px",
                fontSize: "0.85rem",
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="adm-btn adm-btn-primary"
            style={{ width: "100%", padding: "12px 18px", fontSize: "0.95rem" }}
          >
            <Lock size={16} />
            {loading ? "Signing in..." : "Sign In to Admin Panel"}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "0.8rem",
            color: "#64748b",
          }}
        >
          <span>Configured via .env.local</span>
          <Link href="/" style={{ color: "#00a859", fontWeight: 600, textDecoration: "none" }}>
            &larr; Back to Website
          </Link>
        </div>
      </div>
    </div>
  );
}
