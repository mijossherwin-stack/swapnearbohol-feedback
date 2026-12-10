import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Stars from "../components/Stars.jsx";
import FeedbackFields, { emptyForm, validate } from "../components/FeedbackFields.jsx";
import {
  ROLES,
  STATUSES,
  isRemote,
  usesEmailLogin,
  isAdminSignedIn,
  adminLogin,
  adminLogout,
  listFeedback,
  createFeedback,
  updateFeedback,
  deleteFeedback,
} from "../lib/api.js";

const fmtDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/* ---------------- login ---------------- */

function Login({ onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await adminLogin(email, password);
      onDone();
    } catch (ex) {
      setErr(ex.message || "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container">
      <div className="login">
        <header className="brand">
          <img src="/swapnear.png" alt="SwapNearBohol logo" />
          <h1>
            SwapNear<span>Bohol</span>
          </h1>
          <p>Admin sign in</p>
        </header>
        <form className="card" onSubmit={submit}>
          {err && <div className="banner-error" role="alert">{err}</div>}
          {usesEmailLogin && (
            <div className="field">
              <label htmlFor="a-email">Email</label>
              <input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            </div>
          )}
          <div className="field">
            <label htmlFor="a-pass">Password</label>
            <input id="a-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p className="note">
            <Link to="/">← Back to feedback form</Link>
          </p>
        </form>
      </div>
    </main>
  );
}

/* ---------------- create / edit modal ---------------- */

function EntryModal({ entry, onClose, onSaved }) {
  const editing = Boolean(entry);
  const [form, setForm] = useState(editing ? { ...entry } : { ...emptyForm, status: "new" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  async function save(e) {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setFailure("");
    try {
      if (editing) await updateFeedback(entry.id, form);
      else await createFeedback(form);
      onSaved();
    } catch (ex) {
      setFailure(ex.message || "Could not save.");
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card modal" onSubmit={save} noValidate role="dialog" aria-modal="true" aria-label={editing ? "Edit feedback" : "Add feedback"}>
        <h2>{editing ? "Edit feedback" : "Add feedback"}</h2>
        {failure && <div className="banner-error" role="alert">{failure}</div>}
        <FeedbackFields form={form} setForm={setForm} errors={errors} idPrefix="m" />
        <div className="field">
          <label htmlFor="m-status">Status</label>
          <select id="m-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- delete confirm ---------------- */

function ConfirmDelete({ entry, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function go() {
    setBusy(true);
    try {
      await deleteFeedback(entry.id);
      onDeleted();
    } catch (ex) {
      setFailure(ex.message || "Could not delete.");
      setBusy(false);
    }
  }
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card modal" role="alertdialog" aria-modal="true" style={{ maxWidth: 420 }}>
        <h2>Delete this feedback?</h2>
        <p>
          Feedback from <strong>{entry.name || "Anonymous"}</strong> will be permanently removed.
        </p>
        {failure && <div className="banner-error" role="alert">{failure}</div>}
        <div className="row">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={go} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- dashboard ---------------- */

function Dashboard({ onLogout }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [fRole, setFRole] = useState("");
  const [fRating, setFRating] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [modal, setModal] = useState(null); // {entry?} | null
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await listFeedback());
    } catch (ex) {
      setError(ex.message || "Could not load feedback.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!fRole || r.role === fRole) &&
        (!fRating || r.rating === Number(fRating)) &&
        (!fStatus || r.status === fStatus) &&
        (!needle || [r.name, r.email, r.liked, r.suggestions].join(" ").toLowerCase().includes(needle))
    );
  }, [rows, q, fRole, fRating, fStatus]);

  const avg = rows.length ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : "–";
  const newCount = rows.filter((r) => r.status === "new").length;

  async function quickStatus(r, status) {
    try {
      await updateFeedback(r.id, { ...r, status });
      load();
    } catch (ex) {
      setError(ex.message);
    }
  }

  function exportCsv() {
    const cols = ["created_at", "name", "role", "rating", "liked", "suggestions", "email", "status"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [cols.join(","), ...filtered.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "swapnearbohol-feedback.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <main className="container wide">
      <div className="topbar">
        <div className="title">
          <img src="/swapnear.png" alt="" />
          <h1>SwapNearBohol · Feedback Admin</h1>
        </div>
        <div className="actions">
          <button className="btn btn-primary btn-sm" onClick={() => setModal({})}>+ Add feedback</button>
          <button className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!filtered.length}>Export CSV</button>
          <Link className="btn btn-ghost btn-sm" to="/">View form</Link>
          <button className="btn btn-ghost btn-sm" onClick={onLogout}>Sign out</button>
        </div>
      </div>

      {!isRemote && (
        <div className="banner-error" style={{ background: "#fff3d6", color: "#8a5a00" }}>
          Demo mode: data is stored only in this browser. Connect Neon (see README) so feedback from all visitors lands here.
        </div>
      )}
      {error && <div className="banner-error" role="alert">{error}</div>}

      <section className="stats">
        <div className="card stat"><div className="num">{rows.length}</div><div className="lbl">Total responses</div></div>
        <div className="card stat"><div className="num">{avg}{rows.length ? " ★" : ""}</div><div className="lbl">Average rating</div></div>
        <div className="card stat"><div className="num">{newCount}</div><div className="lbl">New (unreviewed)</div></div>
      </section>

      <div className="toolbar">
        <input type="text" placeholder="Search name, email, comments…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select value={fRole} onChange={(e) => setFRole(e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select value={fRating} onChange={(e) => setFRating(e.target.value)} aria-label="Filter by rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
        </select>
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="card table-wrap">
        {loading ? (
          <div className="empty">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="empty">{rows.length ? "No feedback matches your filters." : "No feedback yet."}</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th><th>From</th><th>Rating</th><th>Liked</th><th>Suggestions</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>{fmtDate(r.created_at)}</td>
                  <td>
                    <strong>{r.name || "Anonymous"}</strong>
                    <div className="sub">{r.role}{r.email ? ` · ${r.email}` : ""}</div>
                  </td>
                  <td><Stars value={r.rating} /></td>
                  <td className="text">{r.liked || "—"}</td>
                  <td className="text">{r.suggestions || "—"}</td>
                  <td>
                    <select
                      className={`badge ${r.status}`}
                      value={r.status}
                      onChange={(e) => quickStatus(r, e.target.value)}
                      aria-label="Change status"
                      style={{ border: 0, width: "auto", padding: "3px 8px" }}
                    >
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => setModal({ entry: r })}>Edit</button>
                      <button className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => setToDelete(r)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <EntryModal
          entry={modal.entry}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {toDelete && (
        <ConfirmDelete
          entry={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={() => {
            setToDelete(null);
            load();
          }}
        />
      )}
    </main>
  );
}

export default function AdminPage() {
  const [signedIn, setSignedIn] = useState(isAdminSignedIn());
  if (!signedIn) return <Login onDone={() => setSignedIn(true)} />;
  return (
    <Dashboard
      onLogout={() => {
        adminLogout();
        setSignedIn(false);
      }}
    />
  );
}
