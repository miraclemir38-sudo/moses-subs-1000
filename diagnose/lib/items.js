import { F } from './frac.js'
import { answersMatch } from './normalize.js'
import { unitBy } from './curriculum.js'

const LEVELS = new Set(['low', 'mid', 'high'])
const TERM_IDS = new Set(['early', 'mid', 'late'])
const MISTAKE_KINDS = new Set(['slip', 'concept', 'reading', 'time'])

export function runCheck(check) {
  const value = Function('F', `"use strict"; return (${check});`)(F)
  if (value == null) throw new Error('검산 결과가 없습니다.')
  return String(value)
}

export function defineItems(grade, track, defs) {
  return defs.map((def) => {
    const unit = unitBy(def.unit)
    if (unit.grade !== grade) throw new Error(`${def.id} 단원 ${def.unit}은 ${grade} 진단이 아닙니다.`)
    if (!LEVELS.has(def.level)) throw new Error(`${def.id} 난이도`)
    if (!Array.isArray(def.terms) || def.terms.length === 0 || def.terms.some((term) => !TERM_IDS.has(term))) {
      throw new Error(`${def.id} 시기`)
    }
    if (!def.prompt || !def.answer || !def.check || !Array.isArray(def.solution) || def.solution.length < 2) {
      throw new Error(`${def.id} 문제·답·풀이`)
    }
    const item = {
      id: def.id,
      grade,
      track,
      unitId: unit.id,
      unitName: unit.name,
      role: unit.role,
      order: unit.order,
      concept: def.concept,
      level: def.level,
      terms: [...def.terms],
      kind: def.kind,
      prompt: def.prompt,
      solution: def.solution,
      answer: String(def.answer),
      check: def.check,
      work: def.work || (def.level === 'high' ? 'lg' : def.level === 'mid' ? 'md' : 'sm'),
    }
    if (def.kind === 'choice') {
      if (!Array.isArray(def.choices) || def.choices.length !== 5) throw new Error(`${def.id} 보기는 5개`)
      item.choices = def.choices.map(([value, tex, kind, why]) => {
        if (kind && !MISTAKE_KINDS.has(kind)) throw new Error(`${def.id} 오답 유형 ${kind}`)
        if (kind && !why) throw new Error(`${def.id} 오답 설명`)
        if (!kind && why) throw new Error(`${def.id} 정답에 오답 설명`)
        return {
          value: String(value),
          tex,
          mistakeKind: kind || null,
          mistake: kind ? why : null,
          correct: !kind,
        }
      })
      const correct = item.choices.filter((choice) => choice.correct)
      if (correct.length !== 1) throw new Error(`${def.id} 정답 보기는 하나`)
      if (!answersMatch(correct[0].value, item.answer)) throw new Error(`${def.id} 보기와 정답 불일치`)
      const values = item.choices.map((choice) => choice.value)
      if (new Set(values).size !== 5) throw new Error(`${def.id} 보기가 겹칩니다.`)
    } else if (def.kind === 'short') {
      if (!Array.isArray(def.accept) || def.accept.length === 0) throw new Error(`${def.id} 인정 답`)
      item.accept = def.accept.map(String)
      if (!item.accept.some((answer) => answersMatch(answer, item.answer))) throw new Error(`${def.id} 인정 답에 정답 없음`)
    } else {
      throw new Error(`${def.id} 유형`)
    }
    return item
  })
}

export function terms(code) {
  const map = { E: 'early', M: 'mid', L: 'late' }
  return [...code].map((char) => {
    const term = map[char]
    if (!term) throw new Error(`시기 기호 ${code}`)
    return term
  })
}
