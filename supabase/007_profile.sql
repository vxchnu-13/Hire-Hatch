-- Run once in Supabase SQL Editor, after 002_resume.sql. Safe to run again.
alter table public.profiles add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.profiles drop constraint if exists details_size;
alter table public.profiles add constraint details_size
  check (jsonb_typeof(details) = 'object' and pg_column_size(details) < 100000);
