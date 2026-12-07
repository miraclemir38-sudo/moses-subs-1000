import { describe, expect, it } from 'vitest'
import { mapApiError, resolveChannel } from '../src/lib/api.js'
import { subscriberChartSvg } from '../src/lib/chart.js'
import { buildHistoryDocument, fetchTodaySnapshot } from '../src/lib/daily.js'
import { addDays, daysBetween, seoulDate } from '../src/lib/format.js'
import {
  buildExport,
  estimateGoal,
  mergeSnapshots,
  parseImport,
  periodChange,
  upsertSnapshot,
} from '../src/lib/history.js'
import { crossedMilestones } from '../src/lib/milestones.js'
import { isShort, parseChannelInput, parseIsoDuration, safeImageUrl } from '../src/lib/parse.js'
import { pickTrending, videosThisWeek, viewsPerDay } from '../src/lib/videos.js'
import { buildDemo } from '../src/demo.js'

const NOW = new Date('2026-12-07T03:00:00.000Z')
const TODAY = '2026-12-07'
const ID = 'UC1234567890123456789012'

describe('날짜', () => {
  it('한국 시간 자정을 하루로 자른다', () => {
    expect(seoulDate(new Date('2026-12-07T14:59:00.000Z'))).toBe('2026-12-07')
    expect(seoulDate(new Date('2026-12-07T15:30:00.000Z'))).toBe('2026-12-08')
    expect(addDays('2026-12-07', -7)).toBe('2026-11-30')
    expect(daysBetween('2026-11-30', '2026-12-07')).toBe(7)
  })
})

describe('채널 입력', () => {
  it('핸들, 채널 ID, 영상 주소를 구분한다', () => {
    expect(parseChannelInput('@Example.Handle')).toEqual({ type: 'handle', handle: 'Example.Handle' })
    expect(parseChannelInput('https://www.youtube.com/@Example.Handle/videos').type).toBe('handle')
    expect(parseChannelInput('https://m.youtube.com/channel/UC1234567890123456789012')).toEqual({
      type: 'channelId',
      channelId: ID,
    })
    expect(parseChannelInput(ID).type).toBe('channelId')
    expect(parseChannelInput('https://youtu.be/abcdefghijk?t=12')).toEqual({ type: 'videoId', videoId: 'abcdefghijk' })
    expect(parseChannelInput('https://www.youtube.com/watch?v=abcdefghijk&t=3s').videoId).toBe('abcdefghijk')
    expect(parseChannelInput('https://www.youtube.com/shorts/abcdefghijk').type).toBe('videoId')
    expect(parseChannelInput('https://www.youtube.com/live/abcdefghijk').type).toBe('videoId')
    expect(parseChannelInput('https://www.youtube.com/embed/abcdefghijk').type).toBe('videoId')
    expect(parseChannelInput('https://www.youtube.com/c/CustomName')).toEqual({ type: 'custom', name: 'CustomName' })
    expect(parseChannelInput('https://www.youtube.com/user/SomeUser').type).toBe('user')
    expect(parseChannelInput('   ').type).toBe('empty')
  })

  it('영상 길이가 180초 이하면 숏츠다', () => {
    expect(parseIsoDuration('PT59S')).toBe(59)
    expect(parseIsoDuration('PT3M')).toBe(180)
    expect(parseIsoDuration('PT3M1S')).toBe(181)
    expect(parseIsoDuration('PT1H2M3S')).toBe(3723)
    expect(parseIsoDuration('nope')).toBeNull()
    expect(isShort(180)).toBe(true)
    expect(isShort(181)).toBe(false)
    expect(isShort(0)).toBe(false)
  })

  it('썸네일 주소는 유튜브 이미지만 허용한다', () => {
    expect(safeImageUrl('https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg')).toContain('i.ytimg.com')
    expect(safeImageUrl('javascript:alert(1)')).toBe('')
    expect(safeImageUrl('https://example.com/a.jpg')).toBe('')
  })
})

describe('기록', () => {
  it('같은 날은 나중 기록이 이긴다', () => {
    const once = upsertSnapshot([], { date: TODAY, subs: 10, views: 1, videos: 1, savedAt: '2026-12-07T01:00:00.000Z' })
    const twice = upsertSnapshot(once, { date: TODAY, subs: 12, views: 2, videos: 1, savedAt: '2026-12-07T05:00:00.000Z' })
    expect(twice).toHaveLength(1)
    expect(twice[0].subs).toBe(12)
  })

  it('가져온 기록은 날짜별로 합치고 키는 받지 않는다', () => {
    const merged = mergeSnapshots(
      [{ date: '2026-12-01', subs: 110, views: 1, videos: 1, savedAt: '2026-12-01T12:00:00.000Z' }],
      [
        { date: '2026-12-01', subs: 50, views: 1, videos: 1, savedAt: '2026-12-01T01:00:00.000Z' },
        { date: '2026-11-20', subs: 40, views: 1, videos: 1, savedAt: '2026-11-20T01:00:00.000Z' },
      ],
    )
    expect(merged.map((item) => item.subs)).toEqual([40, 110])
  })

  it('예시 파일과 다른 채널은 거절한다', () => {
    expect(() => parseImport({ demo: true, snapshots: [{ date: TODAY, subs: 1, views: 1 }] }, ID)).toThrow(/예시/)
    expect(() =>
      parseImport({ channelId: 'UCxxxxxxxxxxxxxxxxxxxxxx', snapshots: [{ date: TODAY, subs: 1, views: 1, videos: 1 }] }, ID),
    ).toThrow(/다른 채널/)
  })

  it('어제, 7일, 30일 변화가 없으면 없다고 한다', () => {
    const history = [{ date: TODAY, subs: 320, views: 1, videos: 1, savedAt: '2026-12-07T03:00:00.000Z' }]
    expect(periodChange(history, TODAY, 1, 320).status).toBe('missing')
    expect(periodChange(history, TODAY, 7, 320).status).toBe('missing')
    expect(periodChange(history, TODAY, 30, 320).status).toBe('missing')
    const withYesterday = [
      { date: '2026-12-06', subs: 300, views: 1, videos: 1 },
      ...history,
    ]
    expect(periodChange(withYesterday, TODAY, 1, 320)).toMatchObject({ status: 'ok', delta: 20, exact: true })
  })

  it('기록이 부족하거나 늘지 않으면 예상일을 숨긴다', () => {
    expect(estimateGoal([{ date: TODAY, subs: 10, views: 1, videos: 1 }], 10, TODAY).status).toBe('not-enough')
    const twoDays = [
      { date: '2026-12-06', subs: 10, views: 1, videos: 1 },
      { date: TODAY, subs: 12, views: 1, videos: 1 },
    ]
    expect(estimateGoal(twoDays, 12, TODAY).status).toBe('not-enough')
    const flat = [
      { date: '2026-12-01', subs: 10, views: 1, videos: 1 },
      { date: TODAY, subs: 10, views: 1, videos: 1 },
    ]
    expect(estimateGoal(flat, 10, TODAY).status).toBe('no-growth')
    const growing = [
      { date: '2026-12-01', subs: 100, views: 1, videos: 1 },
      { date: TODAY, subs: 130, views: 1, videos: 1 },
    ]
    const estimate = estimateGoal(growing, 130, TODAY)
    expect(estimate).toMatchObject({ status: 'ok', rate: 5 })
    expect(estimate.date > TODAY).toBe(true)
    expect(estimateGoal([{ date: '2026-11-01', subs: 1000, views: 1, videos: 1 }], 1000, TODAY).status).toBe('reached')
  })

  it('내보내기에는 API 키가 없다', () => {
    const file = buildExport(
      { apiKey: 'SUPERSECRETKEY', channelId: ID, channelTitle: '모세수학' },
      [{ date: TODAY, subs: 10, views: 1, videos: 1 }],
      NOW,
    )
    expect(JSON.stringify(file)).not.toContain('SUPERSECRETKEY')
    expect(file.channelId).toBe(ID)
    expect(file.snapshots).toHaveLength(1)
  })
})

describe('마일스톤과 영상', () => {
  it('처음 연 날에는 축하하지 않고, 100명 단위를 넘을 때만 축하한다', () => {
    expect(crossedMilestones(null, 450)).toEqual([])
    expect(crossedMilestones(90, 110)).toEqual([100])
    expect(crossedMilestones(90, 250)).toEqual([100, 200])
    expect(crossedMilestones(990, 1005)).toEqual([1000])
    expect(crossedMilestones(150, 180)).toEqual([])
  })

  it('요즘 영상은 최근 14일 안에서 하루 평균이 가장 높은 영상이다', () => {
    const videos = [
      { id: 'a', publishedAt: '2026-11-17T03:00:00.000Z', views: 200000, viewsPerDay: viewsPerDay(200000, '2026-11-17T03:00:00.000Z', NOW) },
      { id: 'b', publishedAt: '2026-12-05T03:00:00.000Z', views: 8000, viewsPerDay: viewsPerDay(8000, '2026-12-05T03:00:00.000Z', NOW) },
    ]
    expect(pickTrending(videos, NOW).video.id).toBe('b')
    expect(videosThisWeek([{ id: 'b', publishedAt: '2026-12-05T03:00:00.000Z', views: 10 }], NOW)).toHaveLength(1)
    expect(viewsPerDay(10, new Date(NOW.getTime() - 10 * 60 * 1000).toISOString(), NOW)).toBeNull()
  })

  it('예시 데이터는 배너용 숫자이고 예전 영상보다 최근 영상을 고른다', () => {
    const demo = buildDemo(NOW)
    expect(demo.channel.title).toBe('예시 채널')
    expect(demo.history.at(-1).subs).toBe(742)
    expect(pickTrending(demo.videos, NOW).video.title).toBe('예시 · 이번 주 숏츠')
  })
})

describe('API 오류', () => {
  it('오류 문구에 키를 되돌려 보내지 않는다', async () => {
    const key = 'SUPERSECRETKEY'
    const fetchImpl = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: `bad ${key}`, errors: [{ reason: 'keyInvalid' }] } }),
    })
    await expect(resolveChannel(key, '@examplehandle', fetchImpl)).rejects.toThrow(/API 키가 올바르지 않아요/)
    try {
      await resolveChannel(key, '@examplehandle', fetchImpl)
    } catch (error) {
      expect(error.message).not.toContain(key)
    }
    expect(mapApiError(403, 'quotaExceeded')).toMatch(/한도/)
  })

  it('네트워크가 끊기면 주소와 키를 숨긴다', async () => {
    const key = 'SUPERSECRETKEY'
    const fetchImpl = async () => {
      throw new Error(`connect failed key=${key}`)
    }
    await expect(resolveChannel(key, 'https://youtu.be/abcdefghijk', fetchImpl)).rejects.toThrow(/인터넷 연결/)
  })

  it('영상 주소에서 채널을 찾고, 예전 주소는 검색을 쓴다', async () => {
    const calls = []
    const fetchImpl = async (input) => {
      const url = String(input)
      calls.push(url)
      if (url.includes('/videos?')) {
        return { ok: true, status: 200, json: async () => ({ items: [{ snippet: { channelId: ID } }] }) }
      }
      if (url.includes('/search?')) {
        return { ok: true, status: 200, json: async () => ({ items: [{ id: { channelId: ID } }] }) }
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              id: ID,
              snippet: { title: '모세수학' },
              statistics: { subscriberCount: '10', viewCount: '20', videoCount: '3', hiddenSubscriberCount: false },
              contentDetails: { relatedPlaylists: { uploads: 'UU1234567890123456789012' } },
            },
          ],
        }),
      }
    }
    const fromVideo = await resolveChannel('k', 'https://youtu.be/abcdefghijk', fetchImpl)
    expect(fromVideo.id).toBe(ID)
    expect(fromVideo.subs).toBe(10)
    calls.length = 0
    await resolveChannel('k', 'https://www.youtube.com/c/CustomName', fetchImpl)
    expect(calls.some((url) => url.includes('/search?'))).toBe(true)
  })
})

describe('일일 기록 스크립트 로직', () => {
  it('오늘 스냅샷을 문서에 합친다', async () => {
    const fetchImpl = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: ID,
            snippet: { title: '모세수학' },
            statistics: { subscriberCount: '321', viewCount: '4000', videoCount: '9', hiddenSubscriberCount: false },
          },
        ],
      }),
    })
    const result = await fetchTodaySnapshot({ apiKey: 'k', channelId: ID, fetchImpl, now: NOW })
    expect(result.snapshot).toMatchObject({ date: TODAY, subs: 321, views: 4000, videos: 9 })
    const doc = buildHistoryDocument({ snapshots: [] }, result.snapshot, ID, NOW.toISOString())
    expect(JSON.stringify(doc)).not.toContain('apiKey')
    expect(doc.snapshots).toHaveLength(1)
  })

  it('구독자 수가 비공개면 기록을 건너뛴다', async () => {
    const fetchImpl = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            id: ID,
            statistics: { hiddenSubscriberCount: true, viewCount: '4', videoCount: '1' },
            snippet: { title: '모세수학' },
          },
        ],
      }),
    })
    const result = await fetchTodaySnapshot({ apiKey: 'k', channelId: ID, fetchImpl, now: NOW })
    expect(result.skipped).toBe(true)
  })
})

describe('차트', () => {
  it('점이 둘이면 선을 그린다', () => {
    const svg = subscriberChartSvg([
      { date: '2026-12-01', subs: 10, views: 1, videos: 1 },
      { date: TODAY, subs: 12, views: 1, videos: 1 },
    ])
    expect(svg).toContain('<polyline')
    expect(svg).toContain('구독자 수 변화')
    expect(subscriberChartSvg([])).toBe('')
  })
})
