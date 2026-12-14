// D'oh! Hunt Planner on Cloudflare Workers: a simple app password in front of the static site.
// The password is the secret APP_PASSWORD (set in the Cloudflare dashboard, never in the repo).
// After a correct password the phone gets a signed cookie for 400 days. Changing APP_PASSWORD signs everyone out.
// If APP_PASSWORD is not set, the site stays closed.
import { api, daily } from './push.js';
const COOKIE = 'doh_s', DAYS = 400, enc = new TextEncoder();
// Spaces or a line break around the password (easy to add when pasting into the dashboard or on the phone) are ignored.
const clean = s => String(s || '').normalize('NFC').trim();

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
  return btoa(String.fromCharCode(...s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function getCookie(req, name) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
async function signedIn(req, env) {
  const v = getCookie(req, COOKIE); if (!v) return false;
  const [exp, sig] = v.split('.'); if (!exp || !sig || Number(exp) < Date.now()) return false;
  return same(sig, await hmac(env.APP_PASSWORD, 'doh:' + exp));
}
function page(msg, status) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#0a0d1c"><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>D'oh! Hunt</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0a0d1c;color:#e8ecff;font:18px system-ui,sans-serif}
form{display:flex;flex-direction:column;gap:14px;width:min(86vw,320px)}h1{font-size:24px;margin:0 0 6px;text-align:center}
input,button{font-size:18px;padding:14px;border-radius:10px;border:1px solid #39407a;background:#151a36;color:inherit}button{background:#f5c400;color:#0a0d1c;font-weight:700;border:0}
p{margin:0;text-align:center;color:#ff8a8a;min-height:1.2em}</style></head><body>
<form method="post" action="/__login"><h1>👾 D'oh! Hunt</h1><input type="password" name="p" placeholder="Password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" dir="ltr" autofocus required>
<button>Open</button><p>${msg}</p></form></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.APP_PASSWORD) return page('The app password is not set yet.', 503);
    // The icons and manifest stay open so the home-screen icon looks right before sign-in.
    const open = /^\/(manifest\.json|favicon\.(ico|png)|icon(-192)?\.png|apple-touch-icon(-precomposed)?\.png)$/.test(url.pathname);
    if (url.pathname === '/__login' && req.method === 'POST') {
      const f = await req.formData().catch(() => null), p = clean(f && f.get('p'));
      if (!p || !same(await hmac('doh-pw', p), await hmac('doh-pw', clean(env.APP_PASSWORD)))) {
        await new Promise(r => setTimeout(r, 1500)); // slows down guessing
        return page('Wrong password', 401);
      }
      const exp = Date.now() + DAYS * 864e5, v = exp + '.' + await hmac(env.APP_PASSWORD, 'doh:' + exp);
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=${v}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
    }
    if (url.pathname === '/__logout') return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
    if (!open && !(await signedIn(req, env))) return page('', 401);
    if (url.pathname.startsWith('/__push/')) return api(req, env, url.pathname.slice(8));
    const res = await env.ASSETS.fetch(req);
    if (url.pathname.startsWith('/data/')) { // same as the old Netlify header: always check for fresh data
      const r = new Response(res.body, res); r.headers.set('cache-control', 'no-cache'); return r;
    }
    return res;
  },
  // Every morning after the public data update (about 07:45 Israel time): send what is new to every phone that turned notifications on.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(daily(env, event.scheduledTime).then(r => console.log('push daily', JSON.stringify(r))));
  }
};
