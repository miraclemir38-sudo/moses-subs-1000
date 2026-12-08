import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { allTypes } from '../today/lib/catalog.js'
import { dailyProblem } from '../today/lib/daily.js'
import { rngFrom } from '../today/lib/rng.js'
import { applyTts } from '../today/lib/tts.js'
import { buildCaptions, buildShorts } from '../today/lib/publish.js'
import { gcd } from '../today/lib/math.js'
import { assertRelations, evalMath, expectedAnswer } from './today-oracle.js'

const rules = JSON.parse(readFileSync('today/config/tts_rules.json', 'utf8'))
const academy = JSON.parse(readFileSync('today/config/academy.json', 'utf8'))
const levels = ['low', 'mid', 'high']
const stepOf = { low: 1, mid: 2, high: 3 }

function check(problem) {
  assertRelations(problem)
  const expected = expectedAnswer(problem)
  expect(problem.answer).toBe(expected)
  expect(problem.explanationFinal).toBe(expected)
  expect(problem.explanation.at(-1).text).toContain(expected)
  expect(problem.params.steps).toBe(stepOf[problem.level])
  expect(problem.speech.length).toBeGreaterThanOrEqual(3)
  for (const step of problem.work) {
    const value = evalMath(step.expr)
    if (typeof step.result === 'number') expect(value).toBeCloseTo(step.result, 8)
    else expect(value).toBe(step.result)
  }
  if (problem.answer.includes('/')) {
    const [n, d] = problem.answer.split('/').map(Number)
    expect(gcd(Math.abs(n), d)).toBe(1)
    expect(d).toBeGreaterThan(1)
    expect(d).toBeLessThanOrEqual(100)
  }
  if (problem.mode === 'choice') {
    expect(problem.choices).toHaveLength(4)
    const values = problem.choices.map((choice) => choice.value.replace(/\s+/g, ''))
    expect(new Set(values).size).toBe(4)
    expect(values).toContain(problem.answer.replace(/\s+/g, ''))
  }
  const spokenLines = problem.speech.map((line) => applyTts(line, rules))
  const spoken = spokenLines.join('\n')
  expect(spoken).not.toContain('센치미터이니까')
  expect(spoken).not.toContain('센티미터이니까')
  expect(spoken).not.toContain('면?')
  for (const line of spokenLines) {
    expect(line).not.toMatch(/니까\s*그리고/)
    expect(line).not.toMatch(/니까[\s\S]*니까/)
    expect(line.trim()).toMatch(/[.?]$/)
    expect(line).not.toMatch(/[013678]야/)
    expect(line).not.toMatch(/[013678]라서/)
    expect(line).not.toMatch(/[2459]이야/)
    expect(line).not.toMatch(/이다\./)
    expect(line).not.toMatch(/한다\./)
    expect(line).not.toContain('이어서 계산하면')
  }
  for (let index = 1; index < spokenLines.length; index += 1) {
    expect(spokenLines[index]).not.toBe(spokenLines[index - 1])
  }
  const narration = problem.narration
  const gradeCode = String(problem.unitId || '').split('-')[0]
  if (gradeCode !== 'm2') {
    const closingNumber = (line) => {
      const found = [...line.matchAll(/마이너스\d+|\d+/g)]
      return found.length ? found[found.length - 1][0] : ''
    }
    const statesResult = (line) => /(마이너스\d+|\d+)(이야|야)\.?$/.test(line.trim())
    const hasOperation = (line) => /더하|빼|곱하|나누|제곱/.test(line)
    const lastCalc = spokenLines[narration.answerAt - 1] || ''
    const answerLine = spokenLines[narration.answerAt] || ''
    const number = closingNumber(lastCalc)
    const restates = Boolean(number && number === closingNumber(answerLine) && statesResult(lastCalc) && statesResult(answerLine) && !hasOperation(answerLine))
    expect(restates, `${lastCalc} / ${answerLine}`).toBe(false)
    const idea = spokenLines[narration.calcFrom - 1] || ''
    const tip = spokenLines[narration.answerAt + 1] || ''
    const compact = (line) => line.replace(/마이너스/g, '').replace(/\d+/g, '').replace(/[^\uac00-\ud7a3]/g, '')
    const ideaText = compact(idea)
    const tipText = compact(tip)
    if (ideaText.length >= 6 && tipText.length >= 6) {
      let repeated = ''
      for (let size = Math.min(12, ideaText.length); size >= 6 && !repeated; size -= 1) {
        for (let start = 0; start + size <= ideaText.length; start += 1) {
          const piece = ideaText.slice(start, start + size)
          if (tipText.includes(piece)) {
            repeated = piece
            break
          }
        }
      }
      expect(repeated, `${idea} / ${tip}`).toBe('')
    }
    for (const line of spokenLines) {
      expect(line, line).not.toMatch(/-\d/)
      expect(line, line).not.toMatch(/[A-Za-z()]/)
    }
  }
  expect(narration.answerAt).toBeGreaterThan(narration.calcFrom)
  const calcLines = spokenLines.slice(narration.calcFrom, narration.answerAt)
  for (const line of calcLines) expect(line, line).toMatch(/\d/)
  const calcText = calcLines.join('\n')
  const answerText = spokenLines[narration.answerAt]
  expect(narration.calcMarks.some((mark) => calcText.includes(mark))).toBe(true)
  for (const mark of narration.answerMarks) expect(answerText).toContain(mark)
  const captions = buildCaptions(problem, academy)
  expect(captions.youtube).not.toMatch(/학원|청주|상담|https?:\/\/|당근|네이버/)
  expect(captions.youtube).toContain(academy.channelName)
  expect(captions.place).toContain(academy.placeLine)
  const shorts = buildShorts(problem, rules)
  expect(shorts.seconds).toBeGreaterThanOrEqual(15)
  expect(shorts.seconds).toBeLessThanOrEqual(40)
  expect(shorts.scenes[0].end).toBe(3)
  expect(shorts.scenes[0].role).toBe('hook')
}

describe('오늘의 문제 생성기', () => {
  const types = allTypes()

  it('학년마다 단원 유형이 3개 이상이다', () => {
    const byGrade = new Map()
    for (const type of types) {
      if (!byGrade.has(type.grade)) byGrade.set(type.grade, new Map())
      const counts = byGrade.get(type.grade)
      counts.set(type.unitId, (counts.get(type.unitId) || 0) + 1)
    }
    expect(byGrade.get('m1').size).toBe(10)
    expect(byGrade.get('m2').size).toBe(11)
    expect(byGrade.get('m3').size).toBe(8)
    expect(byGrade.get('h1').size).toBe(12)
    for (const counts of byGrade.values()) {
      for (const count of counts.values()) expect(count).toBeGreaterThanOrEqual(3)
    }
  })

  for (const type of types) {
    for (const level of levels) {
      it(`${type.unitName} · ${type.name} · ${level} 200회`, () => {
        for (let i = 0; i < 200; i += 1) {
          let problem
          try {
            problem = type.generate(rngFrom(`${type.id}|${level}|${i}`), level, {
              rng: rngFrom(`${type.id}|${level}|${i}`),
              level,
              unitId: type.unitId,
              unitName: type.unitName,
            })
          } catch (error) {
            throw new Error(`${type.id} ${level} #${i} 생성 실패: ${error.message}`)
          }
          try {
            check(problem)
          } catch (error) {
            throw new Error(`${type.id} ${level} #${i} ${JSON.stringify(problem.params)} ${error.message}`)
          }
        }
      })
    }
  }

  it('같은 날, 같은 단원이면 같은 문제다', () => {
    const first = dailyProblem({ date: '2026-12-08', unitId: 'm2-pythagoras', attempt: 0, level: 'mid' })
    const second = dailyProblem({ date: '2026-12-08', unitId: 'm2-pythagoras', attempt: 0, level: 'mid' })
    expect(second.stemText).toBe(first.stemText)
    expect(second.answer).toBe(first.answer)
    let changed = 0
    for (let day = 1; day <= 24; day += 1) {
      const date = `2026-04-${String(day).padStart(2, '0')}`
      const original = dailyProblem({ date, unitId: 'm2-rational', attempt: 0, level: 'mid' })
      const twin = dailyProblem({ date, unitId: 'm2-rational', attempt: 1, level: 'mid' })
      expect(twin.typeId).toBe(original.typeId)
      if (twin.stemText !== original.stemText) changed += 1
    }
    expect(changed).toBeGreaterThan(18)
    for (const unitId of ['m1-linear', 'm3-trig', 'h1-matrix']) {
      const base = dailyProblem({ date: '2026-12-08', unitId, attempt: 0, level: 'mid' })
      const again = dailyProblem({ date: '2026-12-08', unitId, attempt: 0, level: 'mid' })
      const otherLevel = dailyProblem({ date: '2026-12-08', unitId, attempt: 0, level: 'high' })
      const twin = dailyProblem({ date: '2026-12-08', unitId, attempt: 1, level: 'mid' })
      expect(again.answer).toBe(base.answer)
      expect(again.stemText).toBe(base.stemText)
      expect(otherLevel.typeId).toBe(base.typeId)
      expect(twin.typeId).toBe(base.typeId)
      expect(twin.attempt).toBe(1)
    }
  })
})
