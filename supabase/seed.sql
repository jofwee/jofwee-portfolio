-- Starter content, taken from your public GitHub repos. Edit freely in Table Editor.
-- Run after schema.sql. Safe to re-run: existing slugs are left alone.

insert into public.projects (slug, title, description, tags, live_url, repo_url, sort_order) values
  ('fixtrack', 'fixtrack',
   'repair-shop workspace with private customer tracking',
   '{typescript,react,vite,supabase}',
   'https://fixtrack-uphsd.vercel.app/', 'https://github.com/jofwee/fixtrack', 10),
  ('courtside', 'courtside',
   'fantasy basketball trade and roster analyzer',
   '{typescript,next.js,python,supabase}',
   'https://courtside-fantasy-basketball.vercel.app/', 'https://github.com/jofwee/courtside-fantasy-basketball', 20),
  ('microsleep-detection', 'microsleep detection',
   'fatigue and microsleep monitor for night-shift bpo agents',
   '{python,pytorch,supabase,computer vision}',
   null, 'https://github.com/jofwee/Microsleep-Detection-for-Night-Shift-BPO-Agents', 30),
  ('asterisk-design-studio', 'asterisk design studio',
   'architecture showroom website',
   '{typescript,react,vite,motion}',
   null, 'https://github.com/jofwee/asterisk-design-studio', 40),
  ('bn-open-viewer', 'bn open viewer',
   'dashboard for recently opened and closed osu! nominators',
   '{html,automation}',
   null, 'https://github.com/jofwee/BN-Open-Viewer', 50),
  ('news-automation', 'news automation',
   'python pipeline that scrapes and summarizes the news',
   '{python,web scraping,nlp}',
   null, 'https://github.com/jofwee/News-Python-Automation', 60)
on conflict (slug) do nothing;

-- One sample post so /blog isn't empty. Set published = false (or delete it) when you write a real one.
insert into public.posts (slug, title, summary, body, published, published_at) values
  ('hello-world', 'hello world',
   'a first post to test the blog.',
   E'# hello world\n\nthis is a **sample post**. replace it with your own writing.\n\n```ts\nconsole.log("hey there!")\n```\n',
   true, now())
on conflict (slug) do nothing;
