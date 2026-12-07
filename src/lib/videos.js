import { addDays, seoulDate } from './format.js'
import { isShort, parseIsoDuration } from './parse.js'

export function viewsPerDay(views, publishedAt, now) {
  if (views == null || !publishedAt) return null
  const published = new Date(publishedAt).getTime()
  if (!Number.isFinite(published)) return null
  const elapsed = now.getTime() - published
  if (elapsed < 60 * 60 * 1000) return null
  return views / Math.max(elapsed / 86400000, 1 / 24)
}

export function mapVideo(item, now) {
  const durationSec = parseIsoDuration(item.contentDetails?.duration)
  const publishedAt = item.snippet?.publishedAt || ''
  const views = toCount(item.statistics?.viewCount)
  return {
    id: item.id,
    title: item.snippet?.title || '제목 없음',
    publishedAt,
    thumbnail:
      item.snippet?.thumbnails?.medium?.url ||
      item.snippet?.thumbnails?.high?.url ||
      item.snippet?.thumbnails?.default?.url ||
      '',
    durationSec,
    isShort: isShort(durationSec),
    views,
    likes: item.statistics && 'likeCount' in item.statistics ? toCount(item.statistics.likeCount) : null,
    comments:
      item.statistics && 'commentCount' in item.statistics ? toCount(item.statistics.commentCount) : null,
    viewsPerDay: viewsPerDay(views, publishedAt, now),
  }
}

function toCount(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) return null
  return number
}

export function seoulDay(iso) {
  const time = new Date(iso).getTime()
  if (!Number.isFinite(time)) return ''
  return seoulDate(new Date(time))
}

export function videosThisWeek(videos, now) {
  const start = addDays(seoulDate(now), -6)
  return videos
    .filter((video) => video.publishedAt && seoulDay(video.publishedAt) >= start)
    .sort((a, b) => (b.views || 0) - (a.views || 0))
}

export function pickTrending(videos, now) {
  const start = addDays(seoulDate(now), -13)
  const scored = videos.filter((video) => video.viewsPerDay != null && video.publishedAt)
  const recent = scored.filter((video) => seoulDay(video.publishedAt) >= start)
  const pool = recent.length ? recent : scored
  if (!pool.length) return null
  const video = [...pool].sort((a, b) => b.viewsPerDay - a.viewsPerDay)[0]
  return { video, pool: recent.length ? '14d' : 'recent' }
}
