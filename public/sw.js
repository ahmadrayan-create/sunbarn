const SHELL_CACHE = 'sunbarn-shell-v1';
const RUNTIME_CACHE = 'sunbarn-runtime-v1';
const DATA_CACHE = 'sunbarn-data-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/app',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([SHELL_CACHE, RUNTIME_CACHE, DATA_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !validCaches.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isSupabaseRequest(url) {
  return (
    url.hostname.endsWith('supabase.co') ||
    url.hostname.endsWith('supabase.in') ||
    url.pathname.startsWith('/rest/v1/') ||
    url.pathname.startsWith('/auth/v1/') ||
    url.pathname.startsWith('/functions/v1/')
  );
}

function isSupabaseAuthOrFunction(url) {
  return (
    url.pathname.includes('/auth/') ||
    url.pathname.includes('/functions/') ||
    url.pathname.includes('/realtime/')
  );
}

function isStaticOrFontAsset(url, request) {
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    return true;
  }
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/assets/')) return true;
  return /\.(js|css|svg|png|ico|woff2?|webmanifest|json)$/i.test(url.pathname) ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'font' ||
    request.destination === 'image';
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone()).catch(() => undefined);
  }
  return response;
}

async function networkFirstSupabase(request) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function handleNavigate(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put('/index.html', response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    const fallback =
      (await cache.match('/index.html')) ||
      (await cache.match('/')) ||
      (await caches.match('/index.html'));
    if (fallback) return fallback;
    return new Response('Offline — Blue Barn app shell unavailable.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept or cache Supabase Auth or Edge Functions
  if (isSupabaseRequest(url)) {
    if (isSupabaseAuthOrFunction(url)) {
      return;
    }
    event.respondWith(networkFirstSupabase(request));
    return;
  }

  // Offline navigation fallback to app shell
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(request));
    return;
  }

  // Cache-first for app shell, static assets, and Google Fonts
  if (isStaticOrFontAsset(url, request)) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE));
  }
});
