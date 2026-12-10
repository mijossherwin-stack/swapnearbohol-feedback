// /api/feedback
//   POST            public: submit feedback (status is always "new")
//   GET             admin: list all feedback, newest first
//   POST  (admin)   admin: add feedback with any status
//   PATCH ?id=...   admin: edit feedback
//   DELETE ?id=...  admin: delete feedback
import { db, send, isAdmin, clean, explain } from "./_lib.js";

export default async function handler(req, res) {
  try {
    const sql = db();
    const admin = isAdmin(req);
    const id = req.query?.id;

    if (req.method === "POST") {
      const r = clean(req.body, { allowStatus: admin });
      const [row] = await sql`
        insert into feedback (name, role, rating, liked, suggestions, email, status)
        values (${r.name}, ${r.role}, ${r.rating}, ${r.liked}, ${r.suggestions}, ${r.email}, ${r.status})
        returning *`;
      return send(res, 201, admin ? row : { ok: true });
    }

    if (!admin) return send(res, 401, { error: "Please sign in again." });

    if (req.method === "GET") {
      return send(res, 200, await sql`select * from feedback order by created_at desc`);
    }
    if (req.method === "PATCH") {
      if (!id) return send(res, 400, { error: "Missing id" });
      const r = clean(req.body, { allowStatus: true });
      const [row] = await sql`
        update feedback set name = ${r.name}, role = ${r.role}, rating = ${r.rating}, liked = ${r.liked},
          suggestions = ${r.suggestions}, email = ${r.email}, status = ${r.status}
        where id = ${id} returning *`;
      return row ? send(res, 200, row) : send(res, 404, { error: "Not found" });
    }
    if (req.method === "DELETE") {
      if (!id) return send(res, 400, { error: "Missing id" });
      await sql`delete from feedback where id = ${id}`;
      return send(res, 204);
    }
    return send(res, 405, { error: "Method not allowed" });
  } catch (e) {
    const userError = /valid role|Rating must/.test(e.message);
    if (!userError) console.error("feedback api error:", e);
    return send(res, userError ? 400 : 500, { error: userError ? e.message : explain(e) });
  }
}
