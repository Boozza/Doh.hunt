# D'oh! Hunt Planner (Netlify)

- `site/` is what Netlify publishes (no build step). Live at dohinvaders.netlify.app.
- Live data (status.json, news.json) is read at runtime from the public repo Boozza/Doh-data (refreshed daily, no Netlify deploy needed). `site/data/` is only a fallback.
- `src/` holds the sources. Rebuild `site/index.html` with `python3 src/build.py`.
- `.github/workflows/supabase-keepalive.yml` makes one small read from Supabase each day so the free project is not paused (runs from the default branch only).
- v12 (`src/v12.js`, `src/v12.css`, web build only): full transfer backup/restore of everything kept on the phone, problem log (Me › Score), quick plan, larger text. The web build leaves the old canvas outlines (rails, roads, water, rivers) out of the embedded data.
