const CACHE = 'idle-tamers-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // avatar: non cambiano, quindi prima la copia già scaricata (un ritratto rifatto deve avere un nome di file nuovo)
  if (new URL(e.request.url).pathname.includes('/av/')) return void e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })));
  e.respondWith(fetch(e.request, { cache: 'no-store' }).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Demon Journey', { body: d.body || '', icon: './icons/icon-192.png', tag: d.tag || 'dj', lang: d.lang || undefined, data: { url: './' } }));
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
