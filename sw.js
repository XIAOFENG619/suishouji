const scope = self.registration.scope
const prefix = 'suishouji:' + encodeURIComponent(scope) + ':'
const cacheName = prefix + 'invite-8335dee62a38769c'
// Cache the canonical start URL directly. A cached HTTP redirect to the root
// cannot be used for offline navigation with redirect mode "manual".
const urls = ["index.html","manifest.webmanifest","touch.png","icon-192.png","icon-512.png","yarn.svg"]
const shell = new Set(urls.map(file => new URL(file === 'index.html' ? './' : file, scope).href))
const index = scope

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...shell].map(url => new Request(url, { cache: 'reload' })))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  const key = url.href === new URL('index.html', scope).href ? index : url.href
  if (!shell.has(key)) return
  event.respondWith((async () => {
    // Check for a newer entry point when online, but cache only built files.
    if (key === index) {
      try {
        const fresh = await fetch(request)
        if (fresh.ok) return fresh
      } catch {}
    }
    return await caches.match(key, { cacheName }) || fetch(request)
  })())
})
