-- Run once in the Supabase SQL editor to enable shared storage.
-- Then create one admin user under Authentication > Users.

create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null default '',
  role        text not null check (role in ('Student','Teacher','Visitor','Other')),
  rating      int  not null check (rating between 1 and 5),
  liked       text not null default '',
  suggestions text not null default '',
  email       text not null default '',
  status      text not null default 'new' check (status in ('new','reviewed','resolved'))
);

alter table public.feedback enable row level security;

-- Anyone (the public form) may submit feedback, but only as a new entry.
create policy "public can submit" on public.feedback
  for insert to anon
  with check (status = 'new');

-- Only signed-in admins can read, edit, or delete.
create policy "admins read"   on public.feedback for select to authenticated using (true);
create policy "admins update" on public.feedback for update to authenticated using (true) with check (true);
create policy "admins delete" on public.feedback for delete to authenticated using (true);
create policy "admins insert" on public.feedback for insert to authenticated with check (true);
