'use strict';
/* Réseau d'abord (pour recevoir les mises à jour), copie locale si hors ligne ou si le réseau traîne. */
const CACHE = 'mes-gains-v1';
const FICHIERS = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
const DELAI = 3000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Sur github.io, plusieurs sites partagent les mêmes caches : on ne supprime que les nôtres.
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('mes-gains-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  // Les cours de bourse (finnhub.io) ne passent pas par ce cache.
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;

  const reseau = fetch(r).then(async rep => {
    if (rep.ok) await (await caches.open(CACHE)).put(r, rep.clone());
    return rep;
  });
  const copie = () => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true }));

  e.waitUntil(reseau.catch(() => {}));
  e.respondWith((async () => {
    const attente = new Promise(ok => setTimeout(ok, DELAI));
    const rep = await Promise.race([reseau.catch(() => null), attente]);
    return rep || (await copie()) || reseau;
  })());
});
