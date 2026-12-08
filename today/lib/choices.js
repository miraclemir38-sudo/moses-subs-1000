import { pick } from './rng.js'

function valueKey(value) {
  const text = String(value).replace(/\s+/g, '')
  const frac = text.match(/^(-?\d+)\/(\d+)$/)
  if (frac) return `v:${Number(frac[1]) / Number(frac[2])}`
  if (/^-?\d+$/.test(text)) return `v:${Number(text)}`
  return `s:${text}`
}

export function shuffle(rng, list) {
  const copy = list.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function makeChoices(rng, answer, distractors, invent) {
  const out = [String(answer)]
  const seen = new Set([valueKey(answer)])
  const push = (item) => {
    if (item == null || item === '') return false
    const text = String(item)
    const key = valueKey(text)
    if (seen.has(key)) return false
    seen.add(key)
    out.push(text)
    return true
  }
  for (const item of distractors) push(item)
  let guard = 0
  while (out.length < 4 && guard < 40) {
    guard += 1
    push(invent(guard, String(answer)))
  }
  if (out.length < 4) throw new Error(`보기를 만들지 못했습니다: ${answer}`)
  return shuffle(rng, out.slice(0, 4))
}

export function intDistractors(answer) {
  const n = Number(answer)
  return [n + 1, n - 1, n + 2, n - 2, n + 10, n * 2, Math.abs(n - 3)]
}

export function nearbyInt(offset, answer) {
  const n = Number(answer)
  if (Number.isFinite(n) && String(n) === String(answer)) return String(n + offset + 3)
  return `${answer}×${offset}`
}

export function oneOf(rng, list) {
  return pick(rng, list)
}
