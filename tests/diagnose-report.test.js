import { describe, expect, it } from 'vitest'
import { presetSheet } from '../diagnose/lib/assemble.js'
import { demoDraft } from '../diagnose/lib/demo.js'
import { judge, resolveMark } from '../diagnose/lib/grade.js'
import { answersMatch } from '../diagnose/lib/normalize.js'
import { buildReport, THRESHOLDS } from '../diagnose/lib/report.js'
import { clearReports, loadState, upsertReport, writeState } from '../diagnose/lib/storage.js'

function memory() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

function fill(sheet, make) {
  const marks = {}
  for (const item of sheet.items) marks[item.id] = make(item)
  return marks
}

describe('진단 리포트', () => {
  const sheet = presetSheet('m1', 'late', 'A')

  it('모두 맞으면 내신 상위이고 학습 순서는 3~5개다', () => {
    const report = buildReport(sheet, fill(sheet, () => ({ verdict: 'right' })))
    expect(report.percent).toBe(100)
    expect(report.level).toBe('내신 상위')
    expect(report.style.id).toBe('steady')
    expect(report.priorGaps).toEqual([])
    expect(report.steps.length).toBeGreaterThanOrEqual(3)
    expect(report.steps.length).toBeLessThanOrEqual(5)
  })

  it('하 문항을 절반 미만으로 맞으면 총점이 높아도 기초다', () => {
    const report = buildReport(sheet, fill(sheet, (item) => (
      item.level === 'low' ? { verdict: 'wrong', errorType: 'concept' } : { verdict: 'right' }
    )))
    expect(report.percent).toBeGreaterThan(THRESHOLDS.foundationPercent)
    expect(report.level).toBe('기초')
    expect(report.style.label).toBe('개념 부족형')
  })

  it('계산 실수가 개념보다 많으면 실수형이다', () => {
    const conceptId = sheet.items.find((item) => item.level === 'mid' && item.role === 'prior').id
    let slips = 0
    const report = buildReport(sheet, fill(sheet, (item) => {
      if (item.level === 'high' && slips < 3) {
        slips += 1
        return { verdict: 'wrong', errorType: 'slip' }
      }
      if (item.id === conceptId) return { verdict: 'wrong', errorType: 'concept' }
      return { verdict: 'right' }
    }))
    expect(report.style.label).toBe('실수형')
    expect(report.level).toBe('내신 중위')
    expect(report.steps[0]).toContain('오답')
  })

  it('부분 점수는 0.5, 무응답은 0이고 이전 학년 공백을 가린다', () => {
    const prior = sheet.items.find((item) => item.role === 'prior')
    const others = sheet.items.filter((item) => item.id !== prior.id)
    const blank = others[others.length - 1]
    const partial = others[others.length - 2]
    const report = buildReport(sheet, fill(sheet, (item) => {
      if (item.id === prior.id) return { verdict: 'wrong', errorType: 'concept' }
      if (item.id === blank.id) return { verdict: 'blank' }
      if (item.id === partial.id) return { verdict: 'partial', errorType: 'slip' }
      return { verdict: 'right' }
    }))
    expect(report.points).toBe(12.5)
    expect(report.priorGaps.map((gap) => gap.unitId)).toContain(prior.unitId)
    expect(report.results.find((result) => result.itemId === blank.id).points).toBe(0)
    expect(report.results.find((result) => result.itemId === partial.id).points).toBe(0.5)
  })

  it('선다 오답 번호는 그 보기의 실수 유형으로 자동 판정한다', () => {
    const item = sheet.items.find((entry) => entry.kind === 'choice')
    const index = item.choices.findIndex((choice) => !choice.correct)
    const wrong = resolveMark(item, { input: String(index + 1) })
    expect(wrong.verdict).toBe('wrong')
    expect(wrong.errorType).toBe(item.choices[index].mistakeKind)
    expect(wrong.mistake).toBe(item.choices[index].mistake)
    const right = resolveMark(item, { input: '①②③④⑤'[item.choices.findIndex((choice) => choice.correct)] })
    expect(right.verdict).toBe('right')
    expect(judge(item, item.answer).auto).toBe('right')
  })

  it('단답은 공백과 기호만 다르면 맞고, 약분하지 않은 분수는 그대로 둔다', () => {
    expect(answersMatch('2√3', '2sqrt(3)')).toBe(true)
    expect(answersMatch('5/3', '5 / 3')).toBe(true)
    expect(answersMatch(' -1/2-(3/2)i ', '-1/2-(3/2)i')).toBe(true)
    expect(answersMatch('10/4', '5/2')).toBe(false)
    const short = sheet.items.find((item) => item.kind === 'short')
    expect(resolveMark(short, { input: `  ${short.answer} ` }).verdict).toBe('right')
    expect(resolveMark(short, {}).verdict).toBe('blank')
  })

  it('예시 리포트는 중2 기말 A이고 저장하지 않아도 수준이 나온다', () => {
    const draft = demoDraft()
    expect(draft.demo).toBe(true)
    expect(draft.name).toBe('예시')
    expect(draft.code).toBe('M2-L-A')
    const report = buildReport(presetSheet('m2', 'late', 'A'), draft.marks)
    expect(report.level).toBe('내신 중위')
    expect(report.style.label).toBe('개념 부족형')
    expect(report.priorGaps.length).toBeGreaterThan(0)
    expect(report.steps.length).toBeGreaterThanOrEqual(3)
  })

  it('리포트 저장과 삭제는 이 기기 저장소 안에서만 일어난다', () => {
    const storage = memory()
    let state = loadState(storage)
    state = upsertReport(state, {
      id: 'r1',
      code: 'M1-L-A',
      name: '민준',
      marks: {},
      createdAt: '2026-03-02T00:00:00.000Z',
    })
    writeState(storage, state)
    expect(loadState(storage).reports).toHaveLength(1)
    expect(loadState(storage).reports[0].name).toBe('민준')
    writeState(storage, clearReports(loadState(storage)))
    expect(loadState(storage).reports).toEqual([])
  })
})
