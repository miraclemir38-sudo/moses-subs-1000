const CACHE = 'moses-dday-v1'
const PRECACHE = __DDAY_PRECACHE__

function isDdayPath(pathname) {
  return pathname === '/moses-subs-1000/dday' || pathname.startsWith('/moses-subs-1000/dday/')
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }
  if (url.origin !== self.location.origin) return
  if (!isDdayPath(url.pathname) && !url.pathname.startsWith('/moses-subs-1000/assets/')) return

  event.respondWith(networkFirst(request))
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await caches.match(request)
    if (cached) return cached
    if (request.mode === 'navigate') {
      return (
        (await caches.match('/moses-subs-1000/dday/index.html')) ||
        (await caches.match('/moses-subs-1000/dday/')) ||
        Response.error()
      )
    }
    return Response.error()
  }
}
