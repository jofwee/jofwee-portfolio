// Projects live in content/projects.ts; the rest mirrors supabase/schema.sql

/** Which section of /projects it's listed under */
export type ProjectKind = 'project' | 'commission'

export type ProjectSummary = {
  slug: string
  title: string
  description: string
  thumbnail: string | null
  tags: string[]
  kind: ProjectKind
}

export type Project = ProjectSummary & {
  /** Screenshots for the scrolling strip at the top of the project page, in order */
  images: string[]
  body: string | null
  live_url: string | null
  repo_url: string | null
}

export type PostSummary = {
  id: string
  slug: string
  title: string
  summary: string | null
  published_at: string | null
  created_at: string
  reading_minutes: number
}

export type Post = PostSummary & {
  body: string
}

export type GuestbookEntry = {
  id: string
  name: string
  message: string
  created_at: string
}

export type NewGuestbookEntry = {
  name: string
  message: string
}

export type NewMessage = {
  name: string
  email: string
  body: string
}
