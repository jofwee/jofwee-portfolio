-- Guestbook (plan.md §4b, Phase 6)
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to re-run.
-- New entries are hidden until you approve them: Table Editor → guestbook → tick "approved".

create table if not exists public.guestbook (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  message    text not null check (char_length(btrim(message)) between 1 and 140),
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists guestbook_approved_created_idx
  on public.guestbook (created_at desc) where approved;

alter table public.guestbook enable row level security;

drop policy if exists "read approved" on public.guestbook;
create policy "read approved" on public.guestbook
  for select to anon, authenticated using (approved);

drop policy if exists "anyone can sign" on public.guestbook;
create policy "anyone can sign" on public.guestbook
  for insert to anon, authenticated with check (approved = false);

-- Visitors may only fill in name and message: approved and created_at always use their defaults,
-- so nobody can approve their own entry or backdate it.
revoke insert on public.guestbook from anon, authenticated;
grant insert (name, message) on public.guestbook to anon, authenticated;

-- Same hardening for the contact form (it only ever sends these three columns).
revoke insert on public.messages from anon, authenticated;
grant insert (name, email, body) on public.messages to anon, authenticated;
