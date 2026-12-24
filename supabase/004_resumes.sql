-- Run once in Supabase SQL Editor. Safe to run again.
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);
alter table public.resumes enable row level security;
grant select, insert, update, delete on public.resumes to authenticated;
drop policy if exists "own resumes" on public.resumes;
create policy "own resumes" on public.resumes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
