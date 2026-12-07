const CHANNEL_ID = /^UC[\w-]{22}$/
const VIDEO_ID = /^[\w-]{11}$/
const HANDLE = /^[\w.-]{3,30}$/

function cleanId(value) {
  return String(value || '').split(/[?&#]/)[0]
}

function isYoutubeHost(hostname) {
  const host = hostname.replace(/^www\./, '').replace(/^m\./, '')
  return host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com' || host === 'youtube-nocookie.com'
}

export function parseChannelInput(raw) {
  const input = String(raw || '').trim()
  if (!input) return { type: 'empty' }
  if (CHANNEL_ID.test(input)) return { type: 'channelId', channelId: input }
  if (input.startsWith('@') && HANDLE.test(input.slice(1))) {
    return { type: 'handle', handle: input.slice(1) }
  }

  let url = null
  try {
    url = new URL(input.includes('://') ? input : `https://${input}`)
  } catch {
    url = null
  }

  if (url && isYoutubeHost(url.hostname)) {
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')
    const parts = url.pathname.split('/').filter(Boolean).map((part) => {
      try {
        return decodeURIComponent(part)
      } catch {
        return part
      }
    })

    if (host === 'youtu.be' && parts[0]) {
      return { type: 'videoId', videoId: cleanId(parts[0]) }
    }
    if (parts[0]?.startsWith('@')) {
      return { type: 'handle', handle: parts[0].slice(1) }
    }
    if (parts[0] === 'channel' && CHANNEL_ID.test(parts[1] || '')) {
      return { type: 'channelId', channelId: parts[1] }
    }
    if (parts[0] === 'c' && parts[1]) return { type: 'custom', name: parts[1] }
    if (parts[0] === 'user' && parts[1]) return { type: 'user', name: parts[1] }

    const fromQuery = url.searchParams.get('v')
    if (parts[0] === 'watch' && fromQuery) return { type: 'videoId', videoId: cleanId(fromQuery) }
    if ((parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') && parts[1]) {
      return { type: 'videoId', videoId: cleanId(parts[1]) }
    }
  }

  if (VIDEO_ID.test(input)) return { type: 'videoId', videoId: input }
  if (HANDLE.test(input)) return { type: 'handle', handle: input }
  return { type: 'unknown', raw: input }
}

export function parseIsoDuration(iso) {
  if (!iso || typeof iso !== 'string') return null
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
  if (!match) return null
  if (!match[1] && !match[2] && !match[3]) return null
  const seconds = Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)
  return Number.isFinite(seconds) ? seconds : null
}

export function isShort(durationSec) {
  return durationSec != null && durationSec > 0 && durationSec <= 180
}

export function youtubeWatchUrl(id) {
  if (!VIDEO_ID.test(id || '')) return null
  return `https://www.youtube.com/watch?v=${id}`
}

export function safeImageUrl(url) {
  if (!url || typeof url !== 'string') return ''
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return ''
    const host = parsed.hostname
    const allowed = host === 'i.ytimg.com' || host.endsWith('.ggpht.com') || host.endsWith('.googleusercontent.com')
    return allowed ? parsed.href : ''
  } catch {
    return ''
  }
}
