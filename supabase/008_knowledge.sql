-- Run once in Supabase SQL Editor. Safe to run again.
create extension if not exists vector with schema extensions;

create table if not exists public.knowledge (
  id text primary key,
  title text not null,
  body text not null,
  embedding extensions.vector(768) not null
);
alter table public.knowledge enable row level security;
grant select on public.knowledge to authenticated;
grant select, insert, update, delete on public.knowledge to service_role;

-- shared career notes: every signed-in user may read, only the server key may write
drop policy if exists "read knowledge" on public.knowledge;
create policy "read knowledge" on public.knowledge for select to authenticated using (true);

-- a few dozen rows, so an exact scan is used and no vector index is needed
create or replace function public.match_knowledge(query extensions.vector(768), match_count int default 3)
returns table (title text, body text, similarity float)
language sql stable
set search_path = public, extensions
as $$
  select k.title, k.body, 1 - (k.embedding <=> query) as similarity
  from public.knowledge k
  order by k.embedding <=> query
  limit least(match_count, 10);
$$;
grant execute on function public.match_knowledge to authenticated;
