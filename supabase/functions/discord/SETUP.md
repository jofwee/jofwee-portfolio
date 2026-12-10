# Discord notifications for the guestbook and contact form

New guestbook entries arrive in your Discord channel with **approve** and **decline** buttons. New contact messages arrive with the sender's name, email and message. Only your Discord account can use the buttons.

Function address: `https://isqvxmkunkszrcuwzpmq.supabase.co/functions/v1/discord`

Never paste the bot token or the webhook secret into chat, the site's code or Vercel. They only go into Supabase's secrets.

## 1. Discord Developer Portal (your "guestbook notifier" app)

1. **General Information:** save the name.
2. **Bot:** click **Reset Token** and copy it. You'll paste it in step 3. Turn **Public Bot** off, so only you can add it to servers.
3. **Installation:**
   - Untick **User Install**.
   - Under **Guild Install**, add the scope `bot` and the permissions **View Channels**, **Send Messages** and **Embed Links**. Save.
   - Open the **Install Link** and add the bot to your server.
4. In the Discord app, turn on **Settings → Advanced → Developer Mode**. Then:
   - Right-click the channel for the notifications → **Copy Channel ID**.
   - Right-click your own name → **Copy User ID**.
   - If the channel is private, give the bot access to it (channel settings → Permissions → add the bot).

## 2. A webhook secret

Make one long random value. In PowerShell:

```powershell
-join ((48..57)+(97..122) | Get-Random -Count 40 | ForEach-Object {[char]$_})
```

## 3. Supabase: secrets and the function

1. **Edge Functions → Secrets**, then add:
   - `DISCORD_BOT_TOKEN`: the token from step 1.2
   - `DISCORD_PUBLIC_KEY`: **General Information → Public Key**
   - `DISCORD_CHANNEL_ID`: the channel ID
   - `DISCORD_OWNER_ID`: your user ID
   - `WEBHOOK_SECRET`: the value from step 2
2. **Edge Functions → Deploy a new function → Via Editor**:
   - Name it `discord`.
   - Replace the sample code with all of `supabase/functions/discord/index.ts`.
   - Click **Deploy**.
3. Open the function's **Details**. Turn **off** "Verify JWT" (Discord can't send a Supabase token; the function checks Discord's signature and the webhook secret instead). Save.

## 4. Supabase: database webhooks

Go to **Database → Webhooks → Create a new hook**. Make two hooks:

| Setting | Hook 1 | Hook 2 |
| --- | --- | --- |
| Name | `guestbook-to-discord` | `messages-to-discord` |
| Table | `guestbook` | `messages` |
| Events | Insert | Insert |
| Type | HTTP Request | HTTP Request |
| Method | POST | POST |
| URL | the function address above | the function address above |
| HTTP Headers | `x-webhook-secret` = your secret from step 2 | same |

## 5. Discord: connect the buttons

Back in the Developer Portal, go to **General Information → Interactions Endpoint URL**. Paste the function address and save.

Discord checks the address straight away. If it refuses, the function isn't deployed yet, "Verify JWT" is still on, or `DISCORD_PUBLIC_KEY` is wrong.

## 6. Try it

Sign the guestbook on the site. A message should appear in your channel within a few seconds. Click **approve**: the entry shows on `/guestbook` and the Discord message turns green. Send a contact message too.

If nothing arrives, check **Edge Functions → discord → Logs**. Entries are always saved either way, and you can still approve them in **Table Editor → guestbook**.

## Testing changes to the function

```powershell
node supabase/functions/discord/test.mts supabase/functions/discord/index.ts
```

This needs Node 24 or newer and nothing else installed. It checks signatures, the owner-only buttons, and both kinds of notification.
