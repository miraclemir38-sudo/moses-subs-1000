const NO_BATCHIM_LAST = new Set([2, 4, 5, 9])

const PAIRS = [
  ['이야', '야'],
  ['이라서', '라서'],
  ['은', '는'],
  ['을', '를'],
  ['과', '와'],
  ['이', '가'],
]

const UNITS = ['센치미터', '가지', '도', '개']

export function readingHasBatchim(value) {
  const number = Math.abs(Math.trunc(Number(value)))
  return !NO_BATCHIM_LAST.has(number % 10)
}

export function hangulHasBatchim(word) {
  const code = String(word).charCodeAt(String(word).length - 1)
  if (code < 0xac00 || code > 0xd7a3) return false
  return (code - 0xac00) % 28 !== 0
}

export function josa(hasBatchim, withBatchim, withoutBatchim) {
  return hasBatchim ? withBatchim : withoutBatchim
}

function choose(current, hasBatchim) {
  for (const [withBatchim, withoutBatchim] of PAIRS) {
    if (current === withBatchim || current === withoutBatchim) return josa(hasBatchim, withBatchim, withoutBatchim)
  }
  return current
}

export function fixParticles(text) {
  let out = String(text)
  for (const [withBatchim, withoutBatchim] of PAIRS) {
    const pattern = new RegExp(`(마이너스)?(\\d+)(${withBatchim}|${withoutBatchim})(?![가-힣])`, 'g')
    out = out.replace(pattern, (_, minus, digits, particle) => {
      return `${minus || ''}${digits}${choose(particle, readingHasBatchim(digits))}`
    })
  }
  for (const unit of UNITS) {
    const batchim = hangulHasBatchim(unit)
    const pattern = new RegExp(`${unit}(${PAIRS.map(([withBatchim, withoutBatchim]) => `${withBatchim}|${withoutBatchim}`).join('|')})(?![가-힣])`, 'g')
    out = out.replace(pattern, (_, particle) => `${unit}${choose(particle, batchim)}`)
  }
  return out
}
