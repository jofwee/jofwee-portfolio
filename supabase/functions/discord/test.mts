// Run: node supabase/functions/discord/test.mts supabase/functions/discord/index.ts (Node 24+, no installs)
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const mod = await import(pathToFileURL(process.argv[2]).href)
const { handle } = mod

// Throwaway key pair standing in for the Discord app
const kp = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
const pub = Buffer.from(await crypto.subtle.exportKey('raw', kp.publicKey)).toString('hex')
const sign = async (ts: string, body: string) =>
  Buffer.from(await crypto.subtle.sign('Ed25519', kp.privateKey, new TextEncoder().encode(ts + body))).toString('hex')

const OWNER = '111111111111111111'
const ID = '3f1c2a4e-1b2c-4d5e-8f90-0123456789ab'
const env = {
  DISCORD_BOT_TOKEN: 'bot-token',
  DISCORD_PUBLIC_KEY: pub,
  DISCORD_CHANNEL_ID: '222',
  DISCORD_OWNER_ID: OWNER,
  WEBHOOK_SECRET: 's3cret-value-for-tests',
  SUPABASE_URL: 'https://db.example',
  SUPABASE_SERVICE_ROLE_KEY: 'service-key',
}

// Fake Discord and database
const calls: { url: string; method: string; headers: Record<string, string>; body?: string }[] = []
let dbRows: unknown[] = [{ id: ID }]
globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
  calls.push({ url: String(url), method: init.method ?? 'GET', headers: init.headers as Record<string, string>, body: init.body as string })
  if (String(url).startsWith('https://discord.com')) return new Response('{}', { status: 200 })
  return new Response(JSON.stringify(dbRows), { status: 200 })
}) as typeof fetch

const discordReq = async (obj: unknown, opts: { badSig?: boolean } = {}) => {
  const body = JSON.stringify(obj)
  const ts = String(Math.floor(Date.now() / 1000))
  let sig = await sign(ts, body)
  if (opts.badSig) sig = sig.replace(/^./, (c) => (c === 'a' ? 'b' : 'a'))
  return handle(new Request('https://f/discord', { method: 'POST', body, headers: { 'x-signature-ed25519': sig, 'x-signature-timestamp': ts } }), env)
}
const hookReq = (obj: unknown, secret = env.WEBHOOK_SECRET) =>
  handle(new Request('https://f/discord', { method: 'POST', body: JSON.stringify(obj), headers: { 'x-webhook-secret': secret } }), env)

let n = 0
const ok = (name: string) => console.log(`ok ${++n} - ${name}`)

// 1. Discord's endpoint check: PING answered, bad signature refused
let r = await discordReq({ type: 1 })
assert.equal(r.status, 200); assert.deepEqual(await r.json(), { type: 1 }); ok('ping answered with pong')
r = await discordReq({ type: 1 }, { badSig: true })
assert.equal(r.status, 401); ok('bad signature refused (401)')
r = await handle(new Request('https://f/discord', { method: 'POST', body: '{}' }), env)
assert.equal(r.status, 401); ok('no signature and no secret refused')
r = await hookReq({ type: 'INSERT', table: 'guestbook', record: { id: ID } }, 'wrong-secret-value-xxxxx')
assert.equal(r.status, 401); ok('wrong webhook secret refused')
assert.equal(calls.length, 0); ok('nothing sent for refused requests')

// 2. New guestbook entry → channel message with buttons, mentions disabled
r = await hookReq({ type: 'INSERT', table: 'guestbook', record: { id: ID, name: '@everyone', message: 'hi there', created_at: '2026-12-10T00:00:00Z' } })
assert.equal(r.status, 200)
let c = calls.pop()!
assert.equal(c.url, 'https://discord.com/api/v10/channels/222/messages'); assert.equal(c.headers.authorization, 'Bot bot-token')
let msg = JSON.parse(c.body!)
assert.deepEqual(msg.allowed_mentions, { parse: [] })
assert.deepEqual(msg.components[0].components.map((b: { custom_id: string }) => b.custom_id), [`gb:approve:${ID}`, `gb:decline:${ID}`])
ok('guestbook entry posted with approve/decline, no pings')

// 3. Contact message → channel message, no buttons
r = await hookReq({ type: 'INSERT', table: 'messages', record: { name: 'pat', email: 'pat@example.com', body: 'x'.repeat(3000) } })
c = calls.pop()!; msg = JSON.parse(c.body!)
assert.equal(msg.components, undefined); assert.ok(msg.embeds[0].fields[2].value.length <= 1024)
ok('contact message posted, long text clipped to Discord limits')

// 4. Updates/other tables ignored
r = await hookReq({ type: 'UPDATE', table: 'guestbook', record: { id: ID } })
assert.equal(calls.length, 0); ok('updates are ignored')

// 5. Someone else clicks → refused, database untouched
const click = (user: string, cid: string) => discordReq({ type: 3, member: { user: { id: user } }, data: { custom_id: cid }, message: { embeds: [{ title: 'new guestbook entry' }] } })
r = await click('999', `gb:approve:${ID}`)
let body = await r.json()
assert.equal(body.type, 4); assert.equal(body.data.flags, 64); assert.equal(calls.length, 0)
ok('non-owner click refused privately, nothing changed')

// 6. Owner approves → PATCH approved=true with service role, message updated, buttons removed
r = await click(OWNER, `gb:approve:${ID}`)
body = await r.json(); c = calls.pop()!
assert.equal(c.method, 'PATCH'); assert.equal(c.url, `https://db.example/rest/v1/guestbook?id=eq.${ID}`)
assert.deepEqual(JSON.parse(c.body!), { approved: true }); assert.equal(c.headers.authorization, 'Bearer service-key')
assert.equal(body.type, 7); assert.deepEqual(body.data.components, []); assert.match(body.data.embeds[0].footer.text, /approved/)
ok('owner approve sets approved=true and updates the message')

// 7. Owner declines → DELETE
r = await click(OWNER, `gb:decline:${ID}`)
body = await r.json(); c = calls.pop()!
assert.equal(c.method, 'DELETE'); assert.match(body.data.embeds[0].footer.text, /declined/)
ok('owner decline deletes the entry')

// 8. Entry already gone
dbRows = []
r = await click(OWNER, `gb:approve:${ID}`); body = await r.json(); calls.pop()
assert.match(body.data.embeds[0].footer.text, /already removed/); ok('missing entry reported, no crash')

// 9. Tampered button id can't reach the database
r = await click(OWNER, 'gb:approve:1 or 1=1'); body = await r.json()
assert.equal(body.type, 4); assert.equal(calls.length, 0); ok('malformed id rejected before the database')

console.log(`\nall ${n} passed`)
