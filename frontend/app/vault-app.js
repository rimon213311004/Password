"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownUp, ArrowRight, Check, ChevronDown, CircleHelp,
  Copy, Eye, EyeOff, Fingerprint, FolderClosed, Gauge, Globe2, Heart, KeyRound,
  LayoutDashboard, LockKeyhole, LogOut, Menu, MoreHorizontal, Plus, Search,
  Settings2, ShieldAlert, ShieldCheck, Sparkles, Star, Trash2, UserRound,
  WandSparkles, X
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:4000");
const categories = ["Personal", "Work", "Finance", "Social", "Shopping", "Other"];
const emptyForm = { title: "", username: "", password: "", website: "", category: "Personal", notes: "", isFavorite: false };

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

function safeHref(value) {
  if (!value) return "";
  try {
    const url = new URL(value.startsWith("http://") || value.startsWith("https://") ? value : `https://${value}`);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function Avatar({ name }) {
  return <span className="avatar">{(name || "V").slice(0, 1).toUpperCase()}</span>;
}

function makePassword() {
  const groups = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%^&*()-_=+"];
  const all = groups.join("");
  function randomIndex(max) {
    const cutoff = 256 - (256 % max);
    const bytes = new Uint8Array(1);
    do {
      window.crypto.getRandomValues(bytes);
    } while (bytes[0] >= cutoff);
    return bytes[0] % max;
  }
  const characters = groups.map((group) => group[randomIndex(group.length)]);
  while (characters.length < 24) characters.push(all[randomIndex(all.length)]);
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }
  return characters.join("");
}

function AuthScreen({ onLogin, initialError }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError || "");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { user } = await request(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      onLogin(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand auth-brand"><span className="brand-mark"><KeyRound size={19} /></span>vaultly<span className="brand-period">.</span></div>
        <div className="auth-symbol"><LockKeyhole size={25} /></div>
        <p className="eyebrow">YOUR PRIVATE SPACE</p>
        <h1>{mode === "login" ? "Welcome back." : "Create your vault."}</h1>
        <p className="auth-subtitle">{mode === "login" ? "Sign in to unlock your passwords." : "One master password. All your accounts."}</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
          <label>Master password<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 12 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "register" ? "At least 12 characters" : "Enter your master password"} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Unlock your vault" : "Create secure vault"}<ArrowRight size={17} /></button>
        </form>
        <p className="auth-toggle">{mode === "login" ? "New to Vaultly?" : "Already have a vault?"}{" "}
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
        <a className="button button-outline auth-admin-button" href="/admin/login"><ShieldCheck size={16} /> Administrator sign in</a>
        <div className="auth-foot"><ShieldCheck size={15} /> Encrypted and private by design</div>
      </section>
      <div className="auth-decoration"><div className="decor-ring decor-ring-one" /><div className="decor-ring decor-ring-two" /><div className="decor-lock"><Fingerprint size={92} strokeWidth={1} /></div><div className="decor-caption">A little more peace of mind.</div></div>
    </main>
  );
}

function EntryModal({ entry, onClose, onSave }) {
  const [form, setForm] = useState(entry ? { ...emptyForm, ...entry, password: "" } : emptyForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [generated, setGenerated] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function generate() {
    update("password", makePassword());
    setShowPassword(true);
    setGenerated(true);
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave(form);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="entry-modal" role="dialog" aria-modal="true" aria-labelledby="modal-heading">
        <div className="modal-heading">
          <div><p className="eyebrow">{entry ? "KEEP IT UP TO DATE" : "ADD TO YOUR COLLECTION"}</p><h2 id="modal-heading">{entry ? "Edit password" : "Add a password"}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button>
        </div>
        <form onSubmit={submit} className="entry-form">
          <label>Account name<input autoFocus required maxLength={100} value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="e.g. Google, Netflix" /></label>
          <div className="form-row">
            <label>Username or email<input maxLength={200} value={form.username} onChange={(event) => update("username", event.target.value)} placeholder="name@example.com" /></label>
            <label>Category<select value={form.category} onChange={(event) => update("category", event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          </div>
          <div className="password-field"><div className="password-label-row"><label htmlFor="entry-password">Password</label><button type="button" className="generate-inline" onClick={generate}><WandSparkles size={13} /> Generate</button></div><div className="password-input"><input id="entry-password" type={showPassword ? "text" : "password"} required={!entry} maxLength={4096} autoComplete="new-password" value={form.password} onChange={(event) => { update("password", event.target.value); setGenerated(false); }} placeholder={entry ? "Leave blank to keep current password" : "Enter password"} /><button type="button" className="icon-button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{generated && <span className="generated-note">Strong 24-character password generated locally.</span>}</div>
          <label>Website<input maxLength={500} value={form.website} onChange={(event) => update("website", event.target.value)} placeholder="https://" /></label>
          <label className="favorite-setting"><input type="checkbox" checked={Boolean(form.isFavorite)} onChange={(event) => update("isFavorite", event.target.checked)} /><span><Star size={15} /> Save as a favorite</span></label>
          <label>Notes <span className="optional">Optional</span><textarea rows={3} maxLength={2000} value={form.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Add a private note…" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : entry ? "Save changes" : "Save password"}<Check size={16} /></button></div>
        </form>
      </section>
    </div>
  );
}

function VaultApp() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Dashboard");
  const [modal, setModal] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [visible, setVisible] = useState({});
  const [notice, setNotice] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const loadEntries = useCallback(async () => {
    const { entries: data } = await request("/api/vault");
    setEntries(data);
  }, []);

  useEffect(() => {
    request("/api/auth/me")
      .then(({ user: currentUser }) => { setUser(currentUser); return loadEntries(); })
      .catch((error) => {
        if (error.status === 401) {
          setUser(null);
          setAuthError("");
        } else {
          setAuthError(error.message);
        }
      })
      .finally(() => { setAuthChecked(true); setLoading(false); });
  }, [loadEntries]);

  const filtered = useMemo(() => entries.filter((entry) => {
    const matchesCategory =
      category === "Dashboard" ||
      category === "All passwords" ||
      (category === "Favorites" && entry.isFavorite) ||
      (category === "Weak passwords" && entry.strengthScore !== null && entry.strengthScore <= 2) ||
      (category === "Reused passwords" && entry.isReused) ||
      entry.category === category;
    const needle = query.trim().toLowerCase();
    return matchesCategory && (!needle || [entry.title, entry.username, entry.website, entry.category].some((value) => value?.toLowerCase().includes(needle)));
  }), [entries, category, query]);

  const weakCount = entries.filter((entry) => entry.strengthScore !== null && entry.strengthScore <= 2).length;
  const reusedCount = entries.filter((entry) => entry.isReused).length;
  const securityScore = entries.length
    ? Math.max(0, 100 - Math.round((weakCount * 60 + reusedCount * 40) / entries.length))
    : 0;
  const recentEntries = entries.slice(0, 4);
  const sectionTitle = category === "Dashboard" ? "All passwords" : category;
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).format(new Date()).toUpperCase();

  function signedIn(currentUser) {
    setUser(currentUser);
    setAuthError("");
    setLoading(true);
    loadEntries().catch((error) => setNotice(error.message)).finally(() => setLoading(false));
  }

  async function saveEntry(form) {
    const isEdit = Boolean(modal?.id);
    const body = Object.fromEntries(["title", "username", "password", "website", "category", "notes", "isFavorite"].filter((field) => !isEdit || field !== "password" || form.password).map((field) => [field, form[field]]));
    await request(isEdit ? `/api/vault/${modal.id}` : "/api/vault", { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(body) });
    await loadEntries();
    setVisible({});
    setModal(null);
    setNotice(isEdit ? "Password updated." : "Password added to your vault.");
  }

  async function reveal(entry) {
    if (visible[entry.id] !== undefined) {
      setVisible((current) => { const next = { ...current }; delete next[entry.id]; return next; });
      return;
    }
    try {
      const { password } = await request(`/api/vault/${entry.id}/reveal`, { method: "POST" });
      setVisible((current) => ({ ...current, [entry.id]: password }));
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function copyPassword(entry) {
    try {
      const password = visible[entry.id] ?? (await request(`/api/vault/${entry.id}/reveal`, { method: "POST" })).password;
      await navigator.clipboard.writeText(password);
      setNotice("Password copied to clipboard.");
      window.setTimeout(() => setNotice(""), 2400);
    } catch (error) {
      setNotice(error.message || "Could not copy to clipboard.");
    }
  }

  async function generateAndCopy() {
    try {
      await navigator.clipboard.writeText(makePassword());
      setNotice("A strong password was generated and copied.");
    } catch (error) {
      setNotice(error.message || "Could not access the clipboard.");
    }
  }

  async function toggleFavorite(entry) {
    try {
      await request(`/api/vault/${entry.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isFavorite: !entry.isFavorite })
      });
      setEntries((current) => current.map((item) =>
        item.id === entry.id ? { ...item, isFavorite: !entry.isFavorite } : item
      ));
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function deleteEntry(entry) {
    if (!window.confirm(`Delete the password for ${entry.title}? This cannot be undone.`)) return;
    try {
      await request(`/api/vault/${entry.id}`, { method: "DELETE" });
      setEntries((current) => current.filter((item) => item.id !== entry.id));
      setVisible((current) => {
        const next = { ...current };
        delete next[entry.id];
        return next;
      });
      setNotice("Password deleted.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function signOut() {
    try {
      await request("/api/auth/logout", { method: "POST" });
      setUser(null);
      setEntries([]);
      setVisible({});
      setSettingsOpen(false);
    } catch (error) {
      setNotice(error.message);
    }
  }

  if (!authChecked) return <div className="loading-screen"><span className="loading-mark"><KeyRound size={22} /></span><span>Opening your vault…</span></div>;
  if (!user) return <AuthScreen onLogin={signedIn} initialError={authError} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <a className="brand" href="#"><span className="brand-mark"><KeyRound size={19} /></span>vaultly<span className="brand-period">.</span></a>
        <div className="workspace-label">WORKSPACE</div>
        <button className={`nav-item ${category === "Dashboard" ? "nav-active" : ""}`} onClick={() => setCategory("Dashboard")}><LayoutDashboard size={18} /><span>Dashboard</span></button>
        <button className={`nav-item ${category === "All passwords" ? "nav-active" : ""}`} onClick={() => setCategory("All passwords")}><KeyRound size={17} /><span>All passwords</span><span className="nav-count">{entries.length}</span></button>
        <button className={`nav-item ${category === "Favorites" ? "nav-active" : ""}`} onClick={() => setCategory("Favorites")}><Heart size={17} /><span>Favorites</span><span className="nav-count">{entries.filter((entry) => entry.isFavorite).length}</span></button>
        <div className="sidebar-label">SECURITY</div>
        <button className={`nav-item ${category === "Weak passwords" ? "nav-active" : ""}`} onClick={() => setCategory("Weak passwords")}><ShieldAlert size={17} /><span>Weak passwords</span><span className="nav-count">{weakCount}</span></button>
        <button className={`nav-item ${category === "Reused passwords" ? "nav-active" : ""}`} onClick={() => setCategory("Reused passwords")}><Activity size={17} /><span>Reused passwords</span><span className="nav-count">{reusedCount}</span></button>
        <div className="sidebar-label">YOUR COLLECTIONS</div>
        {categories.slice(0, 5).map((item) => <button key={item} className={`nav-item ${category === item ? "nav-active" : ""}`} onClick={() => setCategory(item)}><span className={`category-dot dot-${item.toLowerCase()}`} /><span>{item}</span><span className="nav-count">{entries.filter((entry) => entry.category === item).length}</span></button>)}
        <div className="sidebar-spacer" />
        <div className="sidebar-tip"><div className="tip-icon"><Sparkles size={16} /></div><strong>Stay one step ahead</strong><p>A unique password for every account keeps your digital life safer.</p><span className="tip-status"><span /> Vault protected</span></div>
        <button className="nav-item settings-nav" onClick={() => setSettingsOpen(true)}><Settings2 size={17} /><span>Settings</span></button>
        {user.role === "admin" && <a className="nav-item admin-nav-link" href="/admin"><ShieldCheck size={17} /><span>Admin</span></a>}
        <button className="profile-button" onClick={() => setSettingsOpen(true)}><Avatar name={user.email} /><span className="profile-meta"><strong>{user.email}</strong><small>Personal vault</small></span><ChevronDown size={16} className="profile-logout" /></button>
      </aside>

      <main className="main-area">
        <header className="topbar"><button className="mobile-menu-button icon-button" aria-label="Open menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={20} /></button><div className="breadcrumb">Workspace <span>/</span> <strong>{category}</strong></div><div className="topbar-right"><span className="secure-pill"><ShieldCheck size={15} /> Secure vault</span><button className="icon-button help-button" aria-label="Help"><CircleHelp size={19} /></button><Avatar name={user.email} /></div></header>
        <div className="content-wrap">
          {authError && <p className="dashboard-error" role="alert">{authError}</p>}
          <div className="welcome-row"><div className="welcome-copy"><p className="eyebrow">{todayLabel}</p><h1>Your digital life, <span>in one place.</span></h1><p className="welcome-subtitle">A little calm for all those logins.</p></div><div className="welcome-visual" aria-hidden="true"><span className="welcome-orbit welcome-orbit-one" /><span className="welcome-orbit welcome-orbit-two" /><span className="welcome-cube"><span className="cube-face cube-front"><KeyRound size={25} /></span><span className="cube-face cube-back" /><span className="cube-face cube-right" /><span className="cube-face cube-left" /><span className="cube-face cube-top" /><span className="cube-face cube-bottom" /></span><span className="welcome-spark welcome-spark-one" /><span className="welcome-spark welcome-spark-two" /></div><button className="button button-primary add-button" onClick={() => setModal({})}><Plus size={18} /> Add password</button></div>

          <section className="stats-grid" aria-label="Vault overview">
            <article className="stat-card stat-card-primary"><div className="stat-top"><span className="stat-icon"><KeyRound size={18} /></span><span className="stat-caption">ALL SAVED LOGINS</span><MoreHorizontal size={19} className="stat-more" /></div><div className="stat-number">{entries.length}<span> passwords</span></div><div className="stat-footer"><span className="stat-good"><ShieldCheck size={14} /> Encrypted & protected</span><span className="stat-badge">TOTAL</span></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon-work"><ShieldAlert size={18} /></span><span className="stat-caption">WEAK PASSWORDS</span><ArrowDownUp size={16} className="stat-muted" /></div><div className="stat-number">{weakCount}<span> need attention</span></div><div className="stat-footer"><span className="stat-note">Improve account protection</span><button className="stat-link" onClick={() => setCategory("Weak passwords")}>Review <ArrowRight size={12} /></button></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon-personal"><Activity size={18} /></span><span className="stat-caption">REUSED PASSWORDS</span><ArrowDownUp size={16} className="stat-muted" /></div><div className="stat-number">{reusedCount}<span> accounts</span></div><div className="stat-footer"><span className="stat-note">Make every login unique</span><button className="stat-link" onClick={() => setCategory("Reused passwords")}>Review <ArrowRight size={12} /></button></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon stat-icon-strength"><Gauge size={18} /></span><span className="stat-caption">SECURITY SCORE</span></div><div className="status-value">{entries.length ? securityScore : "—"}<span className="score-out-of">/ 100</span></div><div className="stat-footer"><span className="stat-note">Based on password health</span><span className="stat-lock"><LockKeyhole size={13} /></span></div></article>
          </section>

          <section className="dashboard-grid">
            <article className="security-panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR SECURITY CENTER</p><h2>Password health</h2></div><span className="panel-icon"><ShieldCheck size={18} /></span></div>
              <div className="health-summary"><div className="score-ring" style={{ "--score": `${securityScore}%` }}><div><strong>{entries.length ? securityScore : "—"}</strong><span>{entries.length ? "SECURE" : "NO DATA"}</span></div></div><div className="health-copy"><strong>{!entries.length ? "Add your first password." : securityScore >= 85 ? "Looking strong." : securityScore >= 60 ? "Room to improve." : "Let's strengthen your vault."}</strong><p>We check password strength and reuse without showing your saved passwords.</p><div className="health-metrics"><button onClick={() => setCategory("Weak passwords")}><span className="metric-dot metric-weak" />{weakCount} weak</button><button onClick={() => setCategory("Reused passwords")}><span className="metric-dot metric-reused" />{reusedCount} reused</button><span><span className="metric-dot metric-strong" />{Math.max(entries.length - weakCount, 0)} strong</span></div></div></div>
            </article>
            <article className="quick-panel">
              <div className="panel-heading"><div><p className="eyebrow">QUICK ACTIONS</p><h2>Make your next move</h2></div><span className="panel-icon panel-icon-blue"><Sparkles size={18} /></span></div>
              <button className="quick-action" onClick={() => setModal({})}><span className="quick-action-icon"><Plus size={17} /></span><span><strong>Add a password</strong><small>Save a new account to your vault</small></span><ArrowRight size={16} /></button>
              <button className="quick-action" onClick={generateAndCopy}><span className="quick-action-icon quick-action-blue"><WandSparkles size={17} /></span><span><strong>Generate a password</strong><small>Create and copy a secure 24-character password</small></span><ArrowRight size={16} /></button>
            </article>
          </section>

          <section className="vault-section">
            <div className="section-heading"><div><div className="section-title-row"><h2>{sectionTitle}</h2><span className="total-pill">{filtered.length}</span></div><p>Your accounts, safely tucked away.</p></div><button className="button button-outline" onClick={() => setModal({})}><Plus size={16} /> New item</button></div>
            <div className="filter-toolbar"><label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search passwords..." aria-label="Search passwords" /><kbd>⌘ K</kbd></label><div className="toolbar-right"><label className="filter-select"><FolderClosed size={15} /><select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option>Dashboard</option><option>All passwords</option><option>Favorites</option><option>Weak passwords</option><option>Reused passwords</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={15} /></label><span className="toolbar-divider" /><button className="icon-button sort-button" aria-label="Sort passwords"><ArrowDownUp size={17} /></button></div></div>

            {loading ? <div className="empty-state"><div className="empty-icon"><KeyRound size={23} /></div><h3>Loading your passwords…</h3></div> : filtered.length ? <div className="password-card-grid">{filtered.map((entry) => {
              const href = safeHref(entry.website);
              const strength = entry.strengthScore;
              return <article className="password-card" key={entry.id}>
                <div className="password-card-head">
                  <div className="account-cell"><span className={`site-icon site-${entry.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)}`}>{entry.title.slice(0, 1).toUpperCase()}</span><div className="account-meta"><strong>{entry.title}</strong>{href ? <a href={href} target="_blank" rel="noreferrer">{entry.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}<Globe2 size={12} /></a> : <span>{entry.website || "Account login"}</span>}</div></div>
                  <button className={`favorite-button ${entry.isFavorite ? "is-favorite" : ""}`} onClick={() => toggleFavorite(entry)} aria-label={entry.isFavorite ? "Remove from favorites" : "Add to favorites"}><Star size={16} fill={entry.isFavorite ? "currentColor" : "none"} /></button>
                </div>
                <div className="password-card-user"><UserRound size={14} /><span>{entry.username || "No username saved"}</span></div>
                <div className="entry-card-password"><span className="entry-password-label">PASSWORD</span><div className="entry-password-row"><span className={visible[entry.id] !== undefined ? "revealed-password" : "masked-password"}>{visible[entry.id] ?? "••••••••••••"}</span><div><button className="row-icon" onClick={() => reveal(entry)} aria-label={visible[entry.id] !== undefined ? "Hide password" : "Reveal password"}>{visible[entry.id] !== undefined ? <EyeOff size={15} /> : <Eye size={15} />}</button><button className="row-icon" onClick={() => copyPassword(entry)} aria-label="Copy password"><Copy size={14} /></button></div></div></div>
                <div className="password-card-flags"><span className={`category-label category-${entry.category.toLowerCase()}`}>{entry.category}</span>{entry.isReused && <span className="health-flag flag-reused"><Activity size={11} /> Reused</span>}{strength !== null && strength <= 2 && <span className="health-flag flag-weak"><ShieldAlert size={11} /> Weak</span>}{strength !== null && strength >= 3 && !entry.isReused && <span className="health-flag flag-strong"><ShieldCheck size={11} /> Strong</span>}</div>
                <div className="password-card-footer"><span>Updated {new Date(entry.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><div className="row-actions"><button className="row-icon" aria-label="Edit password" onClick={() => setModal(entry)}><Settings2 size={15} /></button><button className="row-icon delete-icon" aria-label="Delete password" onClick={() => deleteEntry(entry)}><Trash2 size={15} /></button></div></div>
              </article>;
            })}</div> : <div className="empty-state"><div className="empty-icon"><KeyRound size={23} /></div><h3>{entries.length ? "No passwords found" : "Your vault is ready for its first password"}</h3><p>{entries.length ? "Try another search or category." : "Save your first login and keep everything in one secure place."}</p>{!entries.length && <button className="button button-primary" onClick={() => setModal({})}><Plus size={17} /> Add your first password</button>}</div>}
            <div className="table-footer"><span>Showing <strong>{filtered.length}</strong> of <strong>{entries.length}</strong> passwords</span><span><LockKeyhole size={13} /> Passwords stay encrypted until you reveal them</span></div>
          </section>
          <section className="activity-panel">
            <div className="panel-heading"><div><p className="eyebrow">YOUR VAULT, AT A GLANCE</p><h2>Recent activity</h2></div><span className="panel-icon panel-icon-blue"><Activity size={18} /></span></div>
            {recentEntries.length ? <div className="activity-list">{recentEntries.map((entry) => {
              const isNew = Math.abs(new Date(entry.updatedAt) - new Date(entry.createdAt)) < 1000;
              return <div className="activity-item" key={entry.id}><span className="activity-marker"><KeyRound size={14} /></span><span className="activity-copy"><strong>{entry.title}</strong><small>{isNew ? "Added to your vault" : "Password updated"}</small></span><time>{new Date(entry.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time></div>;
            })}</div> : <p className="activity-empty">Your recent password changes will appear here.</p>}
          </section>
          <footer className="page-footer"><span>Made for peace of mind <span className="footer-heart">♥</span></span><span>Vaultly <span className="footer-dot">·</span> Private by design</span><span className="developer-credit"><a href="https://portfoliodesign2.vercel.app/" target="_blank" rel="noopener noreferrer">Developer Rimon</a><span className="footer-dot">·</span><a href="https://portfoliodesign2.vercel.app/" target="_blank" rel="noopener noreferrer">Portfolio</a></span></footer>
        </div>
      </main>
      {mobileMenu && <button className="sidebar-scrim" aria-label="Close menu" onClick={() => setMobileMenu(false)} />}
      {modal && <EntryModal entry={modal.id ? modal : null} onClose={() => setModal(null)} onSave={saveEntry} />}
      {settingsOpen && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSettingsOpen(false)}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-heading"><div className="modal-heading"><div><p className="eyebrow">YOUR ACCOUNT</p><h2 id="settings-heading">Vault settings</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={19} /></button></div><div className="settings-profile"><Avatar name={user.email} /><span><strong>{user.email}</strong><small>Personal vault</small></span></div><div className="settings-detail"><LockKeyhole size={17} /><span><strong>Encrypted storage</strong><small>Vault passwords are protected with AES-256-GCM.</small></span><ShieldCheck size={16} /></div><div className="settings-detail"><ShieldCheck size={17} /><span><strong>Master password</strong><small>Verified securely with bcrypt. Keep it private and memorable.</small></span><Check size={16} /></div><button className="button button-quiet settings-signout" onClick={signOut}><LogOut size={16} /> Sign out of Vaultly</button></section></div>}
      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
    </div>
  );
}

export default VaultApp;
