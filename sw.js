// Mis Ventas: guarda la app para abrirla sin internet y se actualiza sola.
const CACHE = 'mis-ventas-v14';
// version.json nunca se guarda: siempre se consulta en internet
const BASE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Archivos propios: primero internet (para recibir actualizaciones), si no hay, la copia guardada.
// Librerías externas (Firebase, Excel, fuentes): primero la copia guardada.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('googleapis.com') && !url.hostname.startsWith('fonts')) return; // datos de Firebase
  const propio = url.origin === self.location.origin;
  const libreria = /gstatic\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com/.test(url.hostname);
  if (!propio && !libreria) return;
  if (propio && url.pathname.endsWith('version.json')) return;
  if (propio) {
    e.respondWith(fetch(req.url, {cache: 'no-cache'}).then(r => {
      const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return r;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => {
      const copia = n.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return n;
    })));
  }
});
