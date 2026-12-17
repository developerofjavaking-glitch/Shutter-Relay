<p align="center">
  <img src="public/assets/logo.svg" alt="ShutterRelay Logo" width="84" />
</p>

<p align="center">
  <img src="public/assets/banner.svg" alt="ShutterRelay — Private Optical Relay to Telegram" width="100%" />
</p>

<h3 align="center">Passcode-Gated Live Camera Studio with Auto Click Mode, Sequential Queue &amp; Admin-Only Telegram Delivery</h3>

<p align="center">
  <img src="public/assets/shutter-aperture.gif" alt="Animated Camera Aperture" width="76" />
  &nbsp;&nbsp;
  <img src="public/assets/telegram-relay.gif" alt="Live Camera to Queue to Telegram Relay" width="420" />
</p>

---

## Key Features & Architecture

<p align="center">
  <img src="public/assets/architecture.svg" alt="ShutterRelay End-to-End Architecture" width="100%" />
</p>

1. **Environment Passcode Gate** — Verifies `ACCESS_PASSWORD` strictly on the server with constant-time comparison and issues an in-memory HMAC-SHA256 `Bearer` session token (or supports one-time first-run passcode claiming when `ACCESS_PASSWORD` is unset).
2. **Instant Optical Viewfinder** — Opens live front/rear camera (`getUserMedia`) immediately on unlock, with rule-of-thirds grid, screen flash, animated AF tap-to-focus reticle, sample-frame fallback, and JPEG compression capped for serverless limits.
3. **Auto Click Mode** — Toggle **Auto Click Mode** to set a delay interval (`1–300s`) and target photo amount (`1–100` pics), with live viewfinder countdown HUD and circular shutter progress ring.
4. **Rapid-Burst FIFO Queue & Immediate Storage Purge** — Snap multiple photos back-to-back; frames stream sequentially (`Waiting → Sending → Delivered`) with Telegram `429 retry_after` backoff. Immediately after Telegram confirms delivery, each photo's image data is scrubbed from memory, `blob:` URLs are revoked, and matching browser storage (`localStorage`, `sessionStorage`, `IndexedDB`, Cache Storage) entries are removed—nothing is stored in a database or on disk.
5. **Admin-Only Bot Routing** — Never broadcasts to other bot users; `/api/send-photo` posts exclusively to `TELEGRAM_ADMIN_ID` using `TELEGRAM_BOT_TOKEN` on the server.
6. **Studio MP3 Sound Effects & Bilingual UI** — Includes overlapping shutter snaps, burst queue ticks, delivery chimes, unlock tones, mute toggle (`SFX / Muted`), and English / Bengali (`বাংলা`) support.

---

## Included Visual & Audio Assets

| Asset | Type | Purpose |
| :--- | :--- | :--- |
| `public/assets/logo.svg` | Vector SVG | ShutterRelay emblem (6-blade iris + relay paper-plane) & browser favicon |
| `public/assets/banner.svg` | Animated SVG | Studio hero banner with animated 8-blade optical iris & rangefinder ticks |
| `public/assets/architecture.svg` | Animated SVG | End-to-end 4-stage relay signal flow diagram |
| `public/assets/shutter-aperture.gif` | Animated GIF | 2x-supersampled mechanical 8-blade aperture & flash loop |
| `public/assets/telegram-relay.gif` | Animated GIF | Animated packet transfer across Camera → FIFO Queue → Telegram |
| `public/sounds/shutter-click.mp3` | MP3 Audio | Dual-curtain mechanical shutter snap (supports overlapping burst shots) |
| `public/sounds/queue-tick.mp3` | MP3 Audio | Soft film-advance tick when rapid captures enter the waiting queue |
| `public/sounds/telegram-sent.mp3` | MP3 Audio | Confirmation chime when a photo lands in Telegram |
| `public/sounds/lock-unlock.mp3` | MP3 Audio | Studio unlock chime upon verifying the passcode |
| `public/sounds/passcode-error.mp3` | MP3 Audio | Muted low thud on invalid passcode entry |

---

## Environment Variables

Configure these secrets on your server or hosting dashboard (never expose them with `VITE_`):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `ACCESS_PASSWORD` | Recommended | Studio entry passcode verified on the server |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from `@BotFather` |
| `TELEGRAM_ADMIN_ID` | Yes | Single numeric Telegram chat/user ID that receives all photos |
| `SESSION_SECRET` | Optional | Explicit HMAC signing secret for session tokens |
| `ALLOWED_ORIGIN` | Optional | Comma-separated origins for cross-origin static hosting (e.g. Netlify Drop) |

---

## Hosting & Deployment

### Vercel (Full-Stack Serverless)
1. Import this repository in Vercel or run `vercel`.
2. `vercel.json` and the native `api/` serverless endpoints (`api/auth/*`, `api/send-photo.js`, `api/telegram-verify.js`) automatically serve the Vite SPA (`dist/`) and all `/api/*` routes.
3. Add `ACCESS_PASSWORD`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_ADMIN_ID` in **Project Settings → Environment Variables**, then redeploy so the new variables take effect.

### Netlify (Functions) & Netlify Drop
- **Netlify Git / CLI:** `netlify.toml` and `netlify/functions/api.ts` automatically handle `/api/*` with server-side environment variables.
- **Netlify Drop (Static `dist/` drag-and-drop):**
  1. Run `npm run build` to generate `dist/`.
  2. Host the API backend on Vercel or Node with `ALLOWED_ORIGIN=https://your-site.netlify.app`.
  3. Drag `dist/` onto Netlify Drop and enter your backend URL in the lock screen's **Set backend relay URL** field (or build with `VITE_API_BASE_URL`).

---

## Local Development & Tests

```bash
npm install
npm run dev
```

Run server, queue, and Auto Click Mode unit tests:

```bash
node --test server/relayCore.test.ts src/utils/captureQueue.test.ts src/utils/autoClick.test.ts
```

Run TypeScript check and production build:

```bash
npm run lint
npm run build
```
