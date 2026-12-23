/* =====================================================================
   Algarrobal · Service worker
   Guarda los archivos de la app para que abra sin conexión.
   Si cambias archivos de la app, sube también este archivo con un
   número de VERSION nuevo para que los celulares se actualicen.
   ===================================================================== */
const VERSION = 'algarrobal-v5';
const ARCHIVOS = [
  './', './index.html', './estilos.css', './config.js', './manifest.webmanifest',
  './js/almacen.js', './js/app.js', './vendor/supabase.js',
  './iconos/icono.svg', './iconos/icono-192.png', './iconos/icono-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('algarrobal-') && k !== VERSION && k !== 'algarrobal-fuentes').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Red primero con espera máxima de 4 s; si no hay señal, se usa la copia guardada
function redConEspera(req, ms) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('tiempo agotado')), ms);
    fetch(req).then(r => { clearTimeout(t); res(r); }, err => { clearTimeout(t); rej(err); });
  });
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fuentes de Google: se guardan la primera vez y luego se usan sin conexión
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('algarrobal-fuentes').then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }
      catch (err) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  // Las llamadas a Supabase no se interceptan: la app maneja la falta de conexión
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const r = await redConEspera(req, 4000);
      if (r && r.ok) cache.put(req, r.clone());
      return r;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
      return hit || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
