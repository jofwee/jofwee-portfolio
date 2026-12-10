// Site-wide content you'll edit most often.
// Lines marked TODO are placeholders: replace them with your own words.

export type TimelineEntry = {
  dates: string
  title: string
  org: string
  note?: string
  href?: string
}

export type ContactLink = {
  label: string
  /** What's shown, e.g. a handle. */
  value: string
  /** URL to open. Leave out for things that are copied instead (e.g. a Discord username). */
  href?: string
}

export const site = {
  name: 'jofwee',
  fullName: 'Jeoffrey Delos Reyes',
  location: 'philippines',
  /** IANA time zone for the footer clock. */
  timeZone: 'Asia/Manila',
  /** Short line shown in the footer after "currently:". Set to '' to hide. */
  status: 'open for commissions',
  /** GitHub username for the contributions graph on /about. Set to '' to hide it. */
  github: 'jofwee',
  // TODO: replace the intro
  intro: "hey there! i'm jofwee. i like building things that are both functional and beautiful.",

  nav: [
    { to: '/about', label: 'about' },
    { to: '/projects', label: 'projects' },
    { to: '/blog', label: 'blog' },
    { to: '/contact', label: 'contact' },
    { to: '/guestbook', label: 'guestbook' },
  ],

  about: {
    // TODO: replace the bio paragraphs
    bio: [
      "i'm jeoffrey, a computer science student from the philippines who builds web apps, desktop tools and the occasional machine learning experiment.",
      'i care about the small details: interfaces that feel quick, code that stays readable, and tools people actually want to use.',
      "outside of code you'll find me [hobby], [hobby] and [hobby].",
    ],
    // TODO: optional "currently" line; set to '' to hide
    currently: 'building things for my internship and taking commissions on the side.',

    skills: [
      { group: 'web', items: ['typescript', 'react', 'next.js', 'html/css', 'responsive ui', 'accessibility'] },
      { group: 'data', items: ['sql', 'postgresql', 'supabase', 'sqlite', 'rest apis', 'data pipelines'] },
      { group: 'python', items: ['pyside6/qt', 'tkinter', 'pywebview', 'requests', 'beautiful soup', 'pyinstaller'] },
      { group: 'ml & viz', items: ['pytorch', 'numpy', 'deep q-learning', 'pygame', 'matplotlib', 'nlp'] },
      { group: 'workflow', items: ['git', 'github actions', 'playwright', 'automated testing', 'web scraping'] },
    ],

    // Newest first. TODO: fill in the real details
    timeline: [
      {
        dates: '20XX – present',
        title: '[role] intern',
        org: '[company]',
        note: '[one line about what you work on]',
      },
      {
        dates: '20XX – present',
        title: 'bs [degree]',
        org: 'technological university of the philippines',
        note: '[focus, org, honors, or thesis]',
      },
      {
        dates: '20XX – 20XX',
        title: 'senior high school, [strand]',
        org: '[school]',
      },
    ] as TimelineEntry[],

    /** Path to your résumé in /public, e.g. '/resume.pdf'. Leave '' to hide the link. */
    resume: '',
  },

  contact: {
    blurb: 'mostly open for commissions. reach out about a project, or just to say hi.',
    links: [
      { label: 'email', value: 'jofetrinidad@gmail.com', href: 'mailto:jofetrinidad@gmail.com' },
      { label: 'github', value: 'jofwee', href: 'https://github.com/jofwee' },
      {
        label: 'linkedin',
        value: 'jeoffrey delos reyes',
        href: 'https://www.linkedin.com/in/jeoffrey-delos-reyes-666744270/',
      },
      { label: 'discord', value: 'jofwee' },
      { label: 'facebook', value: 'jofwee1', href: 'https://www.facebook.com/jofwee1/' },
      { label: 'instagram', value: 'jofwee1', href: 'https://www.instagram.com/jofwee1/' },
    ] as ContactLink[],
  },
}
