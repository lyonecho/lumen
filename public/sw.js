// Lumen service worker — makes the app installable and usable offline.
// Strategy: cache-first for same-origin GET (app shell + hashed assets),
// network fallback that caches new responses, and an offline navigation
// fallback to the cached app shell. Your data lives in localStorage, so the
// app is fully functional with no network once the shell is cached.
const CACHE = 'lumen-v1'
// Relative to the SW's own location, so this works whether the app is served
// from '/' or from '/lumen/' (GitHub Pages project path).
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {})
          return res
        })
        .catch(() => {
          // Offline: fall back to the app shell for navigations.
          if (request.mode === 'navigate') return caches.match('./index.html')
          return new Response('', { status: 504, statusText: 'offline' })
        })
    }),
  )
})
