-- Run once in Supabase SQL Editor. Safe to run again.
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill text not null,
  language text not null,
  content jsonb not null,
  score int,
  project text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.courses enable row level security;
grant select, insert, update, delete on public.courses to authenticated;
drop policy if exists "own courses" on public.courses;
create policy "own courses" on public.courses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
