import { PostgrestClient } from '@supabase/postgrest-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Only Supabase's database API (PostgREST): the site reads tables, inserts guestbook and contact
 * rows, and calls two RPCs. The full supabase-js client also bundles login, file storage and
 * realtime, which roughly doubled the size of the site's main script.
 *
 * Null when the env vars are missing (e.g. forgotten on Vercel), so the static
 * pages still work and data pages show an error instead of the whole app crashing.
 */
export const supabase: PostgrestClient | null =
  url && key
    ? new PostgrestClient(`${url.replace(/\/$/, '')}/rest/v1`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      })
    : null

export function db(): PostgrestClient {
  if (!supabase) {
    throw new Error('supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
  }
  return supabase
}
