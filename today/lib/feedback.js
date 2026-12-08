import { getUnit } from './catalog.js'
import { suggest } from './levels.js'

export const SUMMARY_KEY = 'moses_today_feedback_summary'

const ALIAS = {
  'm2-rational': '순환소수',
  'm2-exponents': '지수',
  'm2-polynomials': '다항식',
  'm2-inequality': '부등식',
  'm2-triangle': '이등변삼각형',
  'm2-quad': '사각형',
  'm2-similarity': '닮음',
  'm2-pythagoras': '피타고라스',
  'm1-graph': '정비례',
  'm1-data': '대푯값',
  'm3-circle': '원주각',
  'm3-stats': '산포도',
  'h1-count': '순열',
  'h1-set': '집합',
  'h1-rational': '유리함수',
}

export function emptySummary() {
  return { version: 1, updatedAt: null, demo: false, codes: [], units: [], types: [], detail: {} }
}

function detailOf(summary) {
  if (summary?.detail && !Array.isArray(summary.detail)) return summary.detail
  if (summary?.types && !Array.isArray(summary.types)) return summary.types
  return {}
}

function namesFor(unitId, typeId) {
  const unit = getUnit(unitId)
  const type = unit?.types.find((item) => item.id === typeId)
  return {
    unitName: unit?.name || unitId,
    typeName: type?.name || typeId,
    grade: unit?.grade || '',
  }
}

function blank(unitId, typeId, level) {
  const names = namesFor(unitId, typeId)
  return {
    unitId,
    typeId,
    unitName: names.unitName,
    typeName: names.typeName,
    grade: names.grade,
    easy: 0,
    ok: 0,
    hard: 0,
    like: 0,
    answered: 0,
    correct: 0,
    level: level || 'mid',
    suggestion: 'insufficient',
  }
}

function ratio(part, total) {
  if (!total) return null
  return Math.round((part / total) * 1000) / 1000
}

function ddaySuggestion(stat, thresholds) {
  const ease = stat.easy + stat.ok + stat.hard
  if (ease < thresholds.minSample) return null
  const suggestion = suggest(stat, 'mid', thresholds)
  if (suggestion === 'down') return '하'
  if (suggestion === 'up') return '상'
  return '중'
}

function withGrade(item, grade) {
  if (!item || !grade) return item
  return { ...item, grade }
}

function ddayItem(name, stat, thresholds) {
  const ease = stat.easy + stat.ok + stat.hard
  if (!name || ease <= 0) return null
  return {
    name,
    counts: { easy: stat.easy, mid: stat.ok, hard: stat.hard, like: stat.like },
    hardRatio: ratio(stat.hard, ease),
    accuracy: ratio(stat.correct, stat.answered),
    suggestion: ddaySuggestion(stat, thresholds),
  }
}

function sumStats(stats) {
  return stats.reduce(
    (total, stat) => ({
      easy: total.easy + stat.easy,
      ok: total.ok + stat.ok,
      hard: total.hard + stat.hard,
      like: total.like + stat.like,
      answered: total.answered + stat.answered,
      correct: total.correct + stat.correct,
      level: 'mid',
    }),
    { easy: 0, ok: 0, hard: 0, like: 0, answered: 0, correct: 0, level: 'mid' },
  )
}

export function refreshSuggestions(summary, thresholds) {
  const detail = {}
  for (const [key, stat] of Object.entries(detailOf(summary))) {
    const names = namesFor(stat.unitId, stat.typeId)
    detail[key] = {
      ...stat,
      grade: stat.grade || names.grade,
      suggestion: suggest(stat, stat.level || 'mid', thresholds),
    }
  }
  const byUnit = {}
  for (const stat of Object.values(detail)) {
    if (!byUnit[stat.unitId]) byUnit[stat.unitId] = []
    byUnit[stat.unitId].push(stat)
  }
  const units = []
  for (const [unitId, stats] of Object.entries(byUnit)) {
    const total = sumStats(stats)
    const full = withGrade(ddayItem(stats[0].unitName, total, thresholds), stats[0].grade)
    if (full) units.push(full)
    const alias = ALIAS[unitId]
    if (alias && alias !== stats[0].unitName) {
      const short = withGrade(ddayItem(alias, total, thresholds), stats[0].grade)
      if (short) units.push(short)
    }
  }
  const types = Object.values(detail)
    .map((stat) => withGrade(ddayItem(stat.typeName, stat, thresholds), stat.grade))
    .filter(Boolean)
  return { ...summary, detail, units, types }
}

export function encodeFeedback(payload, lz) {
  return lz.compressToEncodedURIComponent(JSON.stringify(payload))
}

export function decodeFeedback(code, lz) {
  try {
    const text = lz.decompressFromEncodedURIComponent(String(code || '').trim())
    if (!text) return null
    const data = JSON.parse(text)
    if (!data || data.v !== 1 || !Array.isArray(data.items)) return null
    return data
  } catch {
    return null
  }
}

export function reactionsPayload(reactions, id) {
  return {
    v: 1,
    id,
    items: reactions.map((item) => ({
      u: item.unitId,
      t: item.typeId,
      d: item.date,
      c: item.correct ? 1 : 0,
      e: item.ease || '',
      l: item.like ? 1 : 0,
    })),
  }
}

function addItem(types, item, levels) {
  if (!item?.u || !item?.t) return types
  const key = `${item.u}/${item.t}`
  const stat = types[key] ? { ...types[key] } : blank(item.u, item.t, levels?.[key])
  if (item.e === 'easy' || item.e === 'ok' || item.e === 'hard') {
    stat[item.e] += 1
    stat.answered += 1
    if (item.c) stat.correct += 1
  }
  if (item.l) stat.like += 1
  return { ...types, [key]: stat }
}

export function ingestCode(summary, code, { lz, thresholds, levels, now }) {
  const clean = String(code || '').trim()
  if (!clean) return { summary, added: false, reason: 'empty' }
  if ((summary.codes || []).includes(clean)) return { summary, added: false, reason: 'duplicate' }
  const decoded = decodeFeedback(clean, lz)
  if (!decoded) return { summary, added: false, reason: 'invalid' }
  let detail = { ...detailOf(summary) }
  for (const item of decoded.items) detail = addItem(detail, item, levels)
  const next = refreshSuggestions(
    {
      ...summary,
      demo: false,
      updatedAt: now,
      codes: [...(summary.codes || []), clean],
      detail,
    },
    thresholds,
  )
  return { summary: next, added: true, reason: 'ok', count: decoded.items.length }
}

export function applyLevel(summary, key, level, thresholds, now) {
  const detail = detailOf(summary)
  const stat = detail[key]
  if (!stat) return summary
  return refreshSuggestions(
    {
      ...summary,
      detail: { ...detail, [key]: { ...stat, level } },
      updatedAt: now,
      demo: false,
    },
    thresholds,
  )
}

export function exampleSummary() {
  const rows = [
    ['m2-pythagoras', 'pyth-hyp', { easy: 0, ok: 2, hard: 8, like: 1, answered: 10, correct: 3 }],
    ['m2-pythagoras', 'pyth-leg', { easy: 8, ok: 1, hard: 1, like: 6, answered: 10, correct: 9 }],
    ['m2-pythagoras', 'pyth-rect', { easy: 1, ok: 1, hard: 1, like: 0, answered: 3, correct: 2 }],
    ['m2-pythagoras', 'pyth-iso', { easy: 2, ok: 4, hard: 2, like: 2, answered: 8, correct: 5 }],
  ]
  const detail = {}
  for (const [unitId, typeId, counts] of rows) {
    const stat = { ...blank(unitId, typeId, 'mid'), ...counts }
    detail[`${unitId}/${typeId}`] = stat
  }
  return refreshSuggestions(
    { version: 1, updatedAt: null, demo: true, codes: [], units: [], types: [], detail },
    {
      minSample: 5,
      down: { hardRate: 0.5, maxAccuracy: 0.5 },
      up: { easyRate: 0.6, minAccuracy: 0.85 },
    },
  )
}

export function canSubmitForm(config) {
  if (!config?.actionUrl) return false
  try {
    const url = new URL(config.actionUrl)
    return url.protocol === 'https:' && url.hostname === 'docs.google.com' && url.pathname.includes('/forms/')
  } catch {
    return false
  }
}

export function formBody(config, reaction) {
  const body = new URLSearchParams()
  const values = {
    unitId: reaction.unitId,
    typeId: reaction.typeId,
    date: reaction.date,
    correct: reaction.correct ? '1' : '0',
    ease: reaction.ease || '',
    like: reaction.like ? '1' : '0',
  }
  for (const [key, entry] of Object.entries(config.entries || {})) {
    if (!entry) continue
    const field = String(entry).startsWith('entry.') ? String(entry) : `entry.${entry}`
    body.set(field, values[key] ?? '')
  }
  return body
}

export async function submitForm(config, reaction, fetchImpl = globalThis.fetch) {
  if (!canSubmitForm(config)) return { sent: false }
  const body = formBody(config, reaction)
  await fetchImpl(config.actionUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  return { sent: true }
}
