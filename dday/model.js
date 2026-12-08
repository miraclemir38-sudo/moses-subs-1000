import { daysBetween, eachDate, isIsoDate } from './dates.js'

const LIMITS = { name: 40, examName: 40, subjects: 80, mathScope: 400, note: 200 }
export const MAX_SPAN_DAYS = 20

export function newId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function emptyBoard() {
  return { version: 1, showBrand: true, schools: [] }
}

export function emptyDraft() {
  return {
    id: newId(),
    name: '',
    examName: '',
    start: '',
    end: '',
    days: [],
    mathScope: '',
    note: '',
  }
}

function clip(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
}

function clipBlock(value, max) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max)
}

export function mergeDayRows(draft) {
  if (!isIsoDate(draft.start) || !isIsoDate(draft.end) || daysBetween(draft.start, draft.end) < 0) {
    return Array.isArray(draft.days) ? draft.days : []
  }
  if (daysBetween(draft.start, draft.end) > MAX_SPAN_DAYS) return Array.isArray(draft.days) ? draft.days : []
  const previous = new Map((draft.days || []).map((day) => [day.date, clip(day.subjects, LIMITS.subjects)]))
  return eachDate(draft.start, draft.end).map((date) => ({ date, subjects: previous.get(date) || '' }))
}

export function buildSchool(draft) {
  const name = clip(draft.name, LIMITS.name)
  const examName = clip(draft.examName, LIMITS.examName)
  const start = isIsoDate(draft.start) ? draft.start : ''
  const end = isIsoDate(draft.end) ? draft.end : ''
  if (!name || !examName || !start || !end) {
    return { error: '학교, 시험 이름, 시작일, 종료일을 넣어 주세요.' }
  }
  if (daysBetween(start, end) < 0) return { error: '종료일은 시작일보다 빠를 수 없어요.' }
  if (daysBetween(start, end) > MAX_SPAN_DAYS) return { error: '시험 기간은 21일까지만 넣어요.' }
  const previous = new Map((draft.days || []).map((day) => [day.date, clip(day.subjects, LIMITS.subjects)]))
  return {
    school: {
      id: typeof draft.id === 'string' && draft.id.trim() ? draft.id.trim().slice(0, 80) : newId(),
      name,
      examName,
      start,
      end,
      days: eachDate(start, end).map((date) => ({ date, subjects: previous.get(date) || '' })),
      mathScope: clipBlock(draft.mathScope, LIMITS.mathScope),
      note: clipBlock(draft.note, LIMITS.note),
    },
  }
}

export function parseBoardImport(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: '이 파일은 시험 D-day 판이 아니에요.' }
  if (data.version !== 1 || !Array.isArray(data.schools)) return { error: '이 파일은 시험 D-day 판이 아니에요.' }
  if (JSON.stringify(data).includes('AIza')) return { error: '키는 가져오지 않아요.' }
  if (data.schools.length > 30) return { error: '학교는 30개까지만 가져와요.' }
  const schools = []
  for (const item of data.schools) {
    const built = buildSchool(item || {})
    if (built.error) return { error: built.error }
    schools.push(built.school)
  }
  return {
    board: {
      version: 1,
      showBrand: data.showBrand !== false,
      schools,
    },
  }
}
