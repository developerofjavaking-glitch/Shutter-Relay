# ShutterRelay

Passcode-protected camera capture web app that immediately transmits photos to a dedicated Telegram admin via your bot, with a sequential waiting queue for rapid burst shots.

## Environment Variables

Set these on your hosting platform (AI Studio Secrets, Vercel Environment Variables, or Netlify Environment Variables):

- `ACCESS_PASSWORD` — Passcode required to enter the website.
- `TELEGRAM_BOT_TOKEN` — Token from `@BotFather` (kept strictly on the server).
- `TELEGRAM_ADMIN_ID` — Single numeric Telegram user/chat ID that receives all photos.

## Hosting

### Vercel
1. Import this repository in Vercel or run `vercel`.
2. `vercel.json` and `/api/*.ts` serverless routes are preconfigured.
3. Add `ACCESS_PASSWORD`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_ADMIN_ID` in Vercel Project Settings -> Environment Variables.

### Netlify & Netlify Drop
- **Netlify (Git / CLI)**: `netlify.toml` and `netlify/functions/api.ts` automatically handle `/api/*` with server-side environment variables.
- **Netlify Drop (Static `dist/` drag-and-drop)**: Run `npm run build` to generate `dist/`. Because static drag-and-drop hosting does not support server secrets, deploy the API to Vercel/Node and enter that backend URL in the lock screen's relay setting (or build with `VITE_API_BASE_URL=https://your-backend.vercel.app`).
