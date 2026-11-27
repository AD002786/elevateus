-- Run this once in Supabase → SQL Editor to create the comments table.

create table if not exists public.flyer_comments (
  id          bigint generated always as identity primary key,
  flyer_id    text        not null check (char_length(flyer_id) between 1 and 80),
  author      text        not null check (char_length(author) between 1 and 60),
  body        text        not null check (char_length(body) between 1 and 1000),
  created_at  timestamptz not null default now()
);

create index if not exists flyer_comments_flyer_idx on public.flyer_comments (flyer_id, created_at);

alter table public.flyer_comments enable row level security;

-- Anyone with the page can read comments and add new ones.
-- Nobody can edit or delete through the public key; do that from the Supabase dashboard.
drop policy if exists "read comments" on public.flyer_comments;
create policy "read comments" on public.flyer_comments
  for select to anon using (true);

drop policy if exists "add comments" on public.flyer_comments;
create policy "add comments" on public.flyer_comments
  for insert to anon with check (true);

grant usage on schema public to anon;
grant select, insert on public.flyer_comments to anon;
