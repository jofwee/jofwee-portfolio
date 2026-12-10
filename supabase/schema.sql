-- Portfolio schema (plan.md §5, Phase 4)
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: it skips anything that already exists.

-- ─── projects ──────────────────────────────────────────────
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null check (slug ~ '^[a-z0-9-]+$'),
  title        text not null,
  description  text not null,          -- one-liner for the card
  body         text,                   -- markdown for the detail page
  thumbnail    text,                   -- public URL from the project-images bucket
  tags         text[] not null default '{}',
  live_url     text,
  repo_url     text,
  sort_order   int not null default 0, -- lower shows first
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ─── posts ─────────────────────────────────────────────────
create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null check (slug ~ '^[a-z0-9-]+$'),
  title        text not null,
  summary      text,
  body         text not null,          -- markdown
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now()
);

-- ─── messages (contact form) ───────────────────────────────
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 100),
  email      text not null check (char_length(email) between 3 and 254 and email like '%@%'),
  body       text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

-- ─── Row Level Security ────────────────────────────────────
-- The anon key is public in the browser, so these policies are what keep the data safe.
alter table public.projects enable row level security;
alter table public.posts    enable row level security;
alter table public.messages enable row level security;

drop policy if exists "public read projects" on public.projects;
create policy "public read projects" on public.projects
  for select to anon, authenticated using (published);

drop policy if exists "public read posts" on public.posts;
create policy "public read posts" on public.posts
  for select to anon, authenticated using (published);

drop policy if exists "anyone can send" on public.messages;
create policy "anyone can send" on public.messages
  for insert to anon, authenticated with check (true);
-- No select/update/delete policy on messages: visitors can send but never read.
-- You read them in the dashboard (Table Editor → messages).

-- ─── Storage: project thumbnails ───────────────────────────
-- Public bucket, so images load by URL. Upload through the dashboard (Storage → project-images).
insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true)
on conflict (id) do nothing;
