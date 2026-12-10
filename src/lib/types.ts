// Mirrors supabase/schema.sql

export type ProjectSummary = {
  id: string
  slug: string
  title: string
  description: string
  thumbnail: string | null
  tags: string[]
}

export type Project = ProjectSummary & {
  body: string | null
  live_url: string | null
  repo_url: string | null
  created_at: string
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
