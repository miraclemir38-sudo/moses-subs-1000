import LZString from 'lz-string'
import { buildSchool } from './model.js'

export function encodeShare(board, ids) {
  const chosen = new Set(ids)
  const schools = board.schools.filter((school) => chosen.has(school.id)).map((school) => ({
    id: school.id,
    name: school.name,
    examName: school.examName,
    start: school.start,
    end: school.end,
    days: school.days.map((day) => ({ date: day.date, subjects: day.subjects })),
    mathScope: school.mathScope,
    note: school.note,
  }))
  const payload = {
    v: 1,
    b: board.showBrand ? 1 : 0,
    s: schools,
  }
  return `v1.${LZString.compressToEncodedURIComponent(JSON.stringify(payload))}`
}

export function decodeShare(hash) {
  const raw = String(hash || '').replace(/^#/, '')
  if (!raw) return { kind: 'none' }
  if (!raw.startsWith('v1.')) return { kind: 'none' }
  try {
    const json = LZString.decompressFromEncodedURIComponent(raw.slice(3))
    if (!json) return { kind: 'error' }
    const data = JSON.parse(json)
    if (!data || data.v !== 1 || !Array.isArray(data.s) || data.s.length === 0 || data.s.length > 30) {
      return { kind: 'error' }
    }
    const schools = []
    for (const item of data.s) {
      const built = buildSchool(item || {})
      if (built.error) return { kind: 'error' }
      schools.push(built.school)
    }
    return { kind: 'view', showBrand: data.b === 1, schools }
  } catch {
    return { kind: 'error' }
  }
}

export function shareHref(pageUrl, hash) {
  const url = new URL(pageUrl)
  url.searchParams.delete('demo')
  url.hash = hash
  return url.href
}
