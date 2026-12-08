import { formatFrac } from './math.js'

export function normalizeAnswer(kind, raw) {
  let text = String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/\*/g, '')
    .toLowerCase()
  if (kind === 'pair') {
    const match = text.match(/^\(?(-?\d+),(-?\d+)\)?$/)
    if (match) return `(${match[1]}, ${match[2]})`
    return text
  }
  if (kind === 'inequality') {
    text = text.replace(/<=/g, '≤').replace(/>=/g, '≥')
    const match = text.match(/^x(≤|≥|<|>)(-?\d+)$/)
    if (match) return `x${match[1]}${match[2]}`
    return text
  }
  if (kind === 'fraction') {
    const match = text.match(/^(-?\d+)\/(-?\d+)$/)
    if (match) return formatFrac(Number(match[1]), Number(match[2]))
    return text
  }
  if (kind === 'slope') {
    const match = text.match(/^(-?\d+),(-?\d+)$/)
    if (match) return `${match[1]}, ${match[2]}`
    return text
  }
  return text.replace(/^\+/, '')
}

export function isCorrect(kind, raw, answer) {
  return normalizeAnswer(kind, raw) === normalizeAnswer(kind, answer)
}
