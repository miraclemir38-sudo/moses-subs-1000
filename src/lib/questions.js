import { fetchCommentThreadsPage, fetchVideoTitles } from './api.js'
import { youtubeWatchUrl } from './parse.js'

export const DAILY_QUOTA = 10000
export const CHANNEL_PAGE_LIMIT = 2
export const FALLBACK_VIDEO_LIMIT = 5
export const PAGE_SIZE = 100
export const UNITS_PER_CALL = 1

export const MATH_TOPICS = [
  '이차방정식',
  '근의 공식',
  '최대공약수',
  '최소공배수',
  '경우의 수',
  '표준편차',
  '정규분포',
  '삼각함수',
  '소인수분해',
  '인수분해',
  '피타고라스',
  '이차함수',
  '일차함수',
  '미적분',
  '닮음비',
  '판별식',
  '제곱근',
  '절댓값',
  '무리수',
  '유리수',
  '방정식',
  '부등식',
  '삼각비',
  '원순열',
  '확률',
  '함수',
  '미분',
  '적분',
  '극한',
  '수열',
  '급수',
  '벡터',
  '행렬',
  '통계',
  '순열',
  '조합',
  '도형',
  '삼각형',
  '합동',
  '닮음',
  '원주',
  '넓이',
  '부피',
  '좌표',
  '그래프',
  '비례',
  '분수',
  '소수',
  '약수',
  '배수',
  '평행',
  '집합',
  '명제',
  '평균',
  '분산',
  '로그',
  '지수',
  '정수',
  '연립',
]

const QUESTION_PATTERNS = [
  /[?？]/,
  /왜/,
  /어떻게/,
  /무슨/,
  /모르겠/,
  /이해가\s*안/,
  /질문/,
  /궁금/,
  /알려주/,
  /무슨\s*뜻/,
  /맞나요/,
  /다음에/,
  /만들어\s*주/,
  /요청/,
]

const REQUEST_PATTERNS = [
  /다음에/,
  /다음\s*(영상|쇼츠|편|강의|문제)/,
  /만들어\s*주/,
  /요청/,
  /부탁/,
  /찍어\s*주/,
  /올려\s*주/,
  /다뤄\s*주/,
  /풀어\s*주/,
]

const STOP_WORDS = new Set([
  '예시',
  '댓글',
  '부분',
  '영상',
  '쇼츠',
  '강의',
  '다음',
  '다음에',
  '이번',
  '오늘',
  '내일',
  '어제',
  '여기',
  '거기',
  '저희',
  '우리',
  '선생님',
  '원장님',
  '질문',
  '궁금',
  '알려주',
  '모르겠',
  '어떻게',
  '무슨',
  '맞나요',
  '요청',
  '부탁',
  '주세요',
  '해주세요',
  '만들어',
  '이해가',
  '안돼요',
  '진짜',
  '너무',
  '그냥',
  '그리고',
  '그런데',
  '근데',
  '이거',
  '저거',
  '그게',
  '좋아요',
  '구독',
  '감사',
  '감사합니다',
  '최고',
  '대박',
  '정도',
  '때문',
  '같아요',
  '같아',
  '입니다',
  '습니다',
  '합니다',
  '하는',
  '해서',
  '인데',
  '근데',
  '제가',
  '저는',
  '이게',
  '왜요',
])

export function quotaExplanation() {
  const maxUnits = CHANNEL_PAGE_LIMIT + FALLBACK_VIDEO_LIMIT + 1
  return `댓글은 이 버튼을 누를 때만 받습니다. 채널 댓글 스레드는 최신 ${PAGE_SIZE}개씩 최대 ${CHANNEL_PAGE_LIMIT}페이지이고, 페이지마다 약 ${UNITS_PER_CALL}유닛입니다. 채널 댓글이 없으면 최근 영상 ${FALLBACK_VIDEO_LIMIT}개를 한 페이지씩 봅니다. 제목을 모르면 영상 조회 ${UNITS_PER_CALL}유닛이 더해집니다. 보통 2–3유닛, 최대 약 ${maxUnits}유닛입니다. 하루 무료 한도는 ${DAILY_QUOTA.toLocaleString('ko-KR')}유닛입니다.`
}

export function classifyComment(text) {
  const value = String(text || '')
  return {
    question: QUESTION_PATTERNS.some((pattern) => pattern.test(value)),
    request: REQUEST_PATTERNS.some((pattern) => pattern.test(value)),
  }
}

export function timestampSeconds(text) {
  const value = String(text || '')
  const hms = value.match(/(?:^|[^\d])(\d{1,2}):(\d{2}):(\d{2})(?:[^\d]|$)/)
  if (hms) return Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3])
  const clock = value.match(/(?:^|[^\d])(\d{1,2}):(\d{2})(?:[^\d]|$)/)
  if (clock) {
    const minutes = Number(clock[1])
    const seconds = Number(clock[2])
    if (seconds < 60 && minutes < 180) return minutes * 60 + seconds
  }
  const korean = value.match(/(\d{1,3})\s*분(?:\s*(\d{1,2})\s*초)?/)
  if (korean) return Number(korean[1]) * 60 + Number(korean[2] || 0)
  return null
}

function authorChannelId(snippet) {
  const id = snippet?.authorChannelId
  if (!id) return ''
  if (typeof id === 'string') return id
  return typeof id.value === 'string' ? id.value : ''
}

function plainText(snippet) {
  const raw = snippet?.textOriginal || snippet?.textDisplay || ''
  return String(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function mapThread(thread, channelId) {
  const top = thread?.snippet?.topLevelComment
  const snippet = top?.snippet
  if (!snippet) return null
  if (authorChannelId(snippet) && authorChannelId(snippet) === channelId) return null
  const text = plainText(snippet).slice(0, 600)
  if (!text) return null
  const kind = classifyComment(text)
  if (!kind.question && !kind.request) return null
  const replies = Array.isArray(thread.replies?.comments) ? thread.replies.comments : []
  const answered = replies.some((reply) => authorChannelId(reply?.snippet) === channelId)
  const like = Number(snippet.likeCount)
  const id = String(top.id || thread.id || '').trim().slice(0, 80)
  if (!id) return null
  return {
    id,
    videoId: String(snippet.videoId || thread.snippet?.videoId || '').slice(0, 20),
    videoTitle: '',
    text,
    publishedAt: typeof snippet.publishedAt === 'string' ? snippet.publishedAt.slice(0, 40) : '',
    likeCount: Number.isFinite(like) && like >= 0 ? Math.round(like) : 0,
    answered,
    timestampSec: timestampSeconds(text),
  }
}

export function normalizeQuestionItems(list) {
  if (!Array.isArray(list)) return []
  const out = []
  const seen = new Set()
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const id = String(item.id || '').trim().slice(0, 80)
    const text = String(item.text || '').trim().slice(0, 600)
    if (!id || !text || seen.has(id)) continue
    seen.add(id)
    const like = Number(item.likeCount)
    const stamp = Number(item.timestampSec)
    out.push({
      id,
      videoId: String(item.videoId || '').slice(0, 20),
      videoTitle: String(item.videoTitle || '').replace(/\s+/g, ' ').trim().slice(0, 140),
      text,
      publishedAt: typeof item.publishedAt === 'string' ? item.publishedAt.slice(0, 40) : '',
      likeCount: Number.isFinite(like) && like >= 0 ? Math.round(like) : 0,
      answered: item.answered === true,
      timestampSec: Number.isFinite(stamp) && stamp > 0 ? Math.round(stamp) : null,
    })
  }
  return out.slice(0, 300)
}

export function normalizeMarks(marks) {
  if (!marks || typeof marks !== 'object' || Array.isArray(marks)) return {}
  const out = {}
  for (const [rawId, value] of Object.entries(marks)) {
    const id = String(rawId || '').trim().slice(0, 80)
    if (!id || !value || typeof value !== 'object') continue
    const star = value.star === true
    const done = value.done === true
    if (!star && !done) continue
    out[id] = { star, done }
  }
  return out
}

export function toExportQuestions(cache) {
  if (!cache) return null
  const items = normalizeQuestionItems(cache.items)
  const marks = normalizeMarks(cache.marks)
  if (!items.length && !Object.keys(marks).length) return null
  return {
    fetchedAt: typeof cache.fetchedAt === 'string' ? cache.fetchedAt : null,
    units: Number.isFinite(Number(cache.units)) ? Number(cache.units) : 0,
    scanned: Number.isFinite(Number(cache.scanned)) ? Number(cache.scanned) : 0,
    items,
    marks,
  }
}

export function hasQuestionPayload(data) {
  const questions = data?.questions
  if (!questions || typeof questions !== 'object' || Array.isArray(questions)) return false
  return normalizeQuestionItems(questions.items).length > 0 || Object.keys(normalizeMarks(questions.marks)).length > 0
}

export function parseQuestionBundle(data) {
  if (!hasQuestionPayload(data)) return null
  const questions = data.questions
  return {
    fetchedAt: typeof questions.fetchedAt === 'string' ? questions.fetchedAt : null,
    units: Number.isFinite(Number(questions.units)) ? Number(questions.units) : 0,
    scanned: Number.isFinite(Number(questions.scanned)) ? Number(questions.scanned) : 0,
    mode: 'import',
    items: normalizeQuestionItems(questions.items),
    marks: normalizeMarks(questions.marks),
  }
}

export function mergeQuestionCache(local, incoming) {
  if (!incoming) return local || null
  const base = local || { items: [], marks: {}, fetchedAt: null, units: 0, scanned: 0, mode: '' }
  const localTime = Date.parse(base.fetchedAt || '') || 0
  const nextTime = Date.parse(incoming.fetchedAt || '') || 0
  const useIncomingItems = nextTime >= localTime && (incoming.items?.length || incoming.fetchedAt)
  const marks = { ...normalizeMarks(base.marks) }
  for (const [id, mark] of Object.entries(normalizeMarks(incoming.marks))) {
    marks[id] = {
      star: Boolean(marks[id]?.star || mark.star),
      done: Boolean(marks[id]?.done || mark.done),
    }
  }
  return {
    fetchedAt: useIncomingItems ? incoming.fetchedAt : base.fetchedAt,
    units: useIncomingItems ? incoming.units || 0 : base.units || 0,
    scanned: useIncomingItems ? incoming.scanned || 0 : base.scanned || 0,
    mode: useIncomingItems ? incoming.mode || base.mode || '' : base.mode || '',
    items: useIncomingItems ? normalizeQuestionItems(incoming.items) : normalizeQuestionItems(base.items),
    marks,
  }
}

export function commentWatchUrl(item) {
  if (!item?.videoId || String(item.id || '').startsWith('demo-')) return null
  const base = youtubeWatchUrl(item.videoId)
  if (!base) return null
  const url = new URL(base)
  if (item.id) url.searchParams.set('lc', item.id)
  const stamp = item.timestampSec || timestampSeconds(item.text)
  if (stamp) url.searchParams.set('t', `${stamp}s`)
  return url.toString()
}

function topicsIn(text) {
  let rest = String(text || '')
  const found = []
  const terms = [...MATH_TOPICS].sort((a, b) => b.length - a.length)
  for (const term of terms) {
    if (!rest.includes(term)) continue
    found.push(term)
    rest = rest.split(term).join(' ')
  }
  return { found, rest }
}

export function groupTopics(items) {
  const buckets = new Map()
  const add = (topic, item) => {
    const row = buckets.get(topic) || { topic, count: 0, likes: 0, ids: [] }
    if (row.ids.includes(item.id)) return
    row.count += 1
    row.likes += item.likeCount || 0
    row.ids.push(item.id)
    buckets.set(topic, row)
  }
  const wordComments = new Map()
  for (const item of items) {
    const { found, rest } = topicsIn(item.text)
    for (const term of found) add(term, item)
    const seen = new Set()
    for (const word of rest.match(/[가-힣]{2,8}/g) || []) {
      if (STOP_WORDS.has(word) || seen.has(word)) continue
      seen.add(word)
      const list = wordComments.get(word) || []
      list.push(item)
      wordComments.set(word, list)
    }
  }
  const recurring = [...wordComments.entries()]
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 8)
  for (const [word, list] of recurring) {
    if (buckets.has(word)) continue
    for (const item of list) add(word, item)
  }
  return [...buckets.values()]
    .map((row) => ({ ...row, score: row.count + row.likes }))
    .sort((a, b) => b.score - a.score || b.count - a.count || a.topic.localeCompare(b.topic, 'ko'))
}

export function presentQuestions(cache, options = {}) {
  const marks = normalizeMarks(cache?.marks)
  const filter = options.filter || 'all'
  const hideDone = Boolean(options.hideDone)
  const items = normalizeQuestionItems(cache?.items)
    .map((item) => ({ ...item, ...classifyComment(item.text) }))
    .filter((item) => item.question || item.request)
    .filter((item) => (filter === 'request' ? item.request : filter === 'question' ? item.question : true))
    .filter((item) => (hideDone ? !marks[item.id]?.done : true))
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || b.likeCount - a.likeCount)
  const openItems = items.filter((item) => !marks[item.id]?.done)
  return {
    items,
    marks,
    topics: groupTopics(openItems),
    starred: items.filter((item) => marks[item.id]?.star),
  }
}

export function formatCandidateList(items, marks) {
  const picked = (items || []).filter((item) => marks?.[item.id]?.star)
  if (!picked.length) return ''
  return picked
    .map((item, index) => {
      const kind = classifyComment(item.text)
      const tags = []
      if (kind.request) tags.push('다음 영상 요청')
      tags.push(item.answered ? '답변함' : '미답변')
      const link = commentWatchUrl(item)
      const lines = [
        `${index + 1}. ${item.text}`,
        `   ${item.videoTitle || '영상'} · 좋아요 ${item.likeCount || 0} · ${tags.join(' · ')}`,
      ]
      if (link) lines.push(`   ${link}`)
      return lines.join('\n')
    })
    .join('\n')
}

function canFallbackFrom(error) {
  const reason = error?.reason || ''
  if (!reason) return false
  return !['quotaExceeded', 'dailyLimitExceeded', 'rateLimitExceeded', 'keyInvalid', 'accessNotConfigured'].includes(reason)
}

function dedupeThreads(threads) {
  const seen = new Set()
  const items = []
  for (const thread of threads) {
    const id = thread?.snippet?.topLevelComment?.id || thread?.id
    if (!id || seen.has(id)) continue
    seen.add(id)
    items.push(thread)
  }
  return items
}

async function readChannelThreads(apiKey, channelId, fetchImpl) {
  const threads = []
  let pageToken = ''
  let calls = 0
  try {
    for (let page = 0; page < CHANNEL_PAGE_LIMIT; page += 1) {
      const data = await fetchCommentThreadsPage(apiKey, { channelId, pageToken }, fetchImpl)
      calls += 1
      threads.push(...(data.items || []))
      pageToken = data.nextPageToken || ''
      if (!pageToken) break
    }
    return { threads, calls, error: null }
  } catch (error) {
    return { threads, calls, error }
  }
}

async function readVideoThreads(apiKey, videoIds, fetchImpl) {
  const threads = []
  let calls = 0
  for (const videoId of videoIds) {
    const data = await fetchCommentThreadsPage(apiKey, { videoId }, fetchImpl)
    calls += 1
    threads.push(...(data.items || []))
  }
  return { threads, calls }
}

export async function collectQuestionComments({ apiKey, channelId, knownVideos = [], fetchImpl, now = new Date() }) {
  const titles = new Map()
  const knownIds = []
  for (const video of knownVideos) {
    if (!video?.id || knownIds.includes(video.id)) continue
    knownIds.push(video.id)
    if (video.title) titles.set(video.id, String(video.title))
  }
  let mode = 'channel'
  let calls = 0
  let threads = []
  const channel = await readChannelThreads(apiKey, channelId, fetchImpl)
  calls += channel.calls
  threads = channel.threads
  if (!threads.length && channel.error && (!canFallbackFrom(channel.error) || channel.calls > 0)) throw channel.error
  if (!threads.length) {
    mode = 'videos'
    const ids = knownIds.slice(0, FALLBACK_VIDEO_LIMIT)
    if (!ids.length) {
      if (channel.error) throw channel.error
      throw new Error('최근 영상을 아직 몰라 영상별 댓글로 바꾸지 못했어요. 계기판을 한 번 연 뒤 다시 눌러 주세요.')
    }
    const fallback = await readVideoThreads(apiKey, ids, fetchImpl)
    calls += fallback.calls
    threads = fallback.threads
  }
  const mapped = []
  const seen = new Set()
  for (const thread of dedupeThreads(threads)) {
    const item = mapThread(thread, channelId)
    if (!item || seen.has(item.id)) continue
    seen.add(item.id)
    mapped.push(item)
  }
  const missing = [...new Set(mapped.map((item) => item.videoId).filter((id) => id && !titles.get(id)))]
  let titleCalls = 0
  if (missing.length) {
    const videos = await fetchVideoTitles(apiKey, missing.slice(0, 50), fetchImpl)
    titleCalls += 1
    for (const video of videos) {
      if (video?.id) titles.set(video.id, video.snippet?.title || '제목 없는 영상')
    }
  }
  const items = normalizeQuestionItems(
    mapped.map((item) => ({
      ...item,
      videoTitle: titles.get(item.videoId) || (item.videoId ? '제목 없는 영상' : '채널 댓글'),
    })),
  )
  return {
    fetchedAt: now.toISOString(),
    units: calls * UNITS_PER_CALL + titleCalls * UNITS_PER_CALL,
    scanned: dedupeThreads(threads).length,
    mode,
    items,
    marks: {},
  }
}

export function buildDemoQuestions(now) {
  const fresh = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString()
  const older = new Date(now.getTime() - 26 * 60 * 60 * 1000).toISOString()
  const oldest = new Date(now.getTime() - 50 * 60 * 60 * 1000).toISOString()
  return {
    fetchedAt: now.toISOString(),
    units: 0,
    scanned: 4,
    mode: 'demo',
    marks: {},
    items: normalizeQuestionItems([
      {
        id: 'demo-factor',
        videoId: 'example0001',
        videoTitle: '예시 · 이번 주 숏츠',
        text: '예시 댓글 · 인수분해가 왜 이렇게 되는지 이해가 안 돼요. 2:15 부분이요.',
        publishedAt: fresh,
        likeCount: 14,
        answered: false,
        timestampSec: 135,
      },
      {
        id: 'demo-next',
        videoId: 'example0002',
        videoTitle: '예시 · 함수 그래프',
        text: '예시 댓글 · 다음에 피타고라스 쇼츠 만들어 주세요. 그래프도 궁금해요.',
        publishedAt: older,
        likeCount: 9,
        answered: true,
        timestampSec: null,
      },
      {
        id: 'demo-prob',
        videoId: 'example0004',
        videoTitle: '예시 · 3분 넘긴 설명',
        text: '예시 댓글 · 확률 문제가 무슨 뜻인지 알려주세요.',
        publishedAt: oldest,
        likeCount: 3,
        answered: false,
        timestampSec: null,
      },
      {
        id: 'demo-again',
        videoId: 'example0002',
        videoTitle: '예시 · 함수 그래프',
        text: '예시 댓글 · 이 그래프에서 함수 값이 맞나요?',
        publishedAt: new Date(now.getTime() - 10 * 60 * 60 * 1000).toISOString(),
        likeCount: 6,
        answered: false,
        timestampSec: null,
      },
    ]),
  }
}
