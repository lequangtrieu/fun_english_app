const CACHE_VERSION = 'funenglish-v2';
const MEDIA_CACHE = 'funenglish-media-v2';
const MAX_MEDIA_ENTRIES = 160;

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const overflow = keys.length - maxEntries;
      await Promise.all(keys.slice(0, overflow).map((req) => cache.delete(req)));
    }
  } catch {
    // Ignore storage quota / trim errors
  }
}

function isCacheableMedia(url) {
  const isSameOrigin = url.origin === self.location.origin;
  if (isSameOrigin) {
    return (
      url.pathname.startsWith('/media/') ||
      url.pathname.startsWith('/audio/') ||
      url.pathname.startsWith('/icon-') ||
      url.pathname === '/apple-touch-icon.png'
    );
  }
  // Ready for Cloudflare R2 CDN media URLs (/media/... ending in .webp or .mp3)
  return (
    url.pathname.includes('/media/') &&
    (url.pathname.endsWith('.webp') || url.pathname.endsWith('.mp3'))
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(['/icon-192.png', '/icon-512.png'])).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_VERSION && k !== MEDIA_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never cache teacher routes or API endpoints (security & Role Isolation)
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/teacher') || url.pathname.startsWith('/api/'))
  ) {
    return;
  }

  // Bounded cache-first for studio audio clips, flashcards & app icons (local + R2 CDN)
  if (isCacheableMedia(url)) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const fresh = await fetch(request);
        if (fresh && fresh.ok && fresh.status === 200) {
          cache
            .put(request, fresh.clone())
            .then(() => trimCache(MEDIA_CACHE, MAX_MEDIA_ENTRIES))
            .catch(() => {});
        }
        return fresh;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Network-first for student HTML page navigations with cached offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match('/') || Response.error();
        })
    );
  }
});
