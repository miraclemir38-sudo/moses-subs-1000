const CACHE = 'subs1000-v3'
const PRECACHE = __PRECACHE__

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
  if (url.pathname.endsWith('/data/history.json')) return
  if (isDdayPath(url.pathname) || isTodayPath(url.pathname) || isDiagnosePath(url.pathname)) return

  event.respondWith(routeFetch(event, request))
})

function isDdayPath(pathname) {
  return pathname === '/moses-subs-1000/dday' || pathname.startsWith('/moses-subs-1000/dday/')
}

function isTodayPath(pathname) {
  return pathname === '/moses-subs-1000/today' || pathname.startsWith('/moses-subs-1000/today/')
}

function isDiagnosePath(pathname) {
  return pathname === '/moses-subs-1000/diagnose' || pathname.startsWith('/moses-subs-1000/diagnose/')
}

async function controlsDday(event) {
  const id = event.clientId || event.resultingClientId
  if (!id) return false
  const client = await self.clients.get(id)
  if (!client) return false
  try {
    return isDdayPath(new URL(client.url).pathname)
  } catch {
    return false
  }
}

async function routeFetch(event, request) {
  if (await controlsDday(event)) {
    try {
      return await fetch(request)
    } catch {
      return Response.error()
    }
  }
  return networkFirst(request)
}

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
        (await caches.match('/moses-subs-1000/index.html')) ||
        (await caches.match('/moses-subs-1000/')) ||
        Response.error()
      )
    }
    return Response.error()
  }
}
