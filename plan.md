# Portfolio Plan

A personal portfolio inspired by [refact0r.dev](https://refact0r.dev/): dark, minimal and terminal-flavored, with an animated dot-field background.
**Leaving out:** the `/photos` gallery and the `/inspo` page.

---

## 1. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Vite + React + TypeScript** | Fast dev server, simple static build, deploys cleanly to Vercel |
| Routing | `react-router-dom` | `/about`, `/projects`, `/blog`, `/contact` |
| Styling | Plain CSS with CSS variables (or CSS Modules) | The design is small and token-driven, so a UI library isn't needed |
| Background | `<canvas>` 2D + `requestAnimationFrame` + `simplex-noise` | Matches how the reference builds its background (see §3) |
| Content and data | **Supabase** (Postgres + Storage) | Projects, blog posts, contact messages, project thumbnails |
| Blog rendering | `react-markdown` + `remark-gfm` + `rehype-highlight` | Write posts in Markdown and store them in Supabase |
| Hosting | **Vercel** | Git push deploys and preview URLs |
| Fonts | `@fontsource-variable/space-grotesk`, `@fontsource/space-mono` | Same pairing as the reference |

---

## 2. Design system

Values measured from the reference site:

```css
:root {
  --bg:        #121416;   /* rgb(18,20,22) page background */
  --text:      #bdc7db;   /* body text */
  --text-hi:   #dae2f1;   /* headings and hover */
  --muted:     #6b7385;   /* secondary text, counters like [20] */
  --accent-1:  #7aa2f7;   /* gradient accent (logo / highlights) */
  --accent-2:  #bb9af7;
  --dot:       #9aa5bd;   /* background dot colour */

  --font-sans: "Space Grotesk Variable", sans-serif;  /* body */
  --font-mono: "Space Mono", monospace;               /* headings, nav, links */
}
```

**Visual rules**
- Headings and nav use the monospace font, lowercase. The name uses leet styling, e.g. `jofwee`.
- Nav links are styled as paths: `/about  /projects  /blog  /contact`.
- Every link has an arrow affordance: `->` appears or slides in on hover.
- Page titles carry a dim count: `projects[12]`.
- Full-width top bar (logo at the left edge, nav at the right edge); content in a centred 800px column.
- Type scale matched to the reference: body 18px / 1.75, nav 22px, section headings 32px, page titles 48px.
- Thin 1px borders, square corners, and only subtle hover effects (colour shift, small translate).
- No drop shadows and no heavy gradients. Colour appears only in the logo or mark.

---

## 3. Background animation: is it doable in Vite + React?

**Yes.** The reference site is built with **SvelteKit**: it has `svelte-*` class hashes, and it's written in JavaScript/TypeScript, not another language. The background is a single **HTML `<canvas>` using the 2D context**, with no WebGL or Three.js. It draws a grid of small dots and changes each dot's brightness and size over time, likely with a noise function. That's plain browser JavaScript, so it ports to React directly.

### How it works
1. A full-screen fixed `<canvas>` sits behind the content (`position: fixed; inset: 0; z-index: -1`).
2. Lay out a grid of points every ~12–16px.
3. On each frame, sample `noise3D(x * scale, y * scale, time)` for each point. Map the result to opacity (and optionally radius), and draw a tiny square or circle.
4. Optional: brighten the dots near the mouse cursor (distance falloff).
5. Cap the device-pixel-ratio, resize the canvas on window resize, and pause the loop when the tab is hidden.

### React component sketch (`src/components/DotField.tsx`)
```tsx
import { useEffect, useRef } from "react";
import { createNoise3D } from "simplex-noise";

export default function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const noise = createNoise3D();
    const GAP = 14, SCALE = 0.004, SPEED = 0.00008;
    const mouse = { x: -9999, y: -9999 };
    let w = 0, h = 0, raf = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (let y = 0; y < h; y += GAP) {
        for (let x = 0; x < w; x += GAP) {
          let a = (noise(x * SCALE, y * SCALE, t * SPEED) + 1) / 2; // 0..1
          a = Math.pow(a, 3);                                       // sparse highlights
          const d = Math.hypot(x - mouse.x, y - mouse.y);
          a += Math.max(0, 1 - d / 150) * 0.5;                      // cursor glow
          if (a < 0.03) continue;
          ctx.fillStyle = `rgba(154,165,189,${Math.min(a, 1)})`;
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    resize();
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="dot-field" aria-hidden="true" />;
}
```
Mount it once in the root layout so it persists across route changes.
**Performance:** about 5–8k dots per frame is fine on a 2D canvas. If it ever stutters, move the work to an `OffscreenCanvas` in a Web Worker or port it to a WebGL fragment shader. Neither should be needed at first.

---

## 4. Pages and sections

| Route | Content |
|---|---|
| `/` (home) | Name in mono font + small logo mark, one-line intro ("hey there! i'm …"), path-style nav. Centered vertically, with the dot field fully visible. |
| `/about` | Short bio, current role or school, skills and tools list (mono "tag" chips), GitHub contributions graph (from github-contributions-api.jogruber.de, no token), experience or education timeline, a link to the résumé PDF. |
| `/projects` | Title `projects[N]`, then a 2-column grid of cards: thumbnail, `name ->`, one-line description. Each card links to a detail page or an external URL. Data comes from `src/content/projects.ts` (moved out of Supabase in December 2026). |
| `/projects/:slug` *(optional)* | Long write-up, tech used, links (live / repo), image gallery. |
| `/blog` | Title `blog[N]`, list of posts (date · title · reading time). |
| `/blog/:slug` | Markdown-rendered post with syntax highlighting. |
| `/contact` | Email, GitHub, LinkedIn, etc. as `name ->` links, plus a simple contact form saved to Supabase. |
| `/guestbook` | Visitor notes (see §4b). Linked from the nav as `/guestbook`. |
| `*` | Terminal-style 404: `404: path not found ->/home`. |

**Shared layout:** a top bar with the small logo and name on the left and the path nav on the right, shown on every page except home, plus a minimal footer (`© 2026 jofwee · built with vite + react`).

---

## 4b. Interactivity

These features make the site feel alive while keeping it minimal. **Core** items ship in Phase 6. **Extras** are optional and can be added anytime.

**Ground rules**
- Every effect respects `prefers-reduced-motion`: turn it off, or swap it for a simple fade.
- The site must stay fully usable with every effect ignored. Nothing important is reachable only through an easter egg.
- Keep effect code out of page components. Use small hooks and components that can be removed without breaking anything.

### Core
| Feature | How it works | Where |
|---|---|---|
| **Command palette** (`Ctrl+K` or `/`) | A terminal-style overlay with an input, a history (↑/↓) and Tab autocomplete. Commands: `help`, `ls`, `cd <page>`, `cat about.txt`, `open github\|linkedin\|email`, `theme <name>`, `clear`, `exit`. Unknown input prints `command not found: x`. A small `[ctrl+k]` hint sits in the nav. | `components/Terminal/` + `lib/commands.ts` (a map of command name → handler) |
| **Click ripples** | Each click adds `{x, y, start}` to a ripples array in `DotField`. Each frame, every dot gets extra brightness when its distance from a ripple's centre is close to `(now - start) * speed`; the ripple fades out and is removed after ~1.5s. | `DotField.tsx` |
| **Hover previews** | Hovering a project's `name ->` shows a floating thumbnail that follows the cursor with a slight lag (lerp in rAF). The project list can stay text-only. Turned off on touch devices (`(hover: none)`). | `components/HoverPreview.tsx` |
| **Guestbook** | `/guestbook` page: name + one-line message (max 140 characters), listed newest first as `[2026-12-10] name: message`. New entries are hidden until you approve them in the Supabase dashboard. | `pages/Guestbook.tsx`, `guestbook` table (§5) |

### Background extras
- **Dots form shapes:** on the first load of the home page, draw your name in a large font to a hidden offscreen canvas and read its pixels. Dots that fall on the text brighten for about 2s, then fade back into the noise.
- **Colour per page:** each route sets a target dot colour (`/projects` blue, `/blog` purple, …). `DotField` moves gradually toward it each frame so changes are smooth. The colour is passed through a small context or a CSS variable read once per route.
- **Cursor magnet:** dots within ~120px of the cursor shift away from it (or toward it) by a small amount based on distance.

### Terminal-feel extras
- **Typed page titles:** `projects[12]` types itself out at about 40ms per character, followed by a blinking `_`. Only on first view of each page in a session.
- **Hidden commands** (in the command palette): `sudo hire-me` (opens the résumé), `coffee` (ASCII mug), `matrix` (dots turn green and fall for 10s), `whoami`.

### Small touches
- **Text scramble on hover:** link text cycles through random characters for ~300ms, then settles left to right. Implemented as a `useScramble(text)` hook.
- **Live status line in the footer:** your local time (`Intl.DateTimeFormat` with your time zone) + "currently: …". Optional: "now playing" from Spotify, which needs a Vercel serverless function to keep the API token secret.
- **Theme switcher:** `default`, `gruvbox`, `light`. Each theme is a set of CSS variables on `[data-theme]`, saved in `localStorage`, and switchable through the command palette (`theme gruvbox`) or a nav toggle.
- **Blog post reactions:** a `✦ 12` button under each post. One reaction per browser (tracked in `localStorage`), counted with a Supabase RPC.
- **Visitor counter:** `visitor #01337` in the footer. Counted once per browser session with a Supabase RPC.

---

## 5. Supabase

### Tables
Projects were a table here until December 2026; they now live in `src/content/projects.ts`.

```sql
create table posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  summary      text,
  body         text not null,          -- markdown
  published    boolean default false,
  published_at timestamptz,
  created_at   timestamptz default now()
);

create table messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  body       text not null check (char_length(body) < 5000),
  created_at timestamptz default now()
);
```

### Row Level Security (required, because the anon key is public in the browser)
```sql
alter table posts    enable row level security;
alter table messages enable row level security;

create policy "public read posts"    on posts    for select using (published);
create policy "anyone can send"      on messages for insert with check (true);
-- no select/update/delete policies on messages, so only you (via the dashboard) can read them
```

### Interactivity tables (Phase 6)
```sql
create table guestbook (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 40),
  message    text not null check (char_length(message) between 1 and 140),
  approved   boolean default false,      -- you flip this in the dashboard
  created_at timestamptz default now()
);
alter table guestbook enable row level security;
create policy "read approved"  on guestbook for select using (approved);
create policy "anyone can sign" on guestbook for insert with check (approved = false);

create table post_reactions (
  post_slug text primary key,
  count     int not null default 0
);
create table site_stats (
  key   text primary key,               -- e.g. 'visitors'
  value bigint not null default 0
);
alter table post_reactions enable row level security;
alter table site_stats     enable row level security;
create policy "read reactions" on post_reactions for select using (true);
create policy "read stats"     on site_stats     for select using (true);

-- Counters are changed only through these functions, so visitors can't set arbitrary values
create function react(slug text) returns int
language sql security definer set search_path = public as $$
  insert into post_reactions (post_slug, count) values (slug, 1)
  on conflict (post_slug) do update set count = post_reactions.count + 1
  returning count;
$$;

create function bump_visitors() returns bigint
language sql security definer set search_path = public as $$
  insert into site_stats (key, value) values ('visitors', 1)
  on conflict (key) do update set value = site_stats.value + 1
  returning value;
$$;
```
Call these from the frontend with `supabase.rpc("react", { slug })` and `supabase.rpc("bump_visitors")`. They're lightweight counters, not abuse-proof. That's fine for a portfolio.

### Storage
- None. Project screenshots are files in `public/img/projects/<slug>/`.

### Client (`src/lib/supabase.ts`)
```ts
import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```
Only the **anon** key goes in the frontend. Never put the `service_role` key in a `VITE_` variable.

**Spam protection for the contact form (later):** add a honeypot field first. If spam gets through, add Cloudflare Turnstile verified in a Supabase Edge Function.

---

## 6. Project structure

```
jofwee-portfolio/
├─ public/
│  ├─ favicon.svg
│  └─ resume.pdf
├─ src/
│  ├─ components/
│  │  ├─ DotField.tsx       # background canvas
│  │  ├─ Nav.tsx            # path-style nav
│  │  ├─ Layout.tsx         # top bar + <Outlet/> + footer
│  │  ├─ ArrowLink.tsx      # link with "->" hover
│  │  ├─ ProjectCard.tsx
│  │  ├─ PageTitle.tsx      # "title[N]" heading + tab title
│  │  ├─ Logo.tsx
│  │  ├─ Markdown.tsx       # posts + project write-ups
│  │  ├─ Status.tsx         # loading / empty / error lines
│  │  ├─ ContactForm.tsx
│  │  ├─ HoverPreview.tsx   # floating project thumbnail
│  │  ├─ StatusLine.tsx     # footer clock / "currently"
│  │  └─ Terminal/          # command palette overlay
│  ├─ hooks/
│  │  ├─ useAsync.ts        # data loading with a session cache
│  │  ├─ useScramble.ts
│  │  ├─ useTypewriter.ts
│  │  ├─ useTheme.ts
│  │  └─ useReducedMotion.ts
│  ├─ pages/
│  │  ├─ Home.tsx
│  │  ├─ About.tsx
│  │  ├─ Projects.tsx
│  │  ├─ ProjectDetail.tsx
│  │  ├─ Blog.tsx
│  │  ├─ Post.tsx
│  │  ├─ Contact.tsx
│  │  ├─ Guestbook.tsx
│  │  └─ NotFound.tsx
│  ├─ lib/
│  │  ├─ commands.ts        # command palette commands
│  │  ├─ site.ts            # your name, bio, skills, timeline, links
│  │  ├─ types.ts
│  │  ├─ supabase.ts
│  │  └─ queries.ts         # getProjects(), getPost(slug), sendMessage()
│  ├─ styles/
│  │  ├─ tokens.css         # CSS variables from §2
│  │  └─ global.css
│  ├─ App.tsx               # routes
│  └─ main.tsx
├─ .env.local               # VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (git-ignored)
├─ vercel.json             # SPA rewrite
└─ package.json
```

---

## 7. Deployment (Vercel)

1. Push the repo to GitHub and import it in Vercel. The framework preset is **Vite**, the build command is `npm run build`, and the output directory is `dist`.
2. Add environment variables in Vercel: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. Add an SPA fallback so refreshing `/projects` doesn't return a 404:
   ```json
   // vercel.json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
4. Optional: connect a custom domain.

**SEO note:** a Vite SPA renders on the client, so link previews (Discord, LinkedIn) only see `index.html`. Put good default `<meta>` and Open Graph tags in `index.html`. If per-page previews matter later, consider prerendering, for example `vite-plugin-prerender` or moving to a meta-framework.

---

## 8. Build phases

**Phase 1: Setup**
- [x] `npm create vite@latest jofwee-portfolio -- --template react-ts`
- [x] Install `react-router-dom @supabase/supabase-js simplex-noise react-markdown remark-gfm rehype-highlight @fontsource-variable/space-grotesk @fontsource/space-mono`
- [x] Add the design tokens and global CSS

**Phase 2: Shell and background**
- [x] `DotField` canvas, with reduced-motion support and pausing when the tab is hidden
- [x] `Layout`, `Nav`, `ArrowLink`, routes, 404 page
- [x] Home page

**Phase 3: Static pages**
- [x] About page (hard-coded content is fine)
- [x] Contact links

**Phase 4: Supabase**
- [x] Create the project, tables, RLS policies and storage bucket (`supabase/schema.sql`, `supabase/seed.sql`)
- [x] Projects list and detail pages (from the database at first; since December 2026 from `src/content/projects.ts`, split into projects and commissions)
- [x] Blog list and post pages from the database
- [x] Contact form inserting into `messages` (honeypot + minimum fill time against bots)

**Phase 5: Polish**
- [x] Page transitions (fade + rise on route change; typewriter titles are in Phase 7)
- [x] Responsive layout: one column on mobile, nav wraps
- [x] Loading and empty states
- [x] Accessibility: focus outlines, `aria-hidden` on the canvas, colour contrast (muted 5.2:1, field borders 3.2:1), focus moves to the page after navigation, skip link
- [x] Error page for crashes and stale files after a redeploy
- [x] Meta and OG tags, link-preview image, apple touch icon, robots.txt (`VITE_SITE_URL` in `.env`: update after deploying)

**Phase 6: Interactivity (core)**
- [x] `useReducedMotion` hook, used by every effect below
- [x] Click ripples in `DotField`
- [x] Command palette: overlay, input, history, autocomplete, base commands, `[ctrl+k]` hint
- [x] Hover previews on the projects list (new grid/list toggle; turned off on touch devices)
- [x] Guestbook table + RLS, `/guestbook` page, approval flow in the dashboard (`supabase/guestbook.sql`: run it in the SQL Editor)

**Phase 7: Interactivity (extras, pick any)**
- [x] Typed page titles
- [x] Text scramble on link hover
- [x] Theme switcher (`default` / `gruvbox` / `light`), plus the `theme` command
- [x] Colour per page for the dot field
- [x] Dots form your name on the home page
- [x] Cursor magnet
- [x] Hidden commands (`sudo hire-me`, `coffee`, `matrix`, `whoami`)
- [x] Footer status line (time + "currently"; Spotify later)
- [x] Post reactions + visitor counter (RPCs from §5) (`supabase/extras.sql`: run it in the SQL Editor)

**Phase 8: Ship**
- [x] Deploy to Vercel, set environment variables, test the SPA routes (direct loads of every route, 404s, headers, asset caching)
- [ ] Lighthouse pass (target 90+ for performance and accessibility). First run, mobile: accessibility, best practices and SEO 100 everywhere; performance home 95 (desktop 100), about 94, projects 88, blog post 76. Fixes since: highlighter loads only for posts with code, database-only Supabase client (main script 593 → 391 KB), Supabase preconnect, font preloads and steady typed titles (layout shift: projects 0.195 → 0.007, project pages 0.18 → 0.002). Re-run on the live site after deploying

---

## 9. Content checklist (to gather)
- [x] Display name / handle and a one-line intro (draft in `site.ts`, marked TODO)
- [ ] Bio paragraph, skills list, résumé PDF (résumé and skills done; the bio still has `[hobby]` placeholders)
- [x] 4–8 projects: title, one-liner, screenshot, links (5 projects, 5 commissions)
- [x] Social links: email, GitHub, LinkedIn, …
- [ ] 1–2 starter blog posts (optional at launch)
