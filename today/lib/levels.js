export const LEVELS = ['low', 'mid', 'high']
export const LEVEL_NAME = { low: '하', mid: '중', high: '상' }

export function stepLevel(level, direction) {
  const index = Math.max(0, LEVELS.indexOf(level))
  if (direction === 'down') return LEVELS[Math.max(0, index - 1)]
  if (direction === 'up') return LEVELS[Math.min(LEVELS.length - 1, index + 1)]
  return LEVELS[index] || 'mid'
}

export function parseLevels(param) {
  const out = {}
  if (!param) return out
  for (const part of String(param).split(',')) {
    const match = part.match(/^([a-z0-9-]+\/[a-z0-9-]+):(low|mid|high)$/)
    if (match) out[match[1]] = match[2]
  }
  return out
}

export function formatLevels(map) {
  return Object.entries(map || {})
    .filter(([, level]) => level && level !== 'mid')
    .map(([key, level]) => `${key}:${level}`)
    .join(',')
}

export function suggest(stat, level, thresholds) {
  const easeCount = (stat.easy || 0) + (stat.ok || 0) + (stat.hard || 0)
  if (easeCount < thresholds.minSample) return 'insufficient'
  const hardRate = stat.hard / easeCount
  const easyRate = stat.easy / easeCount
  const accuracy = stat.answered ? stat.correct / stat.answered : 0
  if (hardRate >= thresholds.down.hardRate && accuracy < thresholds.down.maxAccuracy) {
    return stepLevel(level || 'mid', 'down') === (level || 'mid') ? 'hold' : 'down'
  }
  if (easyRate >= thresholds.up.easyRate && accuracy >= thresholds.up.minAccuracy) {
    return stepLevel(level || 'mid', 'up') === (level || 'mid') ? 'hold' : 'up'
  }
  return 'hold'
}
