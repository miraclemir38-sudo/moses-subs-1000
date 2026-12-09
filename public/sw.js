const CACHE = 'subs1000-v4'
const PRECACHE = __PRECACHE__
const NETWORK_TIMEOUT_MS = 4000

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
  if (isDdayPath(url.pathname) || isTodayPath(url.pathname)) return

  event.respondWith(routeFetch(event, request))
})

function isDdayPath(pathname) {
  return pathname === '/moses-subs-1000/dday' || pathname.startsWith('/moses-subs-1000/dday/')
}

function isTodayPath(pathname) {
  return pathname === '/moses-subs-1000/today' || pathname.startsWith('/moses-subs-1000/today/')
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

function fetchWithTimeout(request, ms) {
  const controller = new AbortController()
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new Error('timeout'))
    }, ms)
  })
  // navigate 요청에 RequestInit을 넘기면 브라우저가 fetch를 거절한다. 중단 신호는 그 외 요청에만 붙이고, 대기는 경주로 끊는다.
  const network = (
    request.mode === 'navigate' ? fetch(request) : fetch(request, { signal: controller.signal })
  ).finally(() => clearTimeout(timer))
  network.catch(() => {})
  return Promise.race([network, timeout])
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  // 스타일시트는 첫 화면을 막는다. 이미 캐시된 파일까지 4초를 기다리면
  // 탐색 제한 뒤에 한 번 더 걸려 셸이 8초쯤에야 그려진다.
  if (request.mode !== 'navigate') {
    const cached = await caches.match(request)
    if (cached) return cached
  }
  try {
    const response = await fetchWithTimeout(request, NETWORK_TIMEOUT_MS)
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
