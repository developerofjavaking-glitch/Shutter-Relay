<p align="center">
  <img src="public/assets/banner.svg" alt="ShutterRelay — Private Optical Relay to Telegram" width="100%" />
</p>

<p align="center">
  <img src="public/assets/shutter-aperture.gif" alt="Animated Camera Aperture" width="76" />
</p>

<h3 align="center">Passcode-Gated Live Camera Studio with Sequential Queue &amp; Admin-Only Telegram Delivery</h3>

<p align="center">
  <img src="public/assets/telegram-relay.gif" alt="Live Camera to Queue to Telegram Relay" width="420" />
</p>

---

## Architecture & Signal Flow

<p align="center">
  <img src="public/assets/architecture.svg" alt="ShutterRelay End-to-End Architecture" width="100%" />
</p>

1. **Environment Passcode Gate** — Verifies `ACCESS_PASSWORD` strictly on the server with constant-time comparison and issues an in-memory HMAC-SHA256 `Bearer` session token.
2. **Instant Optical Viewfinder** — Opens live front/rear camera (`getUserMedia`) immediately on unlock, with rule-of-thirds grid, screen flash, tap focus reticle, and auto-compressed photo upload.
3. **Rapid-Burst FIFO Waiting Queue** — Snap multiple photos back-to-back without waiting; frames enter a resilient sequential waiting queue (`Waiting → Sending → Sent`) and respect Telegram rate limits (`429 retry_after`).
4. **Admin-Only Bot Routing** — Never broadcasts to other bot users; `/api/send-photo` posts exclusively to `TELEGRAM_ADMIN_ID` using `TELEGRAM_BOT_TOKEN` on the server.
5. **Studio MP3 Sound Effects** — Includes mechanical shutter clicks, burst queue ticks, delivery chimes, unlock tones, and mute toggle (`SFX / Muted`).

---

## Included MP3 Sound Effects & Visual Assets

| Asset | Type | Purpose |
| :--- | :--- | :--- |
| `public/sounds/shutter-click.mp3` | MP3 Audio | Dual-curtain mechanical shutter snap (supports overlapping burst shots) |
| `public/sounds/queue-tick.mp3` | MP3 Audio | Soft film-advance tick when rapid captures enter the waiting queue |
| `public/sounds/telegram-sent.mp3` | MP3 Audio | Warm two-note confirmation chime when a photo lands in Telegram |
| `public/sounds/lock-unlock.mp3` | MP3 Audio | Studio unlock chime upon verifying the passcode |
| `public/sounds/passcode-error.mp3` | MP3 Audio | Muted low thud on invalid passcode entry |
| `public/assets/shutter-aperture.gif` | Animated GIF | Concentric aperture & focus ring loop |
| `public/assets/telegram-relay.gif` | Animated GIF | Animated packet transfer across Camera → Queue → Telegram |
| `public/assets/banner.svg` & `architecture.svg` | Animated SVG | Vector studio hero banner and end-to-end architecture diagram |

---

## Environment Variables

Configure these secrets on your server or hosting dashboard (never expose them with `VITE_`):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `ACCESS_PASSWORD` | Yes | Studio entry passcode verified on the server |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from `@BotFather` |
| `TELEGRAM_ADMIN_ID` | Yes | Single numeric Telegram chat/user ID that receives all photos |
| `ALLOWED_ORIGIN` | Optional | Comma-separated origins for cross-origin static hosting (e.g. Netlify Drop) |

---

## Hosting & Deployment

### Vercel (Full-Stack Serverless)
1. Import this repository in Vercel or run `vercel`.
2. `vercel.json` and `/api/*.ts` serverless routes are preconfigured.
3. Add `ACCESS_PASSWORD`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_ADMIN_ID` in **Project Settings → Environment Variables**.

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

Run server and queue unit tests:

```bash
node --test server/relayCore.test.ts src/utils/captureQueue.test.ts
```
