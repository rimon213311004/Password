"use client";

import { useState } from "react";
import { ArrowRight, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");
const ADMIN_EMAIL = "admin@gmail.com";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/admin-login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: ADMIN_EMAIL, password })
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Could not sign in. Please try again.");
      if (body.user?.role !== "admin") throw new Error("This account does not have administrator access.");
      window.location.assign("/admin");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page admin-login-page">
      <section className="auth-card admin-login-card">
        <a className="brand auth-brand" href="/"><span className="brand-mark"><KeyRound size={19} /></span>vaultly<span className="brand-period">.</span></a>
        <div className="auth-symbol"><ShieldCheck size={25} /></div>
        <p className="eyebrow">ADMINISTRATOR ACCESS</p>
        <h1>Welcome back.</h1>
        <p className="auth-subtitle">Sign in to manage user accounts.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Admin email<input type="email" autoComplete="username" readOnly value={ADMIN_EMAIL} /></label>
          <label>Admin password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your admin password" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Signing in..." : "Sign in as admin"}<ArrowRight size={17} /></button>
        </form>
        <a className="admin-login-back" href="/">Back to regular sign in <LockKeyhole size={15} /></a>
        <div className="auth-foot"><ShieldCheck size={15} /> Account passwords are never shown to admins</div>
      </section>
      <div className="auth-decoration"><div className="decor-ring decor-ring-one" /><div className="decor-ring decor-ring-two" /><div className="decor-lock"><LockKeyhole size={76} strokeWidth={1.2} /></div><div className="decor-caption">Secure account management.</div></div>
    </main>
  );
}
