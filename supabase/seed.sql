-- Starter content. Edit freely in Table Editor.
-- Run after schema.sql. Safe to re-run: existing slugs are left alone.

-- The first post. Edit or add more in Table Editor → posts.
insert into public.posts (slug, title, summary, body, published, published_at) values
  ('hello-chat', 'hello, chat',
   'a new portfolio site, and a first post.',
   E'hey everyone! i built my own portfolio site to show the projects i''ve made, and to show off my ui/ux skills along the way.

i''m proud of how far i''ve come, and wanted to share it here. hopefully there''s a lot more to come :)
',
   true, now())
on conflict (slug) do nothing;
