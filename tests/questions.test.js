import { describe, expect, it, vi } from 'vitest'
import { buildExport, parseImport } from '../src/lib/history.js'
import { createStorage, memoryLocalStorage } from '../src/lib/storage.js'
import {
  DAILY_QUOTA,
  buildDemoQuestions,
  classifyComment,
  collectQuestionComments,
  commentWatchUrl,
  formatCandidateList,
  groupTopics,
  mapThread,
  mergeQuestionCache,
  parseQuestionBundle,
  presentQuestions,
  quotaExplanation,
  timestampSeconds,
  toExportQuestions,
} from '../src/lib/questions.js'

const CHANNEL = 'UC1234567890123456789012'
const NOW = new Date('2026-12-07T03:00:00.000Z')

function thread({ id, text, author = '홍길동', authorId = 'UCviewer00000000000000001', videoId = 'abcdefghijk', likes = 4, replies = [] }) {
  return {
    id: `thread-${id}`,
    snippet: {
      videoId,
      topLevelComment: {
        id,
        snippet: {
          textOriginal: text,
          authorDisplayName: author,
          authorChannelId: { value: authorId },
          likeCount: likes,
          publishedAt: '2026-12-07T01:00:00.000Z',
          videoId,
        },
      },
    },
    replies: { comments: replies },
  }
}

describe('질문 판별', () => {
  it('물음과 다음 영상 요청을 나누고 평범한 댓글은 뺀다', () => {
    expect(classifyComment('인수분해가 왜 이해가 안 돼요?')).toEqual({ question: true, request: false })
    expect(classifyComment('다음에 피타고라스 쇼츠 만들어 주세요')).toEqual({ question: true, request: true })
    expect(classifyComment('이 유형 부탁드려요')).toEqual({ question: false, request: true })
    expect(classifyComment('영상 잘 봤습니다')).toEqual({ question: false, request: false })
  })

  it('댓글 시각과 영상 초를 깊은 링크로 만든다', () => {
    expect(timestampSeconds('2:15 부분이요')).toBe(135)
    expect(timestampSeconds('1:02:03 부터')).toBe(3723)
    expect(timestampSeconds('3분 10초')).toBe(190)
    const item = mapThread(thread({ id: 'Ugcomment1', text: '왜 그래요? 2:15' }), CHANNEL)
    expect(item.timestampSec).toBe(135)
    expect(commentWatchUrl(item)).toBe('https://www.youtube.com/watch?v=abcdefghijk&lc=Ugcomment1&t=135s')
    expect(JSON.stringify(item)).not.toContain('홍길동')
  })

  it('채널 주인이 단 답글만 답변으로 치고, 주인 글은 모으지 않는다', () => {
    const open = mapThread(
      thread({
        id: 'Ugopen',
        text: '확률 무슨 뜻인가요?',
        replies: [{ snippet: { authorDisplayName: '다른사람', authorChannelId: { value: 'UCother0000000000000000001' }, textOriginal: '저도요' } }],
      }),
      CHANNEL,
    )
    expect(open.answered).toBe(false)
    const closed = mapThread(
      thread({
        id: 'Ugclosed',
        text: '어떻게 풀어요?',
        replies: [{ snippet: { authorDisplayName: '원장', authorChannelId: { value: CHANNEL }, textOriginal: '영상에서 다시 보여줄게요' } }],
      }),
      CHANNEL,
    )
    expect(closed.answered).toBe(true)
    expect(JSON.stringify(closed)).not.toContain('원장')
    const own = mapThread(thread({ id: 'Ugown', text: '궁금한 점 있나요?', authorId: CHANNEL, author: '모세수학' }), CHANNEL)
    expect(own).toBeNull()
  })

  it('소재는 댓글 수와 좋아요를 더해 순위를 매긴다', () => {
    const items = [
      { id: 'a', text: '인수분해가 왜 어려워요?', likeCount: 2 },
      { id: 'b', text: '인수분해 다음에 더 만들어 주세요', likeCount: 5 },
      { id: 'c', text: '이 그래프에서 함수 값이 맞나요?', likeCount: 1 },
      { id: 'd', text: '그래프가 궁금해요', likeCount: 1 },
    ]
    const topics = groupTopics(items)
    const factor = topics.find((topic) => topic.topic === '인수분해')
    const graph = topics.find((topic) => topic.topic === '그래프')
    expect(factor).toMatchObject({ count: 2, likes: 7, score: 9 })
    expect(graph.score).toBe(4)
    expect(topics[0].topic).toBe('인수분해')
    expect(topics.some((topic) => topic.topic === '미분')).toBe(false)
    const calculus = groupTopics([{ id: 'e', text: '미적분이 이해가 안 돼요', likeCount: 1 }])
    expect(calculus.map((topic) => topic.topic)).toEqual(['미적분'])
  })

  it('한도 안내와 캐시 합치기에 키와 이름이 없다', () => {
    expect(DAILY_QUOTA).toBe(10000)
    expect(quotaExplanation()).toContain('10,000')
    expect(quotaExplanation()).toContain('버튼을 누를 때만')
    const cache = {
      fetchedAt: '2026-12-07T01:00:00.000Z',
      units: 2,
      scanned: 10,
      items: [{ id: 'Ug1', text: '왜요?', videoId: 'abcdefghijk', videoTitle: '이차함수', likeCount: 1, answered: false, authorDisplayName: '홍길동' }],
      marks: { Ug1: { star: true, done: false } },
    }
    const exported = toExportQuestions(cache)
    expect(JSON.stringify(exported)).not.toContain('홍길동')
    expect(exported.marks.Ug1.star).toBe(true)
    const file = buildExport({ apiKey: 'SUPERSECRETKEY', channelId: CHANNEL, channelTitle: '모세수학' }, [], NOW, exported)
    expect(JSON.stringify(file)).not.toContain('SUPERSECRETKEY')
    expect(parseImport(file, CHANNEL)).toEqual([])
    const merged = mergeQuestionCache(
      { fetchedAt: '2026-12-06T00:00:00.000Z', items: [], marks: { Ug1: { star: false, done: true } } },
      parseQuestionBundle(file),
    )
    expect(merged.items[0].text).toBe('왜요?')
    expect(merged.marks.Ug1).toEqual({ star: true, done: true })
    const list = formatCandidateList(presentQuestions(merged).items, merged.marks)
    expect(list).toContain('왜요?')
    expect(list).toContain('lc=Ug1')
    expect(list).not.toContain('홍길동')
  })
})

describe('댓글 수집', () => {
  it('채널 댓글을 최대 두 페이지만 받고 알고 있는 영상 제목은 다시 묻지 않는다', async () => {
    const fetchImpl = vi.fn(async (input) => {
      const url = new URL(String(input))
      expect(url.pathname).toBe('/youtube/v3/commentThreads')
      expect(url.searchParams.get('part')).toBe('snippet,replies')
      expect(url.searchParams.get('order')).toBe('time')
      expect(url.searchParams.get('maxResults')).toBe('100')
      expect(url.searchParams.get('allThreadsRelatedToChannelId')).toBe(CHANNEL)
      const page = url.searchParams.get('pageToken')
      if (!page) {
        return {
          ok: true,
          json: async () => ({
            nextPageToken: 'next',
            items: [
              thread({ id: 'Ugkeep', text: '어떻게 인수분해해요?' }),
              thread({ id: 'Ugskip', text: '잘 봤습니다' }),
            ],
          }),
        }
      }
      return { ok: true, json: async () => ({ items: [thread({ id: 'Ugask', text: '다음에 확률 쇼츠 요청합니다', likes: 8 })] }) }
    })
    const snapshot = await collectQuestionComments({
      apiKey: 'test-key-not-real',
      channelId: CHANNEL,
      knownVideos: [{ id: 'abcdefghijk', title: '이차함수 <기초>' }],
      fetchImpl,
      now: NOW,
    })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(snapshot.units).toBe(2)
    expect(snapshot.scanned).toBe(3)
    expect(snapshot.items.map((item) => item.id)).toEqual(['Ugkeep', 'Ugask'])
    expect(snapshot.items[0].videoTitle).toBe('이차함수 <기초>')
    expect(JSON.stringify(snapshot)).not.toContain('test-key-not-real')
    expect(JSON.stringify(snapshot)).not.toContain('홍길동')
    const storage = createStorage(memoryLocalStorage())
    storage.saveQuestions(CHANNEL, { ...snapshot, marks: { Ugask: { star: true, done: false } }, items: snapshot.items.map((item) => ({ ...item, authorDisplayName: '홍길동' })) })
    expect(JSON.stringify(storage.loadQuestions(CHANNEL))).not.toContain('홍길동')
  })

  it('채널 댓글이 비어 있으면 최근 영상 몇 개만 본다', async () => {
    const seen = []
    const fetchImpl = vi.fn(async (input) => {
      const url = new URL(String(input))
      seen.push(url.pathname + '?' + url.searchParams.get('videoId') + url.searchParams.get('allThreadsRelatedToChannelId'))
      if (url.searchParams.get('allThreadsRelatedToChannelId')) return { ok: true, json: async () => ({ items: [] }) }
      return {
        ok: true,
        json: async () => ({ items: [thread({ id: `Ug${url.searchParams.get('videoId')}`, text: '이게 맞나요?', videoId: url.searchParams.get('videoId') })] }),
      }
    })
    const snapshot = await collectQuestionComments({
      apiKey: 'test-key-not-real',
      channelId: CHANNEL,
      knownVideos: [
        { id: 'abcdefghijk', title: '하나' },
        { id: 'bbcdefghijk', title: '둘' },
      ],
      fetchImpl,
      now: NOW,
    })
    expect(snapshot.mode).toBe('videos')
    expect(snapshot.units).toBe(3)
    expect(snapshot.items).toHaveLength(2)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('예시 댓글은 예시라고 적혀 있고 사람 이름은 없다', () => {
    const demo = buildDemoQuestions(NOW)
    expect(demo.units).toBe(0)
    expect(demo.items.every((item) => item.text.startsWith('예시 댓글'))).toBe(true)
    expect(JSON.stringify(demo)).not.toMatch(/홍|김|이씨/)
    const view = presentQuestions(demo, { filter: 'request' })
    expect(view.items).toHaveLength(1)
    expect(view.items[0].text).toContain('피타고라스')
  })
})
