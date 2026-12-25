// Made by tools/build_sw.py. Files are kept on the device by their contents: an unchanged file is never loaded twice, a changed one is loaded again.
const V = '/*VERSION*/', C = 'nsk-files', FILES = /*FILES*/, BASE = new URL('./', self.location).href;
const nameOf = u => { u = u.split(/[?#]/)[0]; if (!u.startsWith(BASE)) return null; const n = decodeURIComponent(u.slice(BASE.length)) || 'index.html'; return FILES[n] ? n : null; }, key = n => BASE + n + '?' + FILES[n];
const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
async function load(n) { // the server may still give out the previous version for some minutes: only what matches is kept
  let r = await fetch(BASE + (n === 'index.html' ? '' : n), { cache: 'default' }); if (!r.ok) return r; let b = await r.arrayBuffer();
  if (await hash(b) !== FILES[n]) { r = await fetch(BASE + n, { cache: 'reload' }); if (!r.ok) return r; b = await r.arrayBuffer(); }
  const good = await hash(b) === FILES[n], h = { 'content-type': r.headers.get('content-type') || '' };
  if (good) try { await (await caches.open(C)).put(key(n), new Response(b.slice(0), { headers: h })); } catch (e) { /* no room: play from the net */ }
  return new Response(b, { headers: h }); }
const START = Object.keys(FILES).filter(n => /^[^/]+\.(html|js)$/.test(n));
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); await Promise.all(START.map(async n => { if (await c.match(key(n))) return; const r = await load(n); if (!r.ok || !await c.match(key(n))) throw new Error('not ready: ' + n); })); })()));   // the page and its code change together or not at all
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(C), ok = new Set(Object.keys(FILES).map(key)); for (const r of await c.keys()) if (!ok.has(r.url)) await c.delete(r); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'go') e.waitUntil(self.skipWaiting()); else if (e.data && Array.isArray(e.data.keep)) e.waitUntil((async () => { const c = await caches.open(C); for (const u of e.data.keep) { const n = nameOf(u); if (n && !await c.match(key(n))) await load(n).catch(() => {}); } })()); });
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || e.request.headers.has('range')) return; const n = nameOf(e.request.url); if (!n) return; e.respondWith(caches.open(C).then(c => c.match(key(n))).then(r => r || load(n))); });
