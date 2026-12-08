export const FEEDBACK_KEY = 'moses_today_feedback_summary'

const SUGGESTIONS = new Set(['상', '중', '하'])

function count(value) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) return null
  return value
}

function storedRatio(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) return null
  return value
}

function ratioFromCounts(counts) {
  if (!counts) return null
  const easy = count(counts.easy)
  const mid = count(counts.mid)
  const hard = count(counts.hard)
  if (easy == null || mid == null || hard == null) return null
  const total = easy + mid + hard
  if (total <= 0) return null
  return hard / total
}

function readCounts(value) {
  if (!value || typeof value !== 'object') return null
  const easy = count(value.easy)
  const mid = count(value.mid)
  const hard = count(value.hard)
  if (easy == null || mid == null || hard == null) return null
  return { easy, mid, hard, like: count(value.like) ?? 0 }
}

function normalizeItem(item) {
  if (!item || typeof item !== 'object') return null
  const name = typeof item.name === 'string' ? item.name.trim() : ''
  if (name.length < 2 || name.length > 40) return null
  const counts = readCounts(item.counts)
  const hardRatio = storedRatio(item.hardRatio) ?? ratioFromCounts(counts)
  const accuracy = storedRatio(item.accuracy)
  if (hardRatio == null && accuracy == null) return null
  return {
    name,
    counts,
    hardRatio,
    accuracy,
    suggestion: SUGGESTIONS.has(item.suggestion) ? item.suggestion : null,
  }
}

export function parseFeedback(data) {
  if (!data || typeof data !== 'object' || data.version !== 1 || !Array.isArray(data.units)) return null
  if (data.demo === true) return null
  return {
    version: 1,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
    units: data.units.map(normalizeItem).filter(Boolean),
    types: Array.isArray(data.types) ? data.types.map(normalizeItem).filter(Boolean) : [],
  }
}

export function readFeedback(storage) {
  try {
    const raw = storage.getItem(FEEDBACK_KEY)
    if (!raw) return null
    return parseFeedback(JSON.parse(raw))
  } catch {
    return null
  }
}

export function unitsInScope(scope, feedback) {
  if (!feedback || typeof scope !== 'string' || !scope.trim()) return []
  const units = [...feedback.units].sort((a, b) => b.name.length - a.name.length)
  let text = scope.normalize('NFC')
  const found = []
  for (const unit of units) {
    const name = unit.name.normalize('NFC')
    const index = text.indexOf(name)
    if (index === -1) continue
    found.push(unit)
    text = `${text.slice(0, index)}${' '.repeat(name.length)}${text.slice(index + name.length)}`
  }
  return found
}

const suggestionRank = { 하: 0, 중: 1, 상: 2 }

export function focusUnit(units) {
  const ranked = units.filter((unit) => typeof unit.hardRatio === 'number')
  if (!ranked.length) return null
  ranked.sort((a, b) => {
    if (b.hardRatio !== a.hardRatio) return b.hardRatio - a.hardRatio
    const suggestion = (suggestionRank[a.suggestion] ?? 1) - (suggestionRank[b.suggestion] ?? 1)
    if (suggestion) return suggestion
    return (a.accuracy ?? 1) - (b.accuracy ?? 1)
  })
  return ranked[0]
}

export function percentLabel(ratio) {
  if (typeof ratio !== 'number' || !Number.isFinite(ratio)) return ''
  return `${Math.round(ratio * 100)}%`
}

export function badgeText(unit) {
  const parts = []
  const hard = percentLabel(unit.hardRatio)
  const accuracy = percentLabel(unit.accuracy)
  if (hard) parts.push(`어려움 ${hard}`)
  if (accuracy) parts.push(`정답률 ${accuracy}`)
  return parts.join(' · ')
}
