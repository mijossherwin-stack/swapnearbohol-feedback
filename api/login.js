// POST /api/login  { password }  ->  { token }
import { send, makeToken, passwordMatches } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  if (!process.env.ADMIN_PASSWORD) return send(res, 500, { error: "ADMIN_PASSWORD is not set on the server." });
  if (!passwordMatches(req.body?.password)) return send(res, 401, { error: "Incorrect password." });
  return send(res, 200, { token: makeToken() });
}
