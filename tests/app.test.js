import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { createStorage, memoryLocalStorage } from '../src/lib/storage.js'

const NOW = new Date('2026-12-07T03:00:00.000Z')
const ID = 'UC1234567890123456789012'
const KEY = 'test-key-not-real'

function json(data, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => data }
}

function channel(subs, extra = {}) {
  return {
    id: ID,
    snippet: {
      title: '모세수학',
      thumbnails: { default: { url: 'https://yt3.ggpht.com/a=s88' } },
    },
    statistics: {
      subscriberCount: String(subs),
      viewCount: '15000',
      videoCount: '12',
      hiddenSubscriberCount: false,
      ...extra,
    },
    contentDetails: { relatedPlaylists: { uploads: 'UU1234567890123456789012' } },
  }
}

function videoItem() {
  return {
    id: 'abcdefghijk',
    snippet: {
      title: '이차함수 <기초>',
      publishedAt: '2026-12-05T03:00:00.000Z',
      thumbnails: { medium: { url: 'https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg' } },
    },
    statistics: { viewCount: '4800', likeCount: '32', commentCount: '4' },
    contentDetails: { duration: 'PT4M10S' },
  }
}

function mockFetch(subs = 320, history = { version: 1, channelId: null, snapshots: [] }) {
  return vi.fn(async (input) => {
    const url = String(input)
    if (url.includes('history.json')) return json(history)
    if (url.includes('/playlistItems')) {
      return json({ items: [{ contentDetails: { videoId: 'abcdefghijk' } }] })
    }
    if (url.includes('/videos')) {
      if (!url.includes('statistics')) {
        return json({ items: [{ snippet: { channelId: ID } }] })
      }
      return json({ items: [videoItem()] })
    }
    if (url.includes('/channels')) return json({ items: [channel(subs)] })
    if (url.includes('/search')) return json({ items: [{ id: { channelId: ID } }] })
    throw new Error(url.split('key=')[0])
  })
}

function boot(fetchImpl, storage = createStorage(memoryLocalStorage()), extra = {}) {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const app = createApp(root, {
    storage,
    fetchImpl,
    now: () => NOW,
    historyUrl: 'https://example.test/data/history.json',
    ...extra,
  })
  return { root, app, storage }
}

describe('앱 흐름', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    location.hash = ''
  })

  it('처음에는 키 안내만 보여주고 숫자를 만들지 않는다', () => {
    const { root } = boot(vi.fn())
    expect(root.textContent).toContain('API 키 받는 방법')
    expect(root.textContent).toContain('YouTube Data API v3')
    expect(root.textContent).toContain('예시 데이터로 둘러보기')
    expect(root.querySelector('[data-testid="subs"]')).toBeNull()
    expect(root.textContent).not.toMatch(/1,000명까지 \d/)
  })

  it('모의 API로 연결하면 계기판에 그 숫자를 보여 주고 키는 화면에 남기지 않는다', async () => {
    const fetchImpl = mockFetch(320)
    const { root, app, storage } = boot(fetchImpl)
    root.querySelector('input[name="apiKey"]').value = KEY
    root.querySelector('input[name="channel"]').value = '@examplehandle'
    root.querySelector('form[data-form="connect"]').requestSubmit()
    await app.whenIdle()

    expect(root.textContent).toContain('이 채널이 맞나요?')
    expect(root.textContent).toContain('지금 구독자 320명')
    expect(root.innerHTML).not.toContain(KEY)

    root.querySelector('[data-action="confirm-channel"]').click()
    await app.whenIdle()

    expect(root.querySelector('[data-testid="subs"]').textContent).toBe('320')
    expect(root.querySelector('[data-testid="remain"]').textContent).toBe('1,000명까지 680명')
    expect(root.textContent).toContain('총 조회수')
    expect(root.textContent).toContain('15,000')
    expect(root.textContent).toContain('아직 계산하지 않아요')
    expect(root.textContent).toContain('기록 없음')
    expect(root.textContent).toContain('이차함수 <기초>')
    expect(root.querySelector('[onerror]')).toBeNull()
    expect(root.textContent).not.toContain('예시 데이터')
    expect(root.innerHTML).not.toContain(KEY)
    expect(storage.loadSettings().apiKey).toBe(KEY)
    expect(storage.loadHistory(ID).find((item) => item.date === '2026-12-07').subs).toBe(320)

    root.querySelector('[data-nav="videos"]').click()
    expect(root.textContent).toContain('롱폼')
    expect(root.textContent).toContain('이번 주 상위')
    expect(root.textContent).toContain('하루 평균')
    const link = root.querySelector('a.video')
    expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=abcdefghijk')
  })

  it('이전 기록이 있으면 변화와 예상일을 계산한다', async () => {
    const storage = createStorage(memoryLocalStorage())
    storage.saveSettings({
      apiKey: KEY,
      channelId: ID,
      channelTitle: '모세수학',
      uploadsPlaylistId: 'UU1234567890123456789012',
      channelQuery: '@examplehandle',
    })
    storage.saveHistory(ID, [
      { date: '2026-12-01', subs: 290, views: 1000, videos: 10, savedAt: '2026-12-01T12:00:00.000Z' },
      { date: '2026-11-30', subs: 280, views: 900, videos: 10, savedAt: '2026-11-30T12:00:00.000Z' },
      { date: '2026-12-06', subs: 300, views: 14000, videos: 12, savedAt: '2026-12-06T12:00:00.000Z' },
    ])
    const remote = {
      version: 1,
      channelId: ID,
      snapshots: [
        { date: '2026-12-01', subs: 50, views: 1, videos: 1, savedAt: '2026-12-01T01:00:00.000Z' },
        { date: '2026-11-20', subs: 40, views: 1, videos: 1, savedAt: '2026-11-20T01:00:00.000Z' },
      ],
    }
    const { root, app } = boot(mockFetch(320, remote), storage)
    await app.whenIdle()
    expect(root.textContent).toContain('+20명')
    expect(root.textContent).not.toContain('아직 계산하지 않아요')
    expect(root.textContent).toContain('하루 평균')
    root.querySelector('[data-nav="history"]').click()
    expect(root.textContent).toContain('2026년 11월 20일')
    expect(root.textContent).toContain('290명')
    expect(root.textContent).not.toContain('50명')

    const blobs = []
    const original = URL.createObjectURL
    URL.createObjectURL = (blob) => {
      blobs.push(blob)
      return 'blob:test'
    }
    root.querySelector('[data-action="export"]').click()
    const exported = JSON.parse(await blobs[0].text())
    expect(JSON.stringify(exported)).not.toContain(KEY)
    expect(exported.snapshots.some((item) => item.date === '2026-11-20')).toBe(true)
    URL.createObjectURL = original

    const file = new File(
      [
        JSON.stringify({
          version: 1,
          channelId: ID,
          snapshots: [{ date: '2026-10-01', subs: 10, views: 10, videos: 1, savedAt: '2026-10-01T00:00:00.000Z' }],
        }),
      ],
      'history.json',
      { type: 'application/json' },
    )
    const input = root.querySelector('#import-file')
    Object.defineProperty(input, 'files', { value: [file] })
    input.dispatchEvent(new Event('change', { bubbles: true }))
    await app.whenIdle()
    expect(root.textContent).toContain('1일치 기록을 가져와 합쳤습니다.')
    expect(root.textContent).toContain('2026년 10월 1일')
  })

  it('100명 단위를 넘으면 축하하고 같은 기록으로는 다시 하지 않는다', async () => {
    const storage = createStorage(memoryLocalStorage())
    storage.saveSettings({
      apiKey: KEY,
      channelId: ID,
      channelTitle: '모세수학',
      uploadsPlaylistId: 'UU1234567890123456789012',
      channelQuery: '@examplehandle',
    })
    storage.saveHistory(ID, [{ date: '2026-12-06', subs: 90, views: 100, videos: 2, savedAt: '2026-12-06T00:00:00.000Z' }])
    const { root, app } = boot(mockFetch(120), storage)
    await app.whenIdle()
    expect(root.textContent).toContain('100명 달성')
    expect(root.textContent).toContain('1,000명까지 880명 남았어요.')
    root.querySelector('[data-action="dismiss-celebration"]').click()
    expect(root.textContent).not.toContain('100명 달성')
    root.querySelector('[data-action="refresh"]').click()
    await app.whenIdle()
    expect(root.textContent).not.toContain('100명 달성')
    expect(storage.loadCelebrated(ID)).toContain(100)
  })

  it('불러오기에 실패하면 마지막 기록이라고 밝힌다', async () => {
    const storage = createStorage(memoryLocalStorage())
    storage.saveSettings({
      apiKey: KEY,
      channelId: ID,
      channelTitle: '모세수학',
      uploadsPlaylistId: 'UU1234567890123456789012',
      channelQuery: '@examplehandle',
    })
    storage.saveHistory(ID, [{ date: '2026-12-06', subs: 300, views: 10, videos: 2, savedAt: '2026-12-06T00:00:00.000Z' }])
    const fetchImpl = vi.fn(async (input) => {
      if (String(input).includes('history.json')) return json({ snapshots: [] })
      throw new Error('offline')
    })
    const { root, app } = boot(fetchImpl, storage)
    await app.whenIdle()
    expect(root.textContent).toContain('인터넷 연결을 확인해 주세요.')
    expect(root.textContent).toContain('2026년 12월 6일 기록입니다')
    expect(root.querySelector('[data-testid="subs"]').textContent).toBe('300')
  })

  it('예시 데이터는 배너를 붙이고 저장하거나 API를 호출하지 않는다', async () => {
    const fetchImpl = vi.fn()
    const storage = createStorage(memoryLocalStorage())
    const { root, app } = boot(fetchImpl, storage, { demo: true })
    expect(root.querySelector('.demo-banner').textContent).toContain('예시 데이터')
    expect(root.textContent).toContain('실제 채널이 아니에요')
    expect(root.textContent).toContain('1,000명까지 258명')
    expect(root.textContent).toContain('2027년 2월 10일')
    expect(root.textContent).toContain('+4명')
    expect(root.textContent).toContain('예시 · 이번 주 숏츠')
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(storage.loadSettings()).toBeNull()
    expect(storage.loadHistory(ID)).toEqual([])

    root.querySelector('[data-nav="videos"]').click()
    expect(root.textContent).toContain('숏츠')
    expect(root.textContent).toContain('롱폼')
    expect(root.textContent).not.toContain('이번 주에 올라온 영상이 없어요')
    expect(root.textContent).toContain('이번 주 상위')
    root.querySelector('[data-action="video-demo"]').click()
    expect(root.textContent).toContain('예시 데이터라 유튜브로 열지 않아요.')

    root.querySelector('[data-nav="history"]').click()
    expect(root.querySelector('[data-action="export"]').disabled).toBe(true)
    expect(root.textContent).toContain('예시 데이터는 내보내거나 가져올 수 없어요.')

    root.querySelector('[data-nav="questions"]').click()
    expect(root.querySelector('[data-nav="questions"]').textContent).toContain('질문')
    expect(root.textContent).toContain('아래 댓글은 예시입니다')
    expect(root.textContent).toContain('예시 댓글')
    expect(root.textContent).toContain('미답변')
    expect(root.textContent).toContain('⭐ 쇼츠 후보')
    expect(root.textContent).toContain('✅ 처리함')
    expect(root.textContent).toContain('10,000')
    expect(fetchImpl).not.toHaveBeenCalled()
    root.querySelector('[data-action="refresh-questions"]').click()
    expect(root.textContent).toContain('예시 댓글은 다시 받지 않아요')
    expect(fetchImpl).not.toHaveBeenCalled()

    root.querySelector('[data-nav="settings"]').click()
    root.querySelector('[data-action="exit-demo"]').click()
    await app.whenIdle()
    expect(root.textContent).toContain('API 키 받는 방법')
    expect(root.textContent).not.toContain('742')
  })

  it('질문 탭은 버튼을 누를 때만 댓글을 받고 작성자 이름은 저장하지 않는다', async () => {
    const storage = createStorage(memoryLocalStorage())
    storage.saveSettings({
      apiKey: KEY,
      channelId: ID,
      channelTitle: '모세수학',
      uploadsPlaylistId: 'UU1234567890123456789012',
      channelQuery: '@examplehandle',
    })
    const fetchImpl = vi.fn(async (input) => {
      const url = String(input)
      if (url.includes('commentThreads')) {
        return json({
          items: [
            {
              snippet: {
                videoId: 'abcdefghijk',
                topLevelComment: {
                  id: 'Ugcomment1',
                  snippet: {
                    textOriginal: '인수분해가 왜 이해가 안 돼요? 2:15',
                    authorDisplayName: '홍길동',
                    authorChannelId: { value: 'UCviewer00000000000000001' },
                    likeCount: 4,
                    publishedAt: '2026-12-06T01:00:00.000Z',
                    videoId: 'abcdefghijk',
                  },
                },
              },
              replies: { comments: [] },
            },
            {
              snippet: {
                videoId: 'abcdefghijk',
                topLevelComment: {
                  id: 'Ugcomment2',
                  snippet: {
                    textOriginal: '잘 보고 갑니다',
                    authorDisplayName: '김시청',
                    authorChannelId: { value: 'UCviewer00000000000000002' },
                    likeCount: 1,
                    publishedAt: '2026-12-06T02:00:00.000Z',
                    videoId: 'abcdefghijk',
                  },
                },
              },
            },
          ],
        })
      }
      return mockFetch(320)(input)
    })
    const { root, app } = boot(fetchImpl, storage)
    await app.whenIdle()
    expect(fetchImpl.mock.calls.some((call) => String(call[0]).includes('commentThreads'))).toBe(false)

    root.querySelector('[data-nav="questions"]').click()
    expect(root.textContent).toContain('아직 이 기기에 모은 댓글이 없어요')
    expect(fetchImpl.mock.calls.some((call) => String(call[0]).includes('commentThreads'))).toBe(false)

    root.querySelector('[data-action="refresh"]').click()
    await app.whenIdle()
    expect(fetchImpl.mock.calls.some((call) => String(call[0]).includes('commentThreads'))).toBe(false)

    root.querySelector('[data-action="refresh-questions"]').click()
    await app.whenIdle()
    expect(root.textContent).toContain('인수분해가 왜')
    expect(root.textContent).toContain('미답변')
    expect(root.textContent).toContain('이번에 약 1유닛')
    expect(root.textContent).not.toContain('홍길동')
    expect(root.textContent).not.toContain('김시청')
    expect(root.textContent).not.toContain('잘 보고 갑니다')
    expect(root.innerHTML).not.toContain(KEY)
    const link = root.querySelector('.q-meta a')
    expect(link.getAttribute('href')).toContain('watch?v=abcdefghijk')
    expect(link.getAttribute('href')).toContain('lc=Ugcomment1')
    expect(link.getAttribute('href')).toContain('t=135s')
    expect(JSON.stringify(storage.loadQuestions(ID))).not.toContain('홍길동')
    expect(storage.loadQuestions(ID).units).toBe(1)

    root.querySelector('[data-action="toggle-star"]').click()
    root.querySelector('[data-action="questions-pane"][data-pane="topics"]').click()
    expect(root.textContent).toContain('인수분해')
    expect(root.textContent).toContain('점수')
    root.querySelector('[data-action="toggle-done"]').click()
    expect(storage.loadQuestions(ID).marks.Ugcomment1).toEqual({ star: true, done: true })
    const clips = []
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (text) => {
      clips.push(text)
    })
    root.querySelector('[data-action="copy-candidates"]').click()
    await app.whenIdle()
    expect(clips[0]).toContain('인수분해가 왜')
    expect(clips[0]).not.toContain('홍길동')
    expect(clips[0]).not.toContain(KEY)

    root.querySelector('[data-nav="history"]').click()
    const blobs = []
    const original = URL.createObjectURL
    URL.createObjectURL = (blob) => {
      blobs.push(blob)
      return 'blob:questions'
    }
    root.querySelector('[data-action="export"]').click()
    const exported = JSON.parse(await blobs[0].text())
    expect(exported.questions.items[0].text).toContain('인수분해')
    expect(exported.questions.marks.Ugcomment1.star).toBe(true)
    expect(JSON.stringify(exported)).not.toContain(KEY)
    expect(JSON.stringify(exported)).not.toContain('홍길동')
    URL.createObjectURL = original

    root.querySelector('[data-nav="questions"]').click()
    expect(root.querySelector('[data-nav="questions"][aria-current="page"]')).not.toBeNull()
  })
})
