import { db } from './supabase'
import type {
  GuestbookEntry,
  NewGuestbookEntry,
  NewMessage,
  Post,
  PostSummary,
  Project,
  ProjectSummary,
} from './types'

const minutesToRead = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 200))

export async function getProjects(): Promise<ProjectSummary[]> {
  const { data, error } = await db()
    .from('projects')
    .select('id, slug, title, description, thumbnail, tags')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

/** Null when no published project has this slug. */
export async function getProject(slug: string): Promise<Project | null> {
  const { data, error } = await db()
    .from('projects')
    .select('id, slug, title, description, thumbnail, tags, body, live_url, repo_url, created_at')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getPosts(): Promise<PostSummary[]> {
  const { data, error } = await db()
    .from('posts')
    .select('id, slug, title, summary, body, published_at, created_at')
    .order('published_at', { ascending: false, nullsFirst: false })
  if (error) throw error
  return data.map(({ body, ...p }) => ({ ...p, reading_minutes: minutesToRead(body) }))
}

/** Null when no published post has this slug. */
export async function getPost(slug: string): Promise<Post | null> {
  const { data, error } = await db()
    .from('posts')
    .select('id, slug, title, summary, body, published_at, created_at')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data && { ...data, reading_minutes: minutesToRead(data.body) }
}

export async function sendMessage(msg: NewMessage): Promise<void> {
  // return=minimal: visitors can insert but not read messages back
  const { error } = await db().from('messages').insert(msg)
  if (error) throw error
}

export async function getGuestbook(): Promise<GuestbookEntry[]> {
  const { data, error } = await db()
    .from('guestbook')
    .select('id, name, message, created_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return data
}

/** New entries are saved unapproved; they appear once approved in the dashboard. */
export async function signGuestbook(entry: NewGuestbookEntry): Promise<void> {
  const { error } = await db().from('guestbook').insert(entry)
  if (error) throw error
}

// ── Reactions + visitor counter (supabase/extras.sql) ──────

export async function getReactions(slug: string): Promise<number> {
  const { data, error } = await db().from('post_reactions').select('count').eq('post_slug', slug).maybeSingle()
  if (error) throw error
  return data?.count ?? 0
}

/** Returns the new count. */
export async function react(slug: string): Promise<number> {
  const { data, error } = await db().rpc('react', { slug })
  if (error) throw error
  return data ?? 0
}

/** Counts this visit (once per browser session) and returns the total. */
export async function visitorNumber(): Promise<number> {
  const KEY = 'visitor-number'
  try {
    const cached = sessionStorage.getItem(KEY)
    if (cached) return Number(cached)
  } catch {
    // storage blocked: count again, harmless
  }
  const { data, error } = await db().rpc('bump_visitors')
  if (error) throw error
  try {
    sessionStorage.setItem(KEY, String(data))
  } catch {
    // ignore
  }
  return Number(data)
}

// ── GitHub contributions ───────────────────────────────────

export type Day = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }
export type Contributions = { total: { lastYear: number }; contributions: Day[] }

/**
 * Free public API that reads the contribution graph from your GitHub profile; no token needed.
 * Includes private-repo contributions only if "Include private contributions on my profile"
 * is on in your GitHub settings.
 */
const api = (user: string) => `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user)}?y=last`

export async function getContributions(user: string): Promise<Contributions> {
  const res = await fetch(api(user))
  if (!res.ok) throw new Error(`github contributions: http ${res.status}`)
  return res.json()
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }) // 2026-12-10
