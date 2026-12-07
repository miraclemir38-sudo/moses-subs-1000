import { addDays, daysBetween } from './format.js'
import { hasQuestionPayload } from './questions.js'

const DATE = /^\d{4}-\d{2}-\d{2}$/

function toNonNegInt(value) {
  if (typeof value === 'boolean' || value == null || value === '') return null
  const number = Number(value)
  if (!Number.isInteger(number) || number < 0) return null
  return number
}

export function normalizeSnapshots(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    if (!DATE.test(item.date || '')) continue
    if (item.subs != null && toNonNegInt(item.subs) == null) continue
    if (item.views != null && toNonNegInt(item.views) == null) continue
    if (item.videos != null && toNonNegInt(item.videos) == null) continue
    const subs = item.subs == null ? null : toNonNegInt(item.subs)
    const views = item.views == null ? null : toNonNegInt(item.views)
    const videos = item.videos == null ? null : toNonNegInt(item.videos)
    if (subs == null && views == null) continue
    const snap = { date: item.date, subs, views, videos }
    if (typeof item.savedAt === 'string' && item.savedAt) snap.savedAt = item.savedAt
    out.push(snap)
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

export function upsertSnapshot(history, snapshot) {
  const next = normalizeSnapshots(history).filter((item) => item.date !== snapshot.date)
  next.push(snapshot)
  return normalizeSnapshots(next)
}

export function mergeSnapshots(local, incoming) {
  const map = new Map()
  for (const snap of normalizeSnapshots(local)) map.set(snap.date, snap)
  for (const snap of normalizeSnapshots(incoming)) {
    const prev = map.get(snap.date)
    if (!prev) {
      map.set(snap.date, snap)
      continue
    }
    const prevTime = Date.parse(prev.savedAt || '') || 0
    const nextTime = Date.parse(snap.savedAt || '') || 0
    if (nextTime >= prevTime) map.set(snap.date, snap)
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export function baselineSubs(history, today) {
  const snaps = normalizeSnapshots(history).filter((item) => item.subs != null)
  const todaySnap = snaps.find((item) => item.date === today)
  if (todaySnap) return todaySnap.subs
  const prior = snaps.filter((item) => item.date < today)
  return prior.length ? prior[prior.length - 1].subs : null
}

export function periodChange(history, today, days, currentSubs) {
  if (currentSubs == null || !today) return { status: 'na' }
  const target = addDays(today, -days)
  const prior = normalizeSnapshots(history).filter((item) => item.subs != null && item.date <= target && item.date < today)
  if (!prior.length) return { status: 'missing' }
  const base = prior[prior.length - 1]
  const gap = daysBetween(base.date, target)
  if (days === 1 && base.date !== target) return { status: 'missing' }
  if (days > 1 && gap > 3) return { status: 'missing' }
  return {
    status: 'ok',
    delta: currentSubs - base.subs,
    baseDate: base.date,
    exact: base.date === target,
  }
}

export function estimateGoal(history, currentSubs, today, goal = 1000) {
  if (currentSubs == null) return { status: 'hidden' }
  if (currentSubs >= goal) return { status: 'reached' }

  const sorted = normalizeSnapshots(history).filter((item) => item.subs != null && item.date <= today)
  const windowStart = addDays(today, -30)
  let points = sorted.filter((item) => item.date >= windowStart)
  if (points.length < 2) points = sorted
  if (points.length < 2) return { status: 'not-enough', reason: 'points' }

  const first = points[0]
  const last = points[points.length - 1]
  const span = daysBetween(first.date, last.date)
  if (span < 3) return { status: 'not-enough', reason: 'span', span }

  const rate = (last.subs - first.subs) / span
  if (!(rate > 0)) {
    return { status: 'no-growth', rate, span, from: first.date, to: last.date }
  }

  const daysNeeded = Math.ceil((goal - currentSubs) / rate)
  if (daysNeeded > 1825) {
    return { status: 'too-slow', rate, span, daysNeeded, from: first.date, to: last.date }
  }
  return {
    status: 'ok',
    date: addDays(today, daysNeeded),
    rate,
    span,
    daysNeeded,
    from: first.date,
    to: last.date,
  }
}

export function buildExport(settings, history, now, questions = null) {
  const payload = {
    version: 1,
    exportedAt: now.toISOString(),
    channelId: settings?.channelId || null,
    channelTitle: settings?.channelTitle || null,
    snapshots: normalizeSnapshots(history),
  }
  if (questions) payload.questions = questions
  return payload
}

export function parseImport(data, localChannelId) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('JSON 형식이 아니에요.')
  }
  if (data.demo === true) throw new Error('예시 데이터는 가져올 수 없어요.')
  if (data.channelId && localChannelId && data.channelId !== localChannelId) {
    throw new Error('다른 채널의 기록이에요. 가져오지 않았어요.')
  }
  const snapshots = normalizeSnapshots(data.snapshots || data.history)
  if (snapshots.length > 5000) throw new Error('기록이 너무 길어 가져오지 않았어요.')
  if (!snapshots.length && !hasQuestionPayload(data)) throw new Error('가져올 기록이 없어요.')
  return snapshots
}
