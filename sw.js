// Service worker: la aplicación funciona sin conexión.
// - Archivos propios: primero la red (para recibir actualizaciones) y, si falla, la caché.
// - Retratos de Enka.Network: primero la caché; se guardan al verlos por primera vez.
const VERSION = 'v7';
const CACHE_APP = `app-${VERSION}`;
const CACHE_RETRATOS = 'retratos-v2';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/estilos.css',
  'js/main.js', 'js/almacen.js', 'js/catalogo.js', 'js/copias.js', 'js/ejemplos.js', 'js/formularios.js',
  'js/graficos.js', 'js/modelo.js', 'js/numeros.js', 'js/ui.js',
  'js/vistas/equipos.js', 'js/vistas/equipo.js', 'js/vistas/comparar.js', 'js/vistas/datos.js',
  'data/catalogo.json', 'img/icono.svg', 'img/icono-192.png', 'img/icono-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_APP).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE_APP && k !== CACHE_RETRATOS) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === 'https://enka.network' && url.pathname.startsWith('/ui/')) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE_RETRATOS);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE_APP);
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return cache.match('index.html');
      return new Response('Sin conexión', { status: 503 });
    }
  })());
});
