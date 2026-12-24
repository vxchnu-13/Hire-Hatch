-- Run once in Supabase SQL Editor, after 001_profiles.sql. Safe to run again.
alter table public.profiles add column if not exists resume_text text not null default '';
alter table public.profiles add column if not exists resume_path text;

insert into storage.buckets (id, name, public, file_size_limit)
values ('resumes', 'resumes', false, 5242880)
on conflict (id) do nothing;

-- Each user can touch only files inside a folder named with their own user id.
drop policy if exists "own resume files" on storage.objects;
create policy "own resume files" on storage.objects
  for all to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
