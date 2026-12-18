# Telegram Mini App setup

The dashboard (`/`) and every player API are for signed-in Telegram users only. There are two ways in:

- **Mini App**: players open the bot; the app sends Telegram's signed `initData` with every request.
- **Browser** (desktop, the big-screen board): the "Увійти через Telegram" button. It sends the browser to Telegram's login page (`oauth.telegram.org`, the same flow as the Login Widget, without its unstyled iframe), which returns to `/` with the signed user in `#tgAuthResult`. After Telegram confirms, the server sets a signed, httpOnly session cookie (30 days).

The old secret `/p/<token>` links are gone. The tables are not readable with the public Supabase key: the board comes from `/api/board`, which checks the Telegram identity first.

In mock mode (`NEXT_PUBLIC_USE_MOCKS=1` or no Supabase env) none of this is needed: `/me` runs with a fake user and makes no API calls.

## 1. Create the bot

1. In Telegram open [@BotFather](https://t.me/BotFather) and send `/newbot`. Pick a name and a username ending in `bot`.
2. Copy the token BotFather gives you. Treat it like a password.

## 2. Point the bot at the app

For the browser login button, link the bot to the site's domain: send `/setdomain` to BotFather, choose the bot, send `sb-drink.vercel.app`. Without it the button shows "Bot domain invalid".

The Mini App URL must be HTTPS, because Telegram refuses to open plain HTTP.

- Menu button: `/setmenubutton`, choose the bot, send the URL `https://<your-host>/me`, set a title.
- Or a Mini App link: `/newapp`, follow the prompts, use the same URL.

Images for BotFather live in `public/`:

- `telegram-webapp-640x360.png`: the Mini App photo `/newapp` asks for (640×360).
- `telegram-icon-512.png`: square icon for the bot's profile picture (`/setuserpic`).

### Local development over a tunnel

Telegram cannot reach `localhost`. Expose the dev server over HTTPS:

```
npx next dev -p 3000
cloudflared tunnel --url http://localhost:3000     # or: ngrok http 3000
```

Use the printed `https://...` URL in BotFather. Quick tunnel URLs change on restart, so update the menu button each time. Next.js may need the tunnel host in `allowedDevOrigins` in `next.config.ts` for dev assets.

### Bot replies to /start, menu button

1. Pick a random secret (letters, digits, `_` and `-`, at least 16 characters) and set it in Vercel as `TELEGRAM_WEBHOOK_SECRET`, then redeploy.
2. Open `https://sb-drink.vercel.app/api/telegram/setup?secret=<that secret>` once. It points the bot's webhook at `/api/telegram/webhook`, registers the `/start` command and sets the chat menu button to the Mini App. Each step reports `ok`. Run it again after a domain change.

After that, `/start` gets a greeting with an "open" button. Requests without the secret are refused.

## 3. Environment variables

Real mode needs the Supabase variables plus:

| Variable | Purpose |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Server only. Used to verify `initData`. |
| `TELEGRAM_ADMIN_IDS` | Comma-separated Telegram user ids treated as admins, e.g. `12345,67890`. |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | Bot username without `@`. Needed for the browser login button and the "open in Telegram" link. |
| `TELEGRAM_WEBHOOK_SECRET` | Random string. Telegram sends it with every webhook call; also unlocks `/api/telegram/setup`. |
| `SESSION_SECRET` | Optional. Signs the browser session cookie. Without it a key is derived from `TELEGRAM_BOT_TOKEN`; rotating either signs everyone out. |

To find your numeric Telegram id, message a bot such as @userinfobot; it replies with your id.

## 4. Database migration

New database: the Supabase GitHub integration applies `supabase/migrations/` on push to `main` (or run `supabase db push`). Existing database:

```sql
alter table players add column if not exists telegram_id bigint unique;
alter table players add column if not exists username text;
```

`players_public` does not expose `token`, `telegram_id` or `username`.

## Security notes

- Login Widget data is verified the same way, with its own scheme (HMAC-SHA256 keyed with SHA256 of the bot token), and is accepted for 24 hours after Telegram signs it. Only Telegram's own fields are checked; anything else in the URL is ignored.
- The session cookie holds only the Telegram user id, signed with HMAC. The player row must still exist and be active on every request, so deactivating a player in the database locks them out at once.
- Any Telegram user who signs in gets a player row and sees the board. The bot link is the invite.

- `initData` is sent as `Authorization: tma <initData>` and validated server-side (HMAC-SHA256 with a key derived from the bot token) on every request. The client-side Telegram user object is never trusted.
- `auth_date` must be within 24 hours and not far in the future, so a leaked `initData` expires. The Mini App is re-opened to get a fresh one.
- Profile photos come through the bot (`getUserProfilePhotos`), after the response, for players without an avatar; `photo_url` from sign-in is the fallback. A player without a photo is re-checked at most every 6 hours, and someone who removed their photo (`avatar_hidden`) never gets it back automatically. The bot only sees photos the user's Telegram privacy settings allow.
- `photo_url` is optional. When missing, or when download fails, the player simply has no avatar and can upload one.
- The photo is mirrored server-side with an allowlist (`t.me`, `*.telegram.org`, `*.telegram-cdn.org`, `*.telesco.pe`), https only, 5s timeout, 1 MB cap, raster images only (no SVG), and redirects re-checked against the allowlist.
- initData and tokens are never logged.

## Not implemented (next steps)

- Bot posting leaderboards to a group chat.
- Admin: hold the logo ~2 s (admins only), then tap the bookmark. Admins are players with `players.is_admin = true` or ids in `TELEGRAM_ADMIN_IDS`; every admin action goes through `/api/admin` and is re-checked server-side (no Supabase Auth login).
