# D'oh! Hunt Planner (Netlify)

- `site/` is what Netlify publishes (no build step). Live at dohinvaders.netlify.app.
- Live data (status.json, news.json) is read at runtime from the public repo Boozza/Doh-data (refreshed daily, no Netlify deploy needed). `site/data/` is only a fallback.
- `src/` holds the sources. Rebuild `site/index.html` with `python3 src/build.py`.
- `.github/workflows/supabase-keepalive.yml` makes one small read from Supabase each day so the free project is not paused (runs from the default branch only).
- v12 (`src/v12.js`, `src/v12.css`, web build only): full transfer backup/restore of everything kept on the phone, problem log (Me › Score), quick plan, larger text. The web build leaves the old canvas outlines (rails, roads, water, rivers) out of the embedded data.

## Cloudflare (live at dohinvaders.boazcr.workers.dev since Dec 14, 2026)
- `wrangler.jsonc` serves `site/` as static files on Cloudflare Workers (Worker name `dohinvaders`), with `worker/index.js` run first on every request.
- `worker/index.js` is a simple app password: set the secret `APP_PASSWORD` in the Cloudflare dashboard (Worker > Settings > Variables and Secrets). A correct password keeps the phone signed in for 400 days; changing the secret signs everyone out. Without the secret the site stays closed. Spaces or a line break around the password are ignored.
- Workers Builds: no build command; deploy command `npx wrangler deploy`; non-production branches `npx wrangler versions upload` (preview links).
- `netlify.toml` stays until Netlify is switched off.

## Push notifications (v12.1)
- Me › Score › 🔔 Notifications turns them on for this phone (iPhone: only in the app opened from its home-screen icon, iOS 16.4+). Choices: invader news, invaders destroyed/damaged/back, weekly backup reminder (Sunday).
- `worker/push.js`: Web Push (VAPID + aes128gcm) with no libraries. The Worker makes its own key pair on first use and keeps it in the KV namespace `doh-push` (binding `PUSH`), with one record per phone and the last announced data. No secret to set.
- A Cron Trigger (`20 6 * * *` UTC, after the daily Doh-data update) compares news.json/status.json with the last run and sends what is new. The first run only records what is there.
- `site/sw.js` shows the notification; tapping it opens NEWS (or the backup buttons).

## v12.2 extras (web build, src/v122.js)
- **📊 My stats** (Me card): this month vs last, hunting-day streak and weeks in a row, month-by-month table, and when you hunt (day of week for every dated flash; hours from `hp_fltm`, the exact time kept for each flash from v12.2 on, plus older hunts at their start hour).
- **🪪 Collection card**: one 1080×1350 image with cities, % of active pieces flashed, and badges. Home-country cities (Israel) are left off it.
- **📝 Notes**: a personal note on any invader (`hp_notes`, `{id:{t,u}}`, newest wins, empty text = deleted). Included in the backup and synced as kv key `notes`.
- **📍 Personal notifications**: the app sends `/__push/watch` with the cities you have flashed in (plus trip/hunt city) and the numbers you already have. The daily cron sends one "📍" alert for changes and news in those cities and leaves those items out of the general alerts. Pref key `mine`.
