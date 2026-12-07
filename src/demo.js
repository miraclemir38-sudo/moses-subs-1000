import { addDays, seoulDate } from './lib/format.js'
import { viewsPerDay } from './lib/videos.js'

function atNoon(dateStr) {
  return `${dateStr}T03:00:00.000Z`
}

function makeVideo(spec, today, now) {
  const publishedAt = spec.publishedAt || atNoon(addDays(today, -spec.daysAgo))
  return {
    id: spec.id,
    title: spec.title,
    publishedAt,
    thumbnail: '',
    durationSec: spec.durationSec,
    isShort: spec.durationSec > 0 && spec.durationSec <= 180,
    views: spec.views,
    likes: spec.likes ?? null,
    comments: spec.comments ?? null,
    viewsPerDay: viewsPerDay(spec.views, publishedAt, now),
    demo: true,
  }
}

export function buildDemo(now) {
  const today = seoulDate(now)
  const history = []
  for (let ago = 31; ago >= 0; ago -= 1) {
    const index = 31 - ago
    history.push({
      date: addDays(today, -ago),
      subs: 618 + index * 4,
      views: 150000 + index * 900,
      videos: 86,
      savedAt: `${addDays(today, -ago)}T14:10:00.000Z`,
    })
  }

  const fresh = new Date(now.getTime() - 30 * 60 * 1000).toISOString()
  const videos = [
    makeVideo(
      {
        id: 'example0001',
        title: '예시 · 이번 주 숏츠',
        daysAgo: 1,
        durationSec: 42,
        views: 9000,
        likes: 410,
        comments: 36,
      },
      today,
      now,
    ),
    makeVideo(
      {
        id: 'example0002',
        title: '예시 · 함수 그래프',
        daysAgo: 2,
        durationSec: 754,
        views: 3000,
        likes: null,
        comments: 12,
      },
      today,
      now,
    ),
    makeVideo(
      {
        id: 'example0003',
        title: '예시 · 정확히 3분',
        daysAgo: 4,
        durationSec: 180,
        views: 1500,
        likes: 40,
        comments: 0,
      },
      today,
      now,
    ),
    makeVideo(
      {
        id: 'example0004',
        title: '예시 · 3분 넘긴 설명',
        daysAgo: 9,
        durationSec: 181,
        views: 2200,
        likes: 70,
        comments: 8,
      },
      today,
      now,
    ),
    makeVideo(
      {
        id: 'example0005',
        title: '예시 · 예전 영상',
        daysAgo: 20,
        durationSec: 900,
        views: 200000,
        likes: 3000,
        comments: 120,
      },
      today,
      now,
    ),
    makeVideo(
      {
        id: 'example0006',
        title: '예시 · 방금 올린 영상',
        publishedAt: fresh,
        durationSec: 600,
        views: 100,
        likes: 4,
        comments: null,
      },
      today,
      now,
    ),
  ]

  return {
    channel: {
      id: 'UCDEMO0000000000000000',
      title: '예시 채널',
      thumbnail: '',
      uploadsPlaylistId: 'UUDEMO0000000000000000',
      hiddenSubs: false,
      subs: 742,
      views: 150000 + 31 * 900,
      videos: 86,
    },
    history,
    videos,
  }
}
