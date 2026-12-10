// Shared helpers for the Vercel serverless functions (files starting with "_" are not routes).
import postgres from "postgres";
import crypto from "node:crypto";

export const ROLES = ["Student", "Teacher", "Visitor", "Other"];
export const STATUSES = ["new", "reviewed", "resolved"];

// Supabase database. Vercel's Supabase integration adds POSTGRES_URL for you.
let client;
// Vercel may add a prefix to the names (e.g. STORAGE_POSTGRES_URL or SUPABASE_POSTGRES_URL),
// so look for any variable that ends in POSTGRES_URL or DATABASE_URL.
function findDbUrl() {
  const env = process.env;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  const key = Object.keys(env).find((k) => /(POSTGRES_URL|DATABASE_URL)$/.test(k) && env[k]);
  return key ? env[key] : "";
}
export function db() {
  const url = findDbUrl();
  if (!url) throw new Error("No database connected. Add Supabase in Vercel > Storage.");
  // prepare:false is needed for Supabase's connection pooler; max:1 suits serverless.
  const local = /localhost|127\.0\.0\.1/.test(url);
  // Drop extras like "?sslmode=require&supa=base-pooler.x" that Vercel adds; SSL is set below.
  const cleanUrl = url.split("?")[0];
  client ??= postgres(cleanUrl, { prepare: false, max: 1, ssl: local ? false : "require" });
  return client;
}

export function send(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.end(data === undefined ? "" : JSON.stringify(data));
}

const secret = () => process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "";
const sign = (payload) => crypto.createHmac("sha256", secret()).update(payload).digest("hex");

// Token = "<expiry ms>.<signature>", valid for 8 hours.
export function makeToken() {
  const exp = String(Date.now() + 8 * 60 * 60 * 1000);
  return `${exp}.${sign(exp)}`;
}

export function isAdmin(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !secret() || Number(exp) < Date.now()) return false;
  const good = Buffer.from(sign(exp));
  const got = Buffer.from(sig);
  return good.length === got.length && crypto.timingSafeEqual(good, got);
}

export function passwordMatches(password) {
  const want = Buffer.from(process.env.ADMIN_PASSWORD || "");
  const got = Buffer.from(String(password || ""));
  return want.length > 0 && want.length === got.length && crypto.timingSafeEqual(want, got);
}

// Validate and trim a feedback row coming from the browser.
export function clean(body = {}, { allowStatus = false } = {}) {
  const s = (v, max) => String(v ?? "").trim().slice(0, max);
  const row = {
    name: s(body.name, 120),
    role: body.role,
    rating: Number(body.rating),
    liked: s(body.liked, 2000),
    suggestions: s(body.suggestions, 2000),
    email: s(body.email, 200),
    status: allowStatus && STATUSES.includes(body.status) ? body.status : "new",
  };
  if (!ROLES.includes(row.role)) throw new Error("Please choose a valid role.");
  if (!Number.isInteger(row.rating) || row.rating < 1 || row.rating > 5) throw new Error("Rating must be 1 to 5.");
  return row;
}

// Turn a database error into a message that says what to fix.
export function explain(e) {
  const m = String(e?.message || e);
  if (/No database connected/.test(m)) return m;
  if (/relation .*feedback.* does not exist/i.test(m)) return "The feedback table is missing. Run supabase.sql in the Supabase SQL Editor.";
  if (/password authentication failed|Tenant or user not found/i.test(m)) return "Wrong database password or user in POSTGRES_URL.";
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|getaddrinfo|connect/i.test(m)) return "Can't reach the database. Check POSTGRES_URL in Vercel.";
  return "Server error: " + m.slice(0, 200);
}
