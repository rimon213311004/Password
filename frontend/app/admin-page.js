"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, KeyRound, LogOut, Search, ShieldCheck, Trash2, Users, X } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return body;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(new Date(value));
}

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    request("/api/auth/me")
      .then(async ({ user: currentUser }) => {
        if (!active) return;
        setUser(currentUser);
        if (currentUser.role !== "admin") return;
        const { users: accountList } = await request("/api/admin/users");
        if (active) setUsers(accountList);
      })
      .catch((requestError) => {
        if (active) setError(requestError.status === 401 ? "Sign in with your administrator account to continue." : requestError.message);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((account) => !needle || account.email.toLowerCase().includes(needle));
  }, [users, query]);

  async function deleteUser(account) {
    if (account.role === "admin") return;
    if (!window.confirm(`Delete ${account.email} and all of their vault entries? This cannot be undone.`)) return;
    setDeletingId(account.id);
    setError("");
    try {
      await request(`/api/admin/users/${account.id}`, { method: "DELETE" });
      setUsers((current) => current.filter((item) => item.id !== account.id));
      setNotice(`Deleted ${account.email} and their vault entries.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDeletingId("");
    }
  }

  async function signOut() {
    try {
      await request("/api/auth/logout", { method: "POST" });
      window.location.assign("/");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) {
    return <main className="admin-loading"><span className="loading-mark"><KeyRound size={22} /></span><span>Loading admin console...</span></main>;
  }

  if (!user || user.role !== "admin") {
    return <main className="admin-gate"><section className="admin-gate-card"><span className="admin-gate-icon"><ShieldCheck size={24} /></span><p className="eyebrow">VAULTLY ADMIN</p><h1>Admin access required</h1><p>{error || "This account does not have administrator access."}</p><a className="button button-primary" href="/admin/login">Admin sign in <ArrowLeft size={16} /></a></section></main>;
  }

  const entryTotal = users.reduce((total, account) => total + account.vaultEntryCount, 0);

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <a className="brand admin-brand" href="/"><span className="brand-mark"><KeyRound size={19} /></span>vaultly<span className="brand-period">.</span></a>
        <div className="admin-topbar-actions"><span className="admin-role-pill"><ShieldCheck size={15} /> Administrator</span><button className="button button-quiet admin-signout" onClick={signOut}><LogOut size={16} /> Sign out</button></div>
      </header>

      <div className="admin-content">
        <a className="admin-back-link" href="/"><ArrowLeft size={15} /> Return to vault</a>
        <div className="admin-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Account management</h1><p className="admin-subtitle">Review accounts and remove accounts when needed.</p></div><span className="admin-avatar">{user.email.slice(0, 1).toUpperCase()}</span></div>

        {error && <p className="dashboard-error" role="alert">{error}</p>}

        <section className="admin-stats" aria-label="Account totals">
          <article className="admin-stat-card"><span className="admin-stat-icon"><Users size={18} /></span><span><small>Accounts</small><strong>{users.length}</strong></span></article>
          <article className="admin-stat-card"><span className="admin-stat-icon admin-stat-icon-blue"><KeyRound size={18} /></span><span><small>Vault entries</small><strong>{entryTotal}</strong></span></article>
        </section>

        <section className="admin-users-panel">
          <div className="admin-users-heading"><div><h2>User accounts</h2><p>Login passwords are hashed and cannot be viewed here.</p></div><label className="admin-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by email" aria-label="Search users by email" /></label></div>
          <div className="admin-users-list">
            {filteredUsers.map((account) => (
              <article className="admin-user-row" key={account.id}>
                <div className="admin-user-identity"><span className="admin-user-avatar">{account.email.slice(0, 1).toUpperCase()}</span><span className="admin-user-email"><strong>{account.email}</strong><small>{account.role === "admin" ? "Administrator" : "Member"}</small></span></div>
                <div className="admin-user-detail"><small>Joined</small><strong>{formatDate(account.createdAt)}</strong></div>
                <div className="admin-user-detail"><small>Vault entries</small><strong>{account.vaultEntryCount}</strong></div>
                <button className="admin-delete-button" disabled={account.role === "admin" || deletingId === account.id} onClick={() => deleteUser(account)} title={account.role === "admin" ? "Admin accounts cannot be removed here" : "Delete user and vault entries"}>
                  <Trash2 size={16} /> {deletingId === account.id ? "Deleting..." : "Delete"}
                </button>
              </article>
            ))}
            {!filteredUsers.length && <div className="admin-empty"><Users size={22} /><strong>{users.length ? "No matching accounts" : "No accounts yet"}</strong><span>Try a different search.</span></div>}
          </div>
          <div className="admin-users-footer">Showing {filteredUsers.length} of {users.length} accounts</div>
        </section>
        <p className="admin-privacy-note"><ShieldCheck size={15} /> Account passwords are never displayed. Deleting an account also removes its encrypted vault entries.</p>
      </div>
      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
    </main>
  );
}
