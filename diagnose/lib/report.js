import { ADVICE, HIGH_STEP, NEXT_STEP, OTHER_VERSION, STYLE_STEP } from './advice.js'
import { resolveMark } from './grade.js'
import { unitBy } from './curriculum.js'

export const THRESHOLDS = {
  foundationPercent: 55,
  upperPercent: 80,
  lowWeak: 0.5,
  highOk: 0.5,
  priorGap: 0.6,
  weakUnit: 0.7,
}

const STYLE_LABEL = {
  slip: '실수형',
  concept: '개념 부족형',
  mixed: '혼합형',
  reading: '해석형',
  time: '시간 부족형',
  steady: '안정',
  unknown: '확인 필요',
}

export function estimateLevel({ percent, byLevel }) {
  const low = byLevel.low
  const high = byLevel.high
  const lowRate = low && low.total > 0 ? low.points / low.total : null
  const highRate = high && high.total > 0 ? high.points / high.total : null
  if ((lowRate != null && lowRate < THRESHOLDS.lowWeak) || percent < THRESHOLDS.foundationPercent) return '기초'
  if (percent >= THRESHOLDS.upperPercent && (highRate == null || highRate >= THRESHOLDS.highOk)) return '내신 상위'
  return '내신 중위'
}

export function estimateStyle(results) {
  const counts = { slip: 0, concept: 0, reading: 0, time: 0 }
  const wrongs = results.filter((result) => result.verdict === 'wrong' || result.verdict === 'partial')
  for (const result of wrongs) {
    if (result.errorType && counts[result.errorType] != null) counts[result.errorType] += 1
  }
  const labeled = counts.slip + counts.concept + counts.reading + counts.time
  if (wrongs.length === 0) {
    return { id: 'steady', label: STYLE_LABEL.steady, detail: '틀린 문항이 없습니다. 풀이를 설명하는 힘만 확인하면 됩니다.', counts }
  }
  if (labeled === 0) {
    return {
      id: 'unknown',
      label: STYLE_LABEL.unknown,
      detail: '틀린 문항의 유형이 표시되지 않았습니다. 계산 실수인지 개념이 빈 것인지 채점에서 찍어 주면 상담 문장이 분명해집니다.',
      counts,
    }
  }
  if (counts.concept > 0 && counts.slip > 0 && counts.concept === counts.slip && counts.concept >= counts.reading && counts.concept >= counts.time) {
    return {
      id: 'mixed',
      label: STYLE_LABEL.mixed,
      detail: `틀린 문항 중 개념 부족 ${counts.concept}개, 계산 실수 ${counts.slip}개로 같습니다. 단원마다 빈칸과 실수를 나눠 봐야 합니다.`,
      counts,
    }
  }
  const order = ['concept', 'slip', 'reading', 'time']
  const top = order.reduce((best, key) => (counts[key] > counts[best] ? key : best), 'concept')
  const name = { concept: '개념 부족', slip: '계산 실수', reading: '문제 해석', time: '시간 부족' }[top]
  return {
    id: top,
    label: STYLE_LABEL[top],
    detail: `틀린 문항 중 ${name}이 ${counts[top]}개로 가장 많습니다.`,
    counts,
  }
}

function bucket() {
  return { points: 0, total: 0 }
}

function rateOf(points, total) {
  return total ? points / total : 0
}

export function studySteps({ grade, byUnit, byLevel, style, level }) {
  const steps = []
  const push = (line) => {
    if (line && steps.length < 5 && !steps.includes(line)) steps.push(line)
  }
  push(STYLE_STEP[style.id])
  const weak = [...byUnit]
    .filter((unit) => unit.rate < THRESHOLDS.weakUnit)
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'prior' ? -1 : 1
      if (a.rate !== b.rate) return a.rate - b.rate
      return a.order - b.order
    })
  for (const unit of weak) push(ADVICE[unit.unitId])
  const high = byLevel.high
  if (high && high.total > 0 && high.points / high.total < THRESHOLDS.highOk && level !== '기초') push(HIGH_STEP)
  push(NEXT_STEP[grade])
  push(OTHER_VERSION)
  if (steps.length < 3) push(STYLE_STEP.steady)
  return steps.slice(0, 5)
}

export function buildReport(sheet, markMap = {}) {
  const results = sheet.items.map((item) => resolveMark(item, markMap[item.id] || {}))
  const points = results.reduce((sum, result) => sum + result.points, 0)
  const total = results.length
  const percent = total ? (points / total) * 100 : 0
  const byLevel = { low: bucket(), mid: bucket(), high: bucket() }
  const unitMap = new Map()
  for (const result of results) {
    const level = byLevel[result.level]
    level.points += result.points
    level.total += 1
    if (!unitMap.has(result.unitId)) {
      const unit = unitBy(result.unitId)
      unitMap.set(result.unitId, {
        unitId: result.unitId,
        name: result.unitName,
        role: result.role,
        order: unit.order,
        points: 0,
        total: 0,
      })
    }
    const row = unitMap.get(result.unitId)
    row.points += result.points
    row.total += 1
  }
  const byUnit = [...unitMap.values()]
    .map((unit) => ({ ...unit, rate: rateOf(unit.points, unit.total) }))
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'prior' ? -1 : 1
      return a.order - b.order
    })
  for (const level of Object.values(byLevel)) level.rate = rateOf(level.points, level.total)
  const levelName = estimateLevel({ percent, byLevel })
  const style = estimateStyle(results)
  const priorGaps = byUnit.filter((unit) => unit.role === 'prior' && unit.rate < THRESHOLDS.priorGap)
  const steps = studySteps({ grade: sheet.grade, byUnit, byLevel, style, level: levelName })
  const trailingBlank = [...results].reverse().findIndex((result) => result.verdict !== 'blank')
  const tailBlanks = trailingBlank === -1 ? results.length : trailingBlank
  const mistakes = results.filter((result) => result.mistake)
  return {
    code: sheet.code,
    grade: sheet.grade,
    gradeName: sheet.gradeName,
    term: sheet.term,
    termName: sheet.termName,
    track: sheet.track,
    points,
    total,
    percent,
    level: levelName,
    style,
    byUnit,
    byLevel,
    priorGaps,
    steps,
    results,
    tailBlanks,
    headlineMistake: mistakes[0]?.mistake || null,
  }
}
