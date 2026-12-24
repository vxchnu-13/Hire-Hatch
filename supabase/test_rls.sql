-- Local test only (plain Postgres). Do NOT run in Supabase.
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
create role authenticated;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to authenticated;
\i supabase/001_profiles.sql
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', '{"full_name":"A"}'),
                              ('00000000-0000-0000-0000-00000000000b', '{"full_name":"B"}');
set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
do $$
declare n int;
begin
  assert (select count(*) from public.profiles) = 1, 'A must see only own row';
  update public.profiles set full_name = 'x' where id <> auth.uid();
  get diagnostics n = row_count;
  assert n = 0, 'A must not update B';
  begin
    insert into public.profiles (id) values ('00000000-0000-0000-0000-00000000000b');
    raise exception 'insert for another user was allowed';
  exception when insufficient_privilege then null;
  end;
  raise notice 'RLS OK';
end $$;
