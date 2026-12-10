# SwapNearBohol Feedback

A feedback form for SwapNear Bohol with an admin page (`/admin`).

## Run on your laptop (demo mode)
```
npm install
npm run dev
```
Data stays in your browser. Admin password: `admin123`.

## Put it online (GitHub + Vercel + Supabase)
1. Push this folder to GitHub.
2. **Vercel:** Add New > Project > import the repo > Deploy.
3. **Supabase:** in the Vercel project open **Storage** > **Create Database** > **Supabase** > region Singapore > Create, and connect it to the project. Vercel adds `POSTGRES_URL` for you.
4. Open the database in Supabase (**Open in Supabase**) > **SQL Editor** > paste `supabase.sql` > **Run**.
5. Vercel > **Settings > Environment Variables**:

   | Name | Value |
   |---|---|
   | `VITE_STORAGE` | `supabase` |
   | `ADMIN_PASSWORD` | your admin password |
   | `AUTH_SECRET` | any long random text |

6. **Deployments > ... > Redeploy**.
7. Test: `https://your-link.vercel.app/api/feedback` should show `{"error":"Please sign in again."}`. Then send feedback and sign in at `/admin`.
