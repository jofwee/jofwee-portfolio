-- Post reactions + visitor counter (plan.md §4b, Phase 7)
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to re-run.
-- Visitors can read the counts, but can only change them through the two functions below
-- (one step up at a time), never by writing to the tables directly.

create table if not exists public.post_reactions (
  post_slug text primary key references public.posts (slug) on delete cascade,
  count     int not null default 0 check (count >= 0)
);

create table if not exists public.site_stats (
  key   text primary key,
  value bigint not null default 0
);

alter table public.post_reactions enable row level security;
alter table public.site_stats     enable row level security;

drop policy if exists "read reactions" on public.post_reactions;
create policy "read reactions" on public.post_reactions for select to anon, authenticated using (true);

drop policy if exists "read stats" on public.site_stats;
create policy "read stats" on public.site_stats for select to anon, authenticated using (true);

-- +1 reaction on a published post; returns the new count (null if the post doesn't exist).
create or replace function public.react(slug text)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count int;
begin
  if not exists (select 1 from posts p where p.slug = react.slug and p.published) then
    return null;
  end if;
  insert into post_reactions (post_slug, count) values (react.slug, 1)
  on conflict (post_slug) do update set count = post_reactions.count + 1
  returning count into new_count;
  return new_count;
end;
$$;

-- +1 visitor; returns the new total. The site calls it once per browser session.
create or replace function public.bump_visitors()
returns bigint
language sql
security definer
set search_path = public
as $$
  insert into site_stats (key, value) values ('visitors', 1)
  on conflict (key) do update set value = site_stats.value + 1
  returning value;
$$;

revoke all on function public.react(text) from public;
revoke all on function public.bump_visitors() from public;
grant execute on function public.react(text) to anon, authenticated;
grant execute on function public.bump_visitors() to anon, authenticated;
