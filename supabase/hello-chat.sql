-- Replaces the sample post with "hello, chat" and removes the test rows from the form checks.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to re-run.

-- The sample post and its reaction count
delete from public.posts where slug = 'hello-world';
delete from public.post_reactions where post_slug = 'hello-world';

-- Test entries left by the contact form and guestbook checks
delete from public.messages  where name = 'claude test';
delete from public.guestbook where name = 'claude test';

-- The first real post
insert into public.posts (slug, title, summary, body, published, published_at) values
  ('hello-chat', 'hello, chat',
   'a new portfolio site, and a first post.',
   E'hey everyone! i built my own portfolio site to show the projects i''ve made, and to show off my ui/ux skills along the way.\n\ni''m proud of how far i''ve come, and wanted to share it here. hopefully there''s a lot more to come :)\n',
   true, now())
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  body = excluded.body,
  published = true;
