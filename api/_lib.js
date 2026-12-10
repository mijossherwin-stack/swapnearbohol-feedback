// Shared helpers for the Vercel serverless functions (files starting with "_" are not routes).
import { neon } from "@neondatabase/serverless";
import crypto from "node:crypto";

export const ROLES = ["Student", "Teacher", "Visitor", "Other"];
export const STATUSES = ["new", "reviewed", "resolved"];

export function db() {
  // Works with a Neon database made from Vercel's Storage tab (it adds these for you).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("No database connected. Add one in Vercel → Storage.");
  return neon(url);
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
