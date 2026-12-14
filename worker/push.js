// D'oh! Hunt push notifications (Web Push with VAPID, RFC 8291 aes128gcm), no libraries.
// The VAPID key pair is made by the Worker itself on first use and kept in KV (key "vapid"), so no secret has to be pasted anywhere.
// KV keys: "vapid" (keys), "sub:<hash>" (one per phone: subscription + choices), "seen" (what was already announced).
const DATA = 'https://raw.githubusercontent.com/Boozza/Doh-data/main/';
const te = new TextEncoder();
export const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const ub64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

export async function vapidKeys(env) {
  let k = await env.PUSH.get('vapid', 'json');
  if (!k) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    k = { jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)) };
    await env.PUSH.put('vapid', JSON.stringify(k));
  }
  return k;
}
async function vapidAuth(env, endpoint) {
  const k = await vapidKeys(env);
  const key = await crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://dohinvaders.boazcr.workers.dev' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${k.pub}`;
}
async function hkdf(salt, ikm, info, bytes) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8));
}
// RFC 8291: encrypt one message for one subscription
export async function encrypt(sub, text) {
  const uaPub = ub64(sub.keys.p256dh), auth = ub64(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ua = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
// Send one notification; returns the push service's status (404/410 = phone unsubscribed)
export async function send(env, sub, msg) {
  const body = await encrypt(sub, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, { method: 'POST', body, headers: {
    authorization: await vapidAuth(env, sub.endpoint), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream',
    ttl: String(36 * 3600), urgency: 'normal', topic: (msg.tag || 'doh').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || 'doh' } });
  return r.status;
}
const subKey = async ep => 'sub:' + b64u(await crypto.subtle.digest('SHA-256', te.encode(ep))).slice(0, 22);
const DEF = { news: true, status: true, backup: true };

// /__push/* (only after the app password)
export async function api(req, env, path) {
  const j = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (!env.PUSH) return j({ error: 'Notifications are not set up on the server.' }, 503);
  if (path === 'key') return j({ key: (await vapidKeys(env)).pub });
  if (req.method !== 'POST') return j({ error: 'POST only' }, 405);
  const b = await req.json().catch(() => null), sub = b && b.sub;
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return j({ error: 'Missing subscription' }, 400);
  const k = await subKey(sub.endpoint);
  if (path === 'sub') {
    const prefs = Object.assign({}, DEF, b.prefs || {});
    await env.PUSH.put(k, JSON.stringify({ sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, prefs, since: new Date().toISOString().slice(0, 10) }));
    return j({ ok: true, prefs });
  }
  if (path === 'unsub') { await env.PUSH.delete(k); return j({ ok: true }); }
  if (path === 'test') {
    const st = await send(env, sub, { title: "👾 D'oh! Hunt", body: 'Notifications work. You will hear about new invader news, changes and the weekly backup.', url: '/#news', tag: 'test' });
    if (st === 404 || st === 410) await env.PUSH.delete(k);
    return j({ ok: st >= 200 && st < 300, status: st }, st >= 200 && st < 300 ? 200 : 502);
  }
  return j({ error: 'Unknown' }, 404);
}

const WORD = { destroyed: 'destroyed', degraded: 'damaged', reactivated: 'reactivated', restored: 'restored' };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// Daily (cron): announce what is new in the public data since the last run, plus the weekly backup reminder on Sundays.
export async function daily(env, when) {
  if (!env.PUSH) return { skipped: 'no KV' };
  const get = f => fetch(DATA + f + '?t=' + Date.now(), { headers: { 'cache-control': 'no-cache' } }).then(r => r.ok ? r.json() : null).catch(() => null);
  const [news, status] = await Promise.all([get('news.json'), get('status.json')]);
  const seen = (await env.PUSH.get('seen', 'json')) || null;
  const nk = n => (n.date || '') + '|' + (n.text || '').slice(0, 80);
  const sk = ([id, v]) => id + '|' + (v.type || '') + '|' + (v.date || '');
  const items = (news && Array.isArray(news.items)) ? news.items : null;
  const ch = (status && status.changes) ? Object.entries(status.changes) : null;
  // A list is only compared once there is a previous copy of it; if a file could not be read, its old copy is kept.
  const next = { news: items ? items.map(nk) : (seen && seen.news) || null, status: ch ? ch.map(sk) : (seen && seen.status) || null, at: new Date(when).toISOString() };
  const msgs = { news: null, status: null, backup: null };
  const ns = new Set((seen && seen.news) || []), ss = new Set((seen && seen.status) || []);
  const fresh = items && seen && seen.news ? items.filter(n => !ns.has(nk(n))) : [];
  const chg = ch && seen && seen.status ? ch.filter(e => !ss.has(sk(e))) : [];
  if (fresh.length) msgs.news = { title: fresh.length === 1 ? '📰 Invader news' : `📰 ${fresh.length} invader news items`, body: fresh.slice(0, 3).map(n => n.text).join('\n').slice(0, 220), url: '/#news', tag: 'news' };
  if (chg.length) {
    const by = {}; chg.forEach(([id, v]) => { const w = WORD[v.type] || v.type || 'changed'; (by[w] = by[w] || []).push(id); });
    msgs.status = { title: `👾 ${plural(chg.length, 'invader')} changed`, body: Object.entries(by).map(([w, ids]) => `${w}: ${ids.slice(0, 6).join(', ')}${ids.length > 6 ? ` +${ids.length - 6}` : ''}`).join('\n').slice(0, 220), url: '/#news', tag: 'status' };
  }
  if (new Date(when).getUTCDay() === 0) msgs.backup = { title: '💾 Weekly backup', body: 'Open D\'oh! › Me › ⬇ Backup everything and save the file to iCloud Drive.', url: '/#backup', tag: 'backup' };
  let sent = 0, gone = 0, failed = 0, cursor;
  do {
    const l = await env.PUSH.list({ prefix: 'sub:', cursor }); cursor = l.list_complete ? null : l.cursor;
    for (const { name } of l.keys) {
      const rec = await env.PUSH.get(name, 'json'); if (!rec) continue;
      for (const t of ['news', 'status', 'backup']) {
        if (!msgs[t] || rec.prefs[t] === false) continue;
        const st = await send(env, rec.sub, msgs[t]).catch(() => 0);
        if (st === 404 || st === 410) { await env.PUSH.delete(name); gone++; break; }
        if (st >= 200 && st < 300) sent++; else failed++;
      }
    }
  } while (cursor);
  if (items || ch) await env.PUSH.put('seen', JSON.stringify(next));
  return { first: !seen, read: { news: !!items, status: !!ch }, news: !!msgs.news, status: !!msgs.status, backup: !!msgs.backup, sent, gone, failed };
}
