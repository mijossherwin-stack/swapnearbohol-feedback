// Data layer for SwapNearBohol Feedback.
//
// Two modes, chosen automatically:
//  - Local demo mode (default): data lives in this browser's localStorage.
//  - Supabase mode: set VITE_STORAGE=supabase, and every visitor's feedback goes through
//    /api (Vercel functions) to one shared Supabase table. See README.md and supabase.sql.

const LOCAL_ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || "admin123";

// Database mode: set VITE_STORAGE=supabase. The site then talks to /api (Vercel functions),
// which talk to the Supabase database. Otherwise data stays in this browser.
// The live site (npm run build, e.g. on Vercel) always saves to Supabase.
// "npm run dev" on your laptop uses browser-only demo mode, unless VITE_STORAGE says otherwise.
const storage = String(import.meta.env.VITE_STORAGE || "").toLowerCase();
export const isRemote = storage ? storage !== "local" : import.meta.env.PROD;
// Supabase mode signs in with the admin password only (no email).
export const usesEmailLogin = false;

const STORE_KEY = "snb_feedback_v1";
const TOKEN_KEY = "snb_admin_token";

export const ROLES = ["Student", "Teacher", "Visitor", "Other"];
export const STATUSES = ["new", "reviewed", "resolved"];

/* ---------- helpers ---------- */

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const readLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || [];
  } catch {
    return [];
  }
};
const writeLocal = (rows) => localStorage.setItem(STORE_KEY, JSON.stringify(rows));

const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `Server error (${res.status}). Check the Vercel function logs.`);
  }
  if (res.status !== 204 && data === null) {
    throw new Error(
      `The server did not answer (status ${res.status}). Make sure the "api" folder is on GitHub and Vercel redeployed.`
    );
  }
  return data;
}

const clean = (f) => ({
  name: (f.name || "").trim(),
  role: f.role,
  rating: Number(f.rating),
  liked: (f.liked || "").trim(),
  suggestions: (f.suggestions || "").trim(),
  email: (f.email || "").trim(),
});

/* ---------- public: submit feedback ---------- */

export async function submitFeedback(form) {
  const row = { ...clean(form), status: "new" };
  if (isRemote) {
    await api("/feedback", { method: "POST", body: row });
    return;
  }
  writeLocal([{ id: uid(), created_at: new Date().toISOString(), ...row }, ...readLocal()]);
}

/* ---------- admin auth ---------- */

export const isAdminSignedIn = () => Boolean(getToken());

export async function adminLogin(email, password) {
  if (isRemote) {
    const data = await api("/login", { method: "POST", body: { password } });
    sessionStorage.setItem(TOKEN_KEY, data.token);
    return;
  }
  if (password !== LOCAL_ADMIN_PASSWORD) throw new Error("Incorrect password.");
  sessionStorage.setItem(TOKEN_KEY, "local-admin");
}

export function adminLogout() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/* ---------- admin CRUD ---------- */

export async function listFeedback() {
  if (isRemote) {
    return api("/feedback");
  }
  return readLocal().sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createFeedback(form) {
  const row = { ...clean(form), status: form.status || "new" };
  if (isRemote) {
    return api("/feedback", { method: "POST", body: row });
  }
  const created = { id: uid(), created_at: new Date().toISOString(), ...row };
  writeLocal([created, ...readLocal()]);
  return created;
}

export async function updateFeedback(id, form) {
  const patch = { ...clean(form), status: form.status };
  if (isRemote) {
    return api(`/feedback?id=${encodeURIComponent(id)}`, { method: "PATCH", body: patch });
  }
  const rows = readLocal().map((r) => (r.id === id ? { ...r, ...patch } : r));
  writeLocal(rows);
  return rows.find((r) => r.id === id);
}

export async function deleteFeedback(id) {
  if (isRemote) {
    await api(`/feedback?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    return;
  }
  writeLocal(readLocal().filter((r) => r.id !== id));
}
