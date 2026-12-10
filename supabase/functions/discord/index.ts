/**
 * Discord notifications for the guestbook and the contact form, with Approve / Decline buttons.
 *
 * Two kinds of request arrive here:
 *   1. Database webhooks (guestbook or messages INSERT), sent by Supabase with the x-webhook-secret header.
 *      → posts the entry to your Discord channel through the bot.
 *   2. Button clicks from Discord (the app's Interactions Endpoint URL), signed by Discord.
 *      → approves the guestbook entry, or deletes it on decline, then updates the Discord message.
 *
 * Secrets (Supabase → Edge Functions → Secrets). They never go in the site or in Vercel:
 *   DISCORD_BOT_TOKEN    Developer Portal → Bot → Reset Token
 *   DISCORD_PUBLIC_KEY   Developer Portal → General Information → Public Key
 *   DISCORD_CHANNEL_ID   right-click the channel → Copy Channel ID (needs Developer Mode)
 *   DISCORD_OWNER_ID     right-click your name → Copy User ID; only this account can approve
 *   WEBHOOK_SECRET       any long random string; the same value goes in the database webhooks' header
 * SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
 *
 * Deploy with JWT verification turned off: Discord can't send a Supabase token.
 * Both kinds of request are checked here instead (the shared secret, or Discord's signature).
 */

export type Env = {
  DISCORD_BOT_TOKEN: string
  DISCORD_PUBLIC_KEY: string
  DISCORD_CHANNEL_ID: string
  DISCORD_OWNER_ID: string
  WEBHOOK_SECRET: string
  SUPABASE_URL: string
  SUPABASE_SERVICE_ROLE_KEY: string
}

const DISCORD_API = 'https://discord.com/api/v10'
const SITE = 'jofwee.vercel.app'

// Discord interaction and response types
const PING = 1
const COMPONENT = 3
const PONG = 1
const REPLY = 4
const UPDATE_MESSAGE = 7
const EPHEMERAL = 64

const COLOURS = { pending: 0x7aa2f7, approved: 0x9ece6a, declined: 0xf7768e, message: 0xe0af68 }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const clip = (text: unknown, max: number) => {
  const s = String(text ?? '').trim()
  return s.length > max ? s.slice(0, max - 1) + '…' : s || '(empty)'
}

// ─── Discord signatures (Ed25519 over timestamp + raw body) ──────────────────

const hexToBytes = (hex: string) => {
  if (!/^[0-9a-f]*$/i.test(hex) || hex.length % 2) return null
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

export async function verifyDiscord(publicKey: string, signature: string, timestamp: string, body: string) {
  const key = hexToBytes(publicKey)
  const sig = hexToBytes(signature)
  if (!key || !sig || sig.length !== 64 || !timestamp) return false
  try {
    const k = await crypto.subtle.importKey('raw', key, { name: 'Ed25519' }, false, ['verify'])
    return await crypto.subtle.verify('Ed25519', k, sig, new TextEncoder().encode(timestamp + body))
  } catch {
    return false
  }
}

// Constant-time comparison, so the secret can't be guessed character by character
function sameSecret(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// ─── Messages posted to the channel ──────────────────────────────────────────

type Row = Record<string, unknown>

export function guestbookMessage(row: Row) {
  return {
    allowed_mentions: { parse: [] }, // visitors' text can't ping anyone
    embeds: [
      {
        title: 'new guestbook entry',
        color: COLOURS.pending,
        fields: [
          { name: 'name', value: clip(row.name, 256) },
          { name: 'message', value: clip(row.message, 1024) },
        ],
        footer: { text: `waiting for approval · ${SITE}/guestbook` },
        timestamp: row.created_at ?? new Date().toISOString(),
      },
    ],
    components: [
      {
        type: 1,
        components: [
          { type: 2, style: 3, label: 'approve', custom_id: `gb:approve:${row.id}` },
          { type: 2, style: 4, label: 'decline', custom_id: `gb:decline:${row.id}` },
        ],
      },
    ],
  }
}

export function contactMessage(row: Row) {
  return {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: 'new message from the contact form',
        color: COLOURS.message,
        fields: [
          { name: 'name', value: clip(row.name, 256), inline: true },
          { name: 'email', value: clip(row.email, 256), inline: true },
          { name: 'message', value: clip(row.body, 1024) },
        ],
        footer: { text: 'reply by email to the address above' },
        timestamp: row.created_at ?? new Date().toISOString(),
      },
    ],
  }
}

async function postToChannel(env: Env, message: unknown) {
  const res = await fetch(`${DISCORD_API}/channels/${env.DISCORD_CHANNEL_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(message),
  })
  if (!res.ok) throw new Error(`discord ${res.status}: ${await res.text()}`)
}

// ─── Guestbook changes (service role, server side only) ─────────────────────

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function changeEntry(env: Env, id: string, action: 'approve' | 'decline') {
  const url = `${env.SUPABASE_URL}/rest/v1/guestbook?id=eq.${id}`
  const res = await fetch(url, {
    method: action === 'approve' ? 'PATCH' : 'DELETE',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
    },
    body: action === 'approve' ? JSON.stringify({ approved: true }) : undefined,
  })
  if (!res.ok) throw new Error(`database ${res.status}: ${await res.text()}`)
  const rows = (await res.json()) as Row[]
  return rows.length > 0
}

// ─── Handlers ───────────────────────────────────────────────────────────────

type Interaction = {
  type: number
  data?: { custom_id?: string }
  member?: { user?: { id?: string } }
  user?: { id?: string }
  message?: { embeds?: Row[] }
}

async function handleInteraction(env: Env, i: Interaction) {
  if (i.type === PING) return json({ type: PONG })
  if (i.type !== COMPONENT) return json({ type: REPLY, data: { content: 'unsupported', flags: EPHEMERAL } })

  const clicker = i.member?.user?.id ?? i.user?.id
  if (clicker !== env.DISCORD_OWNER_ID) {
    return json({ type: REPLY, data: { content: 'only the site owner can do that.', flags: EPHEMERAL } })
  }

  const [scope, action, id] = (i.data?.custom_id ?? '').split(':')
  if (scope !== 'gb' || (action !== 'approve' && action !== 'decline') || !UUID.test(id ?? '')) {
    return json({ type: REPLY, data: { content: 'unknown button.', flags: EPHEMERAL } })
  }

  let found: boolean
  try {
    found = await changeEntry(env, id, action)
  } catch (e) {
    console.error(e)
    return json({ type: REPLY, data: { content: 'couldn’t update the guestbook, try again.', flags: EPHEMERAL } })
  }

  const embed = { ...(i.message?.embeds?.[0] ?? { title: 'guestbook entry' }) }
  if (!found) {
    embed.color = COLOURS.declined
    embed.footer = { text: 'already removed' }
  } else if (action === 'approve') {
    embed.color = COLOURS.approved
    embed.footer = { text: `approved · now on ${SITE}/guestbook` }
  } else {
    embed.color = COLOURS.declined
    embed.footer = { text: 'declined and deleted' }
  }
  return json({ type: UPDATE_MESSAGE, data: { embeds: [embed], components: [] } })
}

async function handleDatabaseWebhook(env: Env, payload: { type?: string; table?: string; record?: Row }) {
  if (payload.type !== 'INSERT' || !payload.record) return json({ ok: true, skipped: true })
  if (payload.table === 'guestbook') await postToChannel(env, guestbookMessage(payload.record))
  else if (payload.table === 'messages') await postToChannel(env, contactMessage(payload.record))
  else return json({ ok: true, skipped: true })
  return json({ ok: true })
}

export async function handle(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 })
  const body = await req.text()

  const signature = req.headers.get('x-signature-ed25519')
  if (signature !== null) {
    const timestamp = req.headers.get('x-signature-timestamp') ?? ''
    if (!(await verifyDiscord(env.DISCORD_PUBLIC_KEY, signature, timestamp, body))) {
      return new Response('invalid request signature', { status: 401 })
    }
    return handleInteraction(env, JSON.parse(body))
  }

  if (sameSecret(req.headers.get('x-webhook-secret') ?? '', env.WEBHOOK_SECRET)) {
    try {
      return await handleDatabaseWebhook(env, JSON.parse(body))
    } catch (e) {
      console.error(e)
      return json({ ok: false }, 500)
    }
  }

  return new Response('unauthorized', { status: 401 })
}

// On Supabase (Deno), serve with the function's secrets
declare const Deno: { serve: (h: (r: Request) => Promise<Response>) => void; env: { get(k: string): string | undefined } } | undefined
if (typeof Deno !== 'undefined') {
  const env = Object.fromEntries(
    [
      'DISCORD_BOT_TOKEN',
      'DISCORD_PUBLIC_KEY',
      'DISCORD_CHANNEL_ID',
      'DISCORD_OWNER_ID',
      'WEBHOOK_SECRET',
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
    ].map((k) => [k, Deno!.env.get(k) ?? '']),
  ) as Env
  Deno.serve((req) => handle(req, env))
}
