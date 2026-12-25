-- Run once in Supabase SQL Editor. Safe to run again.
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company text not null,
  role text not null,
  link text not null default '',
  status text not null default 'saved' check (status in ('saved','applied','interview','offer','rejected')),
  deadline date,
  interview_at timestamptz,
  approved_at timestamptz,
  applied_at timestamptz,
  proof_path text,
  created_at timestamptz not null default now(),
  -- an application can never be recorded without the user's approval and a proof
  check (applied_at is null or (approved_at is not null and proof_path is not null))
);
alter table public.jobs enable row level security;
grant select, insert, update, delete on public.jobs to authenticated;
drop policy if exists "own jobs" on public.jobs;
create policy "own jobs" on public.jobs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit)
values ('proofs', 'proofs', false, 5242880) on conflict (id) do nothing;
drop policy if exists "own proof files" on storage.objects;
create policy "own proof files" on storage.objects for all to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = (select auth.uid())::text);
