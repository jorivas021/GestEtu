// Service Worker de GestÉtu — cache de la coquille applicative et mode hors ligne
const VERSION = 'v7';
const CACHE = 'gestetu-' + VERSION;

const COQUILLE = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'js/etudiants.js',
  'js/stockage.js',
  'donnees.json',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'hors-ligne.html',
  'js/db.js',
  'js/config.js',
  'js/sync.js',
  'js/natif.js',
  'js/routeur.js',
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(COQUILLE)),
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys().then((cles) =>
      Promise.all(
        cles
          .filter((cle) => cle.startsWith('gestetu-') && cle !== CACHE)
          .map((cle) => caches.delete(cle)),
      ),
    ),
  );
  self.clients.claim();
});

self.addEventListener('message', (ev) => {
  if (ev.data === 'activer') {
    self.skipWaiting();
  }
});

async function reseauDabord(requete) {
  const cache = await caches.open(CACHE);
  try {
    const rep = await fetch(requete);
    if (rep.ok) cache.put(requete, rep.clone());
    return rep;
  } catch {
    return (
      (await cache.match(requete)) ||
      (await cache.match('hors-ligne.html'))
    );
  }
}

async function perimeRevalide(requete) {
  const cache = await caches.open(CACHE);
  const enCache = await cache.match(requete);
  const miseAJour = fetch(requete)
    .then((rep) => {
      if (rep.ok) cache.put(requete, rep.clone());
      return rep;
    })
    .catch(() => enCache);
  return enCache || miseAJour;
}

async function cacheDabord(requete) {
  const cache = await caches.open(CACHE);
  const enCache = await cache.match(requete);
  if (enCache) return enCache;
  const rep = await fetch(requete);
  if (rep.ok) cache.put(requete, rep.clone());
  return rep;
}

self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    ev.respondWith(reseauDabord(request));
  } else if (request.destination === 'image') {
    ev.respondWith(perimeRevalide(request));
  } else {
    ev.respondWith(cacheDabord(request));
  }
});
