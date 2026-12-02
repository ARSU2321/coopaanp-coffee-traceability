/**
 * ============================================================================
 * Service Worker PWA - COOPAANP
 * ============================================================================
 * Estrategias:
 *   - Core (HTML, CSS y JS de la app): precache al instalar y servido
 *     cache-first con refresco silencioso en segundo plano. Las librerías CDN
 *     son opcionales para que un fallo externo no impida la instalación.
 *   - Imágenes y panoramas 360° (alto peso): runtime cache-first en la primera
 *     petición, para acelerar recargas sin inflar el precache inicial.
 *   - /api/parcelas-geojson: stale-while-revalidate (respuesta instantánea de
 *     la última copia + refresco en segundo plano).
 *   - /api/mapbox-token, /api/mapbox-satellite-status y CUALQUIER tesela,
 *     estilo o sprite de Mapbox NO se cachean (ToS de Mapbox): pasan directo a
 *     red. El prefiltro del servidor mantiene el 429 bajo control.
 * ============================================================================
 */

const CACHE_VERSION = 'coopaanp-v1.2';
const CORE_CACHE = CACHE_VERSION + '-core';
const IMG_CACHE = CACHE_VERSION + '-img';
const API_CACHE = CACHE_VERSION + '-api';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/img/coopaanp-icon.svg',
  '/css/styles.css',
  '/js/points-of-interest.js',
  '/js/parcels.js',
  '/js/telemetry.js',
  '/js/lms.js',
  '/js/fintech.js',
  '/js/chatbot.js',
  '/js/traceability.js',
  '/js/photos.js',
  '/js/mapa-3d.js',
  '/js/agro-ai.js'
];

const OPTIONAL_ASSETS = [
  // Librerías externas fijadas a versión (safe: URLs inmutables)
  'https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js',
  'https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.css',
  'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js',
  'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css'
];

// Hosts de Mapbox que NUNCA pasan por el SW (teselas, estilos, sprites, eventos).
const MAPBOX_HOSTS = [/\.mapbox\.com$/, /\.mapbox\.io$/];

const CDN_HOSTS = [/^cdn\.jsdelivr\.net$/];

function isMapboxUrl(url) {
  return MAPBOX_HOSTS.some((re) => re.test(url.hostname));
}

function isSelfUrl(url) {
  return url.origin === self.location.origin;
}

function isAllowedCdnUrl(url) {
  return CDN_HOSTS.some((re) => re.test(url.hostname));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CORE_CACHE)
      .then(async (cache) => {
        await cache.addAll(CORE_ASSETS);
        // Un CDN inaccesible no debe impedir la instalación de la aplicación.
        await Promise.allSettled(OPTIONAL_ASSETS.map((asset) => cache.add(asset)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('coopaanp-') && !key.startsWith(CACHE_VERSION + '-'))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/** Refresco silencioso en segundo plano: sin bloquear la respuesta. */
function revalidateInBackground(cache, request) {
  fetch(request)
    .then((response) => {
      if (response && response.ok) cache.put(request, response.clone());
    })
    .catch(() => {});
}

/**
 * Cache-first con fallback a red. `refreshInBackground` actualiza la copia
 * para la próxima visita.
 */
async function cacheFirst(request, cacheName, refreshInBackground) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    if (refreshInBackground) revalidateInBackground(cache, request);
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    return new Response('', { status: 504, statusText: 'Recurso no disponible sin conexión' });
  }
}

/**
 * Network-first con fallback a cache: contenido fresco cuando hay red y
 * disponibilidad offline cuando no.
 */
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response('', { status: 504, statusText: 'No disponible sin conexión' });
  }
}

/**
 * Stale-while-revalidate para /api/parcelas-geojson: instantáneo desde cache,
 * refresco en segundo plano y FeatureCollection vacía como último recurso para
 * que el motor de mapa siga funcionando sin conexión.
 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(API_CACHE);
  const cached = await cache.match(request);

  const refresh = fetch(request)
    .then((response) => {
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);

  return (
    cached ||
    (await refresh) ||
    new Response(JSON.stringify({ type: 'FeatureCollection', features: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/geo+json; charset=utf-8' }
    })
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Mapbox completo: directo a red (ToS de Mapbox prohíbe el cacheo).
  if (isMapboxUrl(url)) return;

  // Sólo controlamos el origen propio y el CDN whitelisted; el resto fluye.
  if (!isSelfUrl(url) && !isAllowedCdnUrl(url)) return;

  // Config dinámica: siempre fresca.
  if (url.pathname === '/api/mapbox-token') return;
  if (url.pathname === '/api/mapbox-satellite-status') return;

  // Datos geoespaciales propios: rapidez + disponibilidad offline.
  if (url.pathname === '/api/parcelas-geojson') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // Navegación: network-first para capturar cambios de versión.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, CORE_CACHE));
    return;
  }

  if (isSelfUrl(url)) {
    // Recursos pequeños / idempotentes: cache-first + refresco en segundo plano.
    if (/\.(css|js)$/.test(url.pathname)) {
      event.respondWith(cacheFirst(request, CORE_CACHE, true));
      return;
    }
    // Fotos y panoramas 360°: cache-first puro (runtime).
    if (url.pathname.startsWith('/img/')) {
      event.respondWith(cacheFirst(request, IMG_CACHE, false));
      return;
    }
  }

  // Librerías CDN versionadas (URL inmutable): cache-first.
  if (isAllowedCdnUrl(url)) {
    event.respondWith(cacheFirst(request, CORE_CACHE, false));
  }
});
