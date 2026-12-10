# SwapNearBohol Feedback

React (Vite) feedback site with an admin dashboard, hosted on Vercel with a Neon database.

- `/` public feedback form (name, role, 1–5 stars, what you liked, suggestions, email)
- `/admin` admin dashboard: view, search/filter, add, edit, delete, change status, export CSV

## How it fits together

Browser (React site)  →  `/api/*` (Vercel functions)  →  Neon (Postgres database)

The browser never sees the database password. Only the Vercel functions in `api/` talk to Neon.

## Run on your laptop

```bash
npm install
npm run dev        # http://localhost:5173  (demo mode: data stays in your browser, password admin123)
```

## Deploy (Neon + GitHub + Vercel)

1. **Neon:** create a project at https://neon.tech, open **SQL Editor**, paste `neon.sql`, click **Run**.
   Then click **Connect** and copy the connection string (starts with `postgresql://`).
2. **GitHub:** create an empty repository and push this folder to it.
3. **Vercel:** Add New → Project → import the repository (Vite is detected). Before deploying, add these
   Environment Variables:

   | Name | Value |
   | --- | --- |
   | `VITE_STORAGE` | `neon` |
   | `DATABASE_URL` | the Neon connection string |
   | `ADMIN_PASSWORD` | the password you will use at `/admin` |
   | `AUTH_SECRET` | any long random text |

4. Click **Deploy**, open the site, send a test feedback, then sign in at `/admin`.

If you change an environment variable later, redeploy (Deployments → ⋯ → Redeploy) so it takes effect.

`supabase.sql` is no longer used and can be deleted.
