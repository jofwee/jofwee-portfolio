import type { Project } from '../lib/types'

/*
 * Projects and commissions, shown on /projects in this order (each section keeps its own order).
 * Edit here and redeploy. Screenshots go in public/img/projects/<slug>/:
 *   cover.webp            the card's thumbnail (16:9)
 *   01-....webp, 02-...   the scrolling strip on the project's page, in order (16:9, e.g. 1440x810)
 * then run `python scripts/resize_images.py` to make the smaller copies phones load (01-home-800.webp, ...).
 *
 *   kind                  'project' or 'commission': which section it's listed under
 *   description           the one-liner on the card and under the title
 *   body                  the write-up below the screenshots, in markdown (null for none)
 *   live_url / repo_url   the "site" and "source" links (null to hide)
 */
export const projects: Project[] = [
  {
    slug: 'waneella-gallery',
    kind: 'project',
    title: 'waneella gallery',
    description: 'after hours: a 3D digital museum of waneella’s pixel art, for reading & visual arts (contributor)',
    tags: ['three.js', 'javascript', 'blender'],
    thumbnail: '/img/projects/waneella-gallery/cover.webp',
    images: [
      '/img/projects/waneella-gallery/01-entrance.webp',
      '/img/projects/waneella-gallery/02-radiant.webp',
      '/img/projects/waneella-gallery/03-milk-tea.webp',
      '/img/projects/waneella-gallery/04-0542.webp',
      '/img/projects/waneella-gallery/05-artwork-details.webp',
      '/img/projects/waneella-gallery/06-collection.webp',
    ],
    live_url: 'https://waneellagallery.vercel.app/',
    repo_url: 'https://github.com/ey2ron/Interactive-digital-museum',
    body: `
**After Hours**, a group project for reading & visual arts: a digital museum where you walk through sixteen pixel-art works by Waneella in a 3D gallery at night. I was a contributor, working on how you move through it.

- **what I built:** smooth, collision-aware 3D navigation, and first-person free roam with the keyboard and mouse, or a joystick on phones
- **guided tour:** transitions from artwork to artwork, by scrolling, swiping, or jumping from the timeline along the bottom
- **artwork details:** each piece opens with its title, description and a link to the original
- **the collection:** an index of Waneella's animated scenes, each linked to the full film on YouTube
- responsive on desktop and mobile, with accessibility features and ambient music
`,
  },
  {
    slug: 'microsleep-detection',
    kind: 'project',
    title: 'microsleep detection (thesis)',
    description: 'fatigue and microsleep monitor for night-shift bpo agents',
    tags: ['python', 'pytorch', 'supabase', 'computer vision'],
    thumbnail: '/img/projects/microsleep-detection/cover.webp',
    images: [
      '/img/projects/microsleep-detection/01-dashboard-live.webp',
      '/img/projects/microsleep-detection/02-dashboard-queue.webp',
      '/img/projects/microsleep-detection/03-dashboard-calls.webp',
      '/img/projects/microsleep-detection/04-dashboard-simulation.webp',
      '/img/projects/microsleep-detection/05-dashboard-alerts.webp',
      '/img/projects/microsleep-detection/06-dashboard-agents.webp',
      '/img/projects/microsleep-detection/07-dashboard-reports.webp',
      '/img/projects/microsleep-detection/09-agent-sign-in.webp',
      '/img/projects/microsleep-detection/10-agent-desk.webp',
    ],
    live_url: null,
    repo_url: 'https://github.com/jofwee/Microsleep-Detection-for-Night-Shift-BPO-Agents',
    body: `
My thesis: a fatigue monitor for night-shift BPO call agents. The agent's webcam watches for signs of drowsiness during a shift, and team leaders see the whole floor on their own dashboard.

- **live:** who's on a call, in wrap-up or on hold, waiting callers, and open alerts to acknowledge
- **queue, calls and reports:** service level, abandoned calls, calls by hour, every call with its outcome, and fatigue through the day per agent
- **alerts:** repeated microsleeps, and spoof or identity-mismatch warnings when the face on camera isn't the enrolled agent
- **simulation:** generates realistic call traffic for testing, with its settings and seed saved so a run can be repeated
- **agents and team:** each agent's status and fatigue counts; accounts, face enrollment and an audit trail
- **agent desk:** going available first checks that it's the agent (face match and a real-face check), then measures eye openness, blinks, mouth opening and head angle each frame
- **events:** microsleeps (eyes closed over half a second), yawns (mouth open over two seconds), head nods and tilts, and long blinks
- **privacy:** the picture stays on the agent's PC; only events and per-minute averages are sent
`,
  },
  {
    slug: 'news-automation',
    kind: 'project',
    title: 'news automation',
    description: 'news monitor that catches new philstar articles, summarizes them and sends desktop notifications',
    tags: ['python', 'sqlite', 'rss', 'nlp'],
    thumbnail: '/img/projects/news-automation/cover.webp',
    images: [
      '/img/projects/news-automation/01-reader.webp',
    ],
    live_url: null,
    repo_url: 'https://github.com/jofwee/News-Python-Automation',
    body: `
A Python news monitor for PhilStar, with a small desktop reader.

- **watches the feeds:** detects newly published articles from PhilStar's RSS feeds and sends a Windows notification
- **no repeats:** keeps track of every story it has processed in SQLite, so nothing is announced twice
- **AI summary:** each article summarized by a local model, with the full text one click away
- **reader:** every new article, filterable by section, with the time it was posted
`,
  },
  {
    slug: 'bn-open-viewer',
    kind: 'project',
    title: 'bn open viewer',
    description: 'dashboard for recently opened and closed osu! nominators',
    tags: ['html', 'automation'],
    thumbnail: '/img/projects/bn-open-viewer/cover.webp',
    images: [
      '/img/projects/bn-open-viewer/01-beatmaps.webp',
      '/img/projects/bn-open-viewer/02-nominators.webp',
    ],
    live_url: null,
    repo_url: 'https://github.com/jofwee/BN-Open-Viewer',
    body: `
A desktop tool for osu! mappers to track which Beatmap Nominators (BNs) are open for requests.

- **beatmaps:** your maps with their artist, song, link and ranked status
- **BNs:** every nominator's request status and method, split into open, closed, requested, rejected and accepted
- mark a BN as requested, rejected or accepted, and keep a note for each
- caches the last snapshot so it opens instantly
`,
  },
  {
    slug: '86ers',
    kind: 'project',
    title: '86ers',
    description: 'health and demographic records system for barangay 86, tondo',
    tags: ['html', 'css', 'javascript', 'firebase'],
    thumbnail: '/img/projects/86ers/cover.webp',
    images: [
      '/img/projects/86ers/01-landing.webp',
      '/img/projects/86ers/02-staff-sign-in.webp',
      '/img/projects/86ers/03-dashboard.webp',
      '/img/projects/86ers/04-health-trend.webp',
      '/img/projects/86ers/05-residents.webp',
      '/img/projects/86ers/06-rbi-form.webp',
      '/img/projects/86ers/07-reports.webp',
    ],
    live_url: 'https://86ers.vercel.app/',
    repo_url: 'https://github.com/jofwee/Barangay-Health-and-Demographic-Record-Management-System',
    body: `
A health and demographic record management system for Barangay 86, Zone 7, District 1, Tondo, Manila. Staff and barangay health workers (BHW) sign in to their own dashboards.

- **dashboard:** residents by classification (infants to senior citizens and PWDs) and the month's health trend
- **residents' management:** search by name or health ID, filter by group, and export as PDF
- **RBI form:** the record of barangay inhabitants, for adding residents
- **reports:** age distribution, population and classification statistics, exportable as PDF
- **accounts:** registration, account requests, admin approval, and an activity log per user

Built with plain HTML, CSS and JavaScript on Firebase.
`,
  },
  {
    slug: 'egress',
    kind: 'commission',
    title: 'egress',
    description: 'crowd evacuation simulator of ust’s ruaño building, comparing fire-aware exit guidance',
    tags: ['python', 'jupedsim', 'pytorch', 'javascript'],
    thumbnail: '/img/projects/egress/cover.webp',
    images: [
      '/img/projects/egress/01-3d-all-floors.webp',
      '/img/projects/egress/02-2d-floor-2.webp',
      '/img/projects/egress/03-3d-floor-2.webp',
    ],
    live_url: null,
    repo_url: null,
    body: `
A crowd evacuation simulator of the Ruaño Building at the University of Santo Tomas, built for a UST thesis. It asks whether exit signs that react to a fire (shortest-path and reinforcement-learning guidance) get everyone out faster than the official routes. **Egress** is its viewer, for replaying and checking every run.

- **the movement:** built on JuPedSim. Each floor, and each whole stair (both flights and the landing), is its own simulation, joined only at the stair entrances, so nobody is ever moved mid-flight. People slow down in crowds, and jams are broken by tested rules: stand-offs, sidestepping at a crowded stair entrance, keeping floor and stair bodies apart
- **the full building:** all 2,919 occupants evacuate on every test seed, in about 10.5 minutes, with every second anyone stands still given a cause (stair queue, blocked by people ahead, doorway or stair entrance)
- **the alarm:** 21% start moving at once; the rest are woken by people already moving in their room or within 10 m
- **fire:** reads Fire Dynamics Simulator (FDS) output and closes ground, stairs and exits as conditions pass their limits; people reroute around them or take another stair
- **guidance:** shortest-path signs (Dijkstra, recomputed every 5 s) and a deep Q-network trained on practice fires, kept steady so signs don't flip back and forth
- **the study:** 5 fire scenarios × 4 guidance groups × 3 trials, with group tables and a two-way ANOVA, and over 100 automated tests
- **Egress:** replay any run in 2D or 3D, floor by floor or the whole building at once, with closures, sign arrows, live counts of who's moving, waiting and out, the longest wait, and video recording
`,
  },
  {
    slug: 'babyface-studios',
    kind: 'commission',
    title: 'babyface studios',
    description: 'website for a student animation studio and their 2D short film, tinangay ng hangin',
    tags: ['react', 'vite', 'tailwind', 'supabase'],
    thumbnail: '/img/projects/babyface-studios/cover.webp',
    images: [
      '/img/projects/babyface-studios/01-home.webp',
      '/img/projects/babyface-studios/02-home-film.webp',
      '/img/projects/babyface-studios/03-home-about.webp',
      '/img/projects/babyface-studios/04-film.webp',
      '/img/projects/babyface-studios/05-film-evaluation.webp',
      '/img/projects/babyface-studios/06-about.webp',
      '/img/projects/babyface-studios/07-about-team.webp',
      '/img/projects/babyface-studios/08-about-team.webp',
      '/img/projects/babyface-studios/09-about-team.webp',
      '/img/projects/babyface-studios/10-about-memory.webp',
      '/img/projects/babyface-studios/11-contact.webp',
    ],
    live_url: 'https://www.babyfacestudios.net/',
    repo_url: null,
    body: `
A commissioned website for **BabyFace Studios**, a team of four multimedia students from the Lyceum of the Philippines University – Cavite, College of Fine Arts and Design. It's the home of their thesis film, the 2D animated short *Tinangay ng Hangin*. I built it from their Figma design.

- **home:** the studio's logo and the film's logline, a banner for the film, and short about and contact sections
- **film:** the trailer, an evaluation form for viewers (QR code or button), and a comment section
- **about:** the studio's story, the team, and a section dedicated to the people the film remembers
- **contact:** email and social links
`,
  },
  {
    slug: 'asterisk-design-studio',
    kind: 'commission',
    title: 'asterisk design studio',
    description: 'website for an architecture and visualization studio',
    tags: ['typescript', 'react', 'vite', 'motion'],
    thumbnail: '/img/projects/asterisk-design-studio/cover.webp',
    images: [
      '/img/projects/asterisk-design-studio/01-home.webp',
      '/img/projects/asterisk-design-studio/02-home-studio.webp',
      '/img/projects/asterisk-design-studio/03-home-interiors.webp',
      '/img/projects/asterisk-design-studio/04-home-selected-works.webp',
      '/img/projects/asterisk-design-studio/05-home-story.webp',
      '/img/projects/asterisk-design-studio/06-home-services.webp',
      '/img/projects/asterisk-design-studio/07-home-team.webp',
      '/img/projects/asterisk-design-studio/08-projects.webp',
      '/img/projects/asterisk-design-studio/09-project-headquarters.webp',
      '/img/projects/asterisk-design-studio/10-project-headquarters-interior.webp',
      '/img/projects/asterisk-design-studio/11-magazine.webp',
      '/img/projects/asterisk-design-studio/12-contact.webp',
    ],
    live_url: 'https://asteriskstudio.vercel.app/',
    repo_url: 'https://github.com/jofwee/asterisk-design-studio',
    body: `
A website for **Asterisk Design Studio**, an architecture and architectural visualization firm.

- **home:** the headquarters, interior perspectives, a firm walkthrough, selected works, the studio's story, services and the team
- **projects:** every project, each with its own page of renders and plans
- **magazine** and **contact** pages
- light and dark themes
`,
  },
  {
    slug: 'courtside',
    kind: 'commission',
    title: 'courtside',
    description: 'fantasy basketball trade and roster analyzer',
    tags: ['typescript', 'next.js', 'python', 'supabase'],
    thumbnail: '/img/projects/courtside/cover.webp',
    images: [
      '/img/projects/courtside/01-light-top.webp',
      '/img/projects/courtside/02-light-middle.webp',
      '/img/projects/courtside/03-light-bottom.webp',
      '/img/projects/courtside/04-dark-top.webp',
      '/img/projects/courtside/05-dark-middle.webp',
      '/img/projects/courtside/06-mobile.webp',
    ],
    live_url: null,
    repo_url: 'https://github.com/jofwee/courtside-fantasy-basketball',
    body: `
An 8-category fantasy basketball trade and roster analyzer. Build a trade, then see how it changes your whole roster across every category, your schedule, and player availability, with alternative trade ideas.

- per-game and schedule-window views, with before/after for each category
- saved trades and player comparison
- light and dark themes, on desktop and mobile

The backend has since been taken down, so the live site no longer loads data; these screenshots are from the repo.
`,
  },
  {
    slug: 'fixtrack',
    kind: 'commission',
    title: 'fixtrack',
    description: 'repair-shop workspace with private customer tracking',
    tags: ['typescript', 'react', 'vite', 'supabase'],
    thumbnail: '/img/projects/fixtrack/cover.webp',
    images: [
      '/img/projects/fixtrack/01-sign-in.webp',
      '/img/projects/fixtrack/02-overview.webp',
      '/img/projects/fixtrack/03-repair-queue.webp',
      '/img/projects/fixtrack/04-repair-history.webp',
      '/img/projects/fixtrack/05-settings.webp',
      '/img/projects/fixtrack/06-new-repair.webp',
      '/img/projects/fixtrack/07-customer-tracking.webp',
    ],
    live_url: 'https://fixtrack-uphsd.vercel.app/',
    repo_url: 'https://github.com/jofwee/fixtrack',
    body: `
A workspace for repair shops: every device checked in, tracked to pickup, with customers kept in the loop.

- **overview:** active, ready, overdue and collected repairs, recent repairs and upcoming promise dates
- **repair queue:** every job by stage (received, diagnosing, repairing, ready for pickup, overdue), searchable by reference, customer or device
- **check-in:** a new repair with the customer's details, the device, the reported issue and a customer-visible summary
- **repair history** and **customers**
- **settings & team:** the shop's profile and its team
- **customer tracking:** a public page where customers look up their own repair's status, without an account
`,
  },
]
