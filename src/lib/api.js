import { parseChannelInput, safeImageUrl } from './parse.js'
import { mapVideo } from './videos.js'

export class ApiError extends Error {
  constructor(message, extra = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = extra.status || 0
    this.reason = extra.reason || ''
  }
}

export function mapApiError(status, reason) {
  if (reason === 'keyInvalid') return 'API 키가 올바르지 않아요. 키를 다시 확인해 주세요.'
  if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded' || reason === 'rateLimitExceeded') {
    return '오늘 쓸 수 있는 유튜브 API 한도를 모두 썼어요. 내일 다시 시도해 주세요.'
  }
  if (reason === 'accessNotConfigured') {
    return 'YouTube Data API v3가 켜져 있는지 확인해 주세요.'
  }
  if (status === 404) return '채널이나 영상을 찾지 못했어요.'
  if (status === 400) return '요청을 유튜브가 거절했어요. 키와 채널을 확인해 주세요.'
  if (status === 403) return '유튜브 API가 요청을 막았어요. 키 제한과 사용 설정을 확인해 주세요.'
  return '유튜브에서 데이터를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.'
}

export function youtubeUrl(path, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`)
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== '') url.searchParams.set(key, String(value))
  }
  return url
}

const FETCH_TIMEOUT_MS = 12000

function fetchWithTimeout(fetchImpl, url, init = {}) {
  const controller = new AbortController()
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new Error('timeout'))
    }, FETCH_TIMEOUT_MS)
  })
  const network = Promise.resolve()
    .then(() => fetchImpl(url, { ...init, signal: controller.signal }))
    .finally(() => clearTimeout(timer))
  network.catch(() => {})
  return Promise.race([network, timeout])
}

async function yt(path, params, fetchImpl) {
  const url = youtubeUrl(path, params)
  let response
  try {
    response = await fetchWithTimeout(fetchImpl, url, { cache: 'no-store' })
  } catch {
    throw new ApiError('인터넷 연결을 확인해 주세요.')
  }
  let body = {}
  try {
    body = await response.json()
  } catch {
    body = {}
  }
  if (!response.ok) {
    const reason = body?.error?.errors?.[0]?.reason || ''
    throw new ApiError(mapApiError(response.status, reason), { status: response.status, reason })
  }
  return body
}

function toCount(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) return null
  return number
}

export function mapChannel(item) {
  if (!item?.id) return null
  const stats = item.statistics || {}
  const hidden = stats.hiddenSubscriberCount === true || stats.hiddenSubscriberCount === 'true'
  return {
    id: item.id,
    title: item.snippet?.title || '채널',
    thumbnail: safeImageUrl(item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || ''),
    uploadsPlaylistId: item.contentDetails?.relatedPlaylists?.uploads || '',
    hiddenSubs: hidden,
    subs: hidden ? null : toCount(stats.subscriberCount),
    views: toCount(stats.viewCount),
    videos: toCount(stats.videoCount),
  }
}

export async function getChannelById(apiKey, channelId, fetchImpl = fetch) {
  const data = await yt(
    'channels',
    { part: 'snippet,statistics,contentDetails', id: channelId, key: apiKey },
    fetchImpl,
  )
  return mapChannel(data.items?.[0])
}

export async function getChannelByHandle(apiKey, handle, fetchImpl = fetch) {
  const data = await yt(
    'channels',
    { part: 'snippet,statistics,contentDetails', forHandle: handle, key: apiKey },
    fetchImpl,
  )
  return mapChannel(data.items?.[0])
}

export async function getChannelIdFromVideo(apiKey, videoId, fetchImpl = fetch) {
  const data = await yt('videos', { part: 'snippet', id: videoId, key: apiKey }, fetchImpl)
  return data.items?.[0]?.snippet?.channelId || ''
}

async function searchChannelId(apiKey, query, fetchImpl) {
  const data = await yt(
    'search',
    { part: 'snippet', type: 'channel', q: query, maxResults: '1', key: apiKey },
    fetchImpl,
  )
  const item = data.items?.[0]
  return item?.snippet?.channelId || item?.id?.channelId || ''
}

export async function resolveChannel(apiKey, input, fetchImpl = fetch) {
  const parsed = parseChannelInput(input)
  if (parsed.type === 'empty') throw new ApiError('채널을 입력해 주세요.')

  if (parsed.type === 'channelId') {
    const channel = await getChannelById(apiKey, parsed.channelId, fetchImpl)
    if (!channel) throw new ApiError('이 채널 ID를 찾지 못했어요.')
    return channel
  }

  if (parsed.type === 'handle') {
    const channel = await getChannelByHandle(apiKey, parsed.handle, fetchImpl)
    if (!channel) throw new ApiError('이 핸들의 채널을 찾지 못했어요. 채널 주소나 영상 주소를 넣어 보세요.')
    return channel
  }

  if (parsed.type === 'videoId') {
    const channelId = await getChannelIdFromVideo(apiKey, parsed.videoId, fetchImpl)
    if (!channelId) throw new ApiError('영상에서 채널을 찾지 못했어요. 주소가 맞는지 확인해 주세요.')
    const channel = await getChannelById(apiKey, channelId, fetchImpl)
    if (!channel) throw new ApiError('영상에서 채널을 찾지 못했어요.')
    return channel
  }

  const query = parsed.name || parsed.raw
  if (!query) throw new ApiError('채널 형식을 알아보지 못했어요.')
  const channelId = await searchChannelId(apiKey, query, fetchImpl)
  if (!channelId) {
    throw new ApiError('채널을 찾지 못했어요. @핸들, 채널 주소, 채널 ID, 영상 주소 중 하나로 입력해 주세요.')
  }
  const channel = await getChannelById(apiKey, channelId, fetchImpl)
  if (!channel) throw new ApiError('채널을 찾지 못했어요.')
  return channel
}

export async function fetchChannelBundle(settings, fetchImpl, now) {
  const channel = await getChannelById(settings.apiKey, settings.channelId, fetchImpl)
  if (!channel) throw new ApiError('채널을 찾지 못했어요. 설정에서 채널을 다시 연결해 주세요.')
  const playlistId = channel.uploadsPlaylistId || settings.uploadsPlaylistId
  if (!playlistId) return { channel, videos: [] }
  const list = await yt(
    'playlistItems',
    { part: 'contentDetails', playlistId, maxResults: '30', key: settings.apiKey },
    fetchImpl,
  )
  const ids = (list.items || []).map((item) => item.contentDetails?.videoId).filter(Boolean)
  if (!ids.length) return { channel, videos: [] }
  const videos = await yt(
    'videos',
    { part: 'snippet,statistics,contentDetails', id: ids.join(','), key: settings.apiKey },
    fetchImpl,
  )
  const byId = new Map((videos.items || []).map((item) => [item.id, item]))
  return {
    channel,
    videos: ids.filter((id) => byId.has(id)).map((id) => mapVideo(byId.get(id), now)),
  }
}

export async function fetchCommentThreadsPage(apiKey, { channelId, videoId, pageToken } = {}, fetchImpl = fetch) {
  const params = {
    part: 'snippet,replies',
    order: 'time',
    maxResults: '100',
    textFormat: 'plainText',
    key: apiKey,
  }
  if (pageToken) params.pageToken = pageToken
  if (videoId) params.videoId = videoId
  else params.allThreadsRelatedToChannelId = channelId
  return yt('commentThreads', params, fetchImpl)
}

export async function fetchVideoTitles(apiKey, ids, fetchImpl = fetch) {
  if (!ids?.length) return []
  const data = await yt('videos', { part: 'snippet', id: ids.join(','), key: apiKey }, fetchImpl)
  return data.items || []
}

export async function loadRemoteHistory(fetchImpl, url) {
  try {
    const response = await fetchWithTimeout(fetchImpl, url, { cache: 'no-store' })
    if (!response?.ok) return { channelId: null, snapshots: [] }
    const data = await response.json()
    return {
      channelId: typeof data?.channelId === 'string' ? data.channelId : null,
      snapshots: Array.isArray(data?.snapshots) ? data.snapshots : [],
    }
  } catch {
    return { channelId: null, snapshots: [] }
  }
}
