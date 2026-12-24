-- Local test only (run on the same database after test_rls.sql). Do NOT run in Supabase.
reset role;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select string_to_array(n, '/') $$;
grant usage on schema storage to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
\i supabase/002_resume.sql
insert into storage.objects values ('resumes', '00000000-0000-0000-0000-00000000000b/resume.pdf');
set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
do $$
begin
  assert (select count(*) from storage.objects) = 0, 'A must not see B file';
  insert into storage.objects values ('resumes', '00000000-0000-0000-0000-00000000000a/resume.pdf');
  begin
    insert into storage.objects values ('resumes', '00000000-0000-0000-0000-00000000000b/x.pdf');
    raise exception 'write into B folder was allowed';
  exception when insufficient_privilege then null;
  end;
  raise notice 'STORAGE RLS OK';
end $$;
