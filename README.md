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
