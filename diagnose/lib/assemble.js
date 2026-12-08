import { GRADES, TERMS, parseSheetCode, sheetCode, unitBy, unitsFor } from './curriculum.js'
import { ALL_ITEMS } from './bank/index.js'

const LEVEL_ORDER = { low: 0, mid: 1, high: 2 }

function withNumbers(items) {
  return [...items]
    .sort((a, b) => {
      if (LEVEL_ORDER[a.level] !== LEVEL_ORDER[b.level]) return LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]
      if (a.role !== b.role) return a.role === 'prior' ? -1 : 1
      if (a.order !== b.order) return a.order - b.order
      return a.id < b.id ? -1 : 1
    })
    .map((item, index) => ({ ...item, number: index + 1 }))
}

function sheetShell({ grade, term, track, items, customUnitIds = null }) {
  const gradeMeta = GRADES.find((item) => item.id === grade)
  const termMeta = term === 'custom' ? { id: 'custom', name: '단원 선택', code: 'C' } : TERMS.find((item) => item.id === term)
  const code = term === 'custom' ? customCode(grade, track, customUnitIds) : sheetCode(grade, term, track)
  return {
    code,
    grade,
    gradeName: gradeMeta.name,
    term: termMeta.id,
    termName: termMeta.name,
    track,
    minutes: 30,
    customUnitIds,
    items,
  }
}

export function customCode(grade, track, unitIds) {
  const gradeCode = GRADES.find((item) => item.id === grade).code
  const body = [...unitIds].sort().join('|')
  let hash = 2166136261
  for (let i = 0; i < body.length; i += 1) {
    hash ^= body.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0').slice(0, 4).toUpperCase()
  return `${gradeCode}-C-${track}-${hex}`
}

export function presetSheet(grade, term, track) {
  const items = ALL_ITEMS.filter((item) => item.grade === grade && item.track === track && item.terms.includes(term))
  return sheetShell({ grade, term, track, items: withNumbers(items) })
}

function sameUnitSet(left, right) {
  if (left.length !== right.length) return false
  const set = new Set(right)
  return left.every((id) => set.has(id))
}

function takeQuota(items, need, weights) {
  const buckets = { low: [], mid: [], high: [] }
  for (const item of items) buckets[item.level].push(item)
  const weightSum = weights.low + weights.mid + weights.high
  const want = {}
  let used = 0
  for (const level of ['low', 'mid', 'high']) {
    want[level] = Math.min(buckets[level].length, Math.round((need * weights[level]) / weightSum))
    used += want[level]
  }
  while (used < need) {
    const level = ['mid', 'low', 'high'].find((key) => want[key] < buckets[key].length)
    if (!level) break
    want[level] += 1
    used += 1
  }
  while (used > need) {
    const level = ['high', 'low', 'mid'].find((key) => want[key] > 0)
    if (!level) break
    want[level] -= 1
    used -= 1
  }
  return ['low', 'mid', 'high'].flatMap((level) => buckets[level].slice(0, want[level]))
}

export function customSheet(grade, track, unitIds) {
  const unique = [...new Set(unitIds)]
  for (const term of ['early', 'mid', 'late']) {
    const presetUnits = unitsFor(grade, term).map((unit) => unit.id)
    if (sameUnitSet(unique, presetUnits)) return presetSheet(grade, term, track)
  }
  const pool = ALL_ITEMS.filter((item) => item.grade === grade && item.track === track && unique.includes(item.unitId))
  const prior = pool.filter((item) => item.role === 'prior').sort((a, b) => a.id.localeCompare(b.id))
  const current = pool.filter((item) => item.role === 'current').sort((a, b) => a.id.localeCompare(b.id))
  const priorTake = prior.slice(0, Math.min(5, prior.length, 15))
  const currentNeed = Math.max(0, Math.min(10, 15 - priorTake.length, current.length))
  const currentTake = takeQuota(current, currentNeed, { low: 3, mid: 5, high: 2 })
  let picked = [...priorTake, ...currentTake]
  if (picked.length < 15) {
    const chosen = new Set(picked.map((item) => item.id))
    for (const item of [...prior, ...current]) {
      if (picked.length >= 15) break
      if (!chosen.has(item.id)) picked.push(item)
    }
  }
  picked = picked.slice(0, 15)
  return sheetShell({
    grade,
    term: 'custom',
    track,
    customUnitIds: unique,
    items: withNumbers(picked),
  })
}

export function sheetFromCode(code, registry = {}) {
  const parsed = parseSheetCode(code)
  if (parsed) return presetSheet(parsed.grade, parsed.term, parsed.track)
  const saved = registry[code]
  if (!saved) return null
  return customSheet(saved.grade, saved.track, saved.unitIds)
}

export function unitIdsOf(sheet) {
  return [...new Set(sheet.items.map((item) => item.unitId))]
}

export function describeUnit(id) {
  return unitBy(id)
}
