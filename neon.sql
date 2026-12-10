-- Run once in the Neon SQL Editor (Neon console > your project > SQL Editor).
create table if not exists feedback (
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
