const CACHE = 'idle-tamers-v4';
const HOME = new URL('./', self.registration.scope).href;
const FILES = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const wait = ms => new Promise(r => setTimeout(r, ms));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'dj-por').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // fuori da qui (server, v.txt): il service worker non c'entra
  if (e.request.method !== 'GET' || !u.href.startsWith(HOME) || u.pathname.endsWith('/v.txt')) return;
  const home = 'navigate' === e.request.mode && /\/(index\.html)?$/.test(u.pathname) && new URL('./', u).href === HOME,
    key = home ? HOME : e.request,
    // 27/12/2026: 'reload' e non 'no-store': va sempre in rete ma aggiorna anche la memoria del browser. Con no-store lì restava per sempre la pagina di giorni prima,
    // e Android la riapriva quando ripristinava la scheda senza passare da qui (Sigil: versione del 22/12, finestra "quale partita tieni?")
    get = () => fetch(e.request, { cache: 'reload' }),
    // se la copia nuova non si riesce a scrivere (memoria piena) si butta quella vecchia: meglio nessuna copia che una di giorni prima
    keep = r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy).catch(() => c.delete(key)))); } return r; };
  // avatar: non cambiano, quindi prima la copia già scaricata (un ritratto rifatto deve avere un nome di file nuovo)
  if (u.pathname.includes('/av/')) return void e.respondWith(caches.match(key).then(m => m || fetch(e.request).then(keep)));
  // appena acceso il telefono la rete può non essere pronta: due tentativi in più prima di usare la copia
  const net = home ? get().catch(() => wait(700).then(get)).catch(() => wait(1500).then(get)) : get();
  e.respondWith(net.then(keep).catch(() => caches.match(key).then(m => m || Response.error())));
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  // 28/12/2026 (Giovanni): a destra il ritratto scelto dal giocatore (lo scrive il gioco, porIco in ui.js), se manca l'icona del gioco; aperta mostra l'immagine grande
  const por = caches.open('dj-por').then(c => c.match(HOME + 'dj-por')).then(r => (r ? r.text() : '')).catch(() => '');
  e.waitUntil(por.then(p => self.registration.showNotification(d.title || 'Demon Journey', { body: d.body || '', icon: /^data:image\//.test(p) ? p : './icons/icon-192.png', image: './icons/notifica-1024.webp', badge: './icons/badge-96.png', tag: d.tag || 'dj', lang: d.lang || undefined, data: { url: './' } })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // 22/12/2026: se la finestra trovata non si riesce a portare davanti (app chiusa da Android, scheda congelata) apre il gioco
  const url = new URL('./', self.registration.scope).href;
  const open = () => (self.clients.openWindow ? self.clients.openWindow(url) : undefined);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(c => c.url.startsWith(self.registration.scope) && 'focus' in c);
    return c ? c.focus().then(w => w || open()).catch(open) : open();
  }).catch(open));
});
