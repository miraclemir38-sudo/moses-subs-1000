import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { presetSheet, customSheet } from '../diagnose/lib/assemble.js'
import { ALL_ITEMS } from '../diagnose/lib/bank/index.js'
import { ERROR_TYPES, GRADES, LEVELS, LOGO_URL, TERMS, UNITS, unitsFor } from '../diagnose/lib/curriculum.js'
import { runCheck } from '../diagnose/lib/items.js'
import { answersMatch, normalizeAnswer } from '../diagnose/lib/normalize.js'
import { ADVICE } from '../diagnose/lib/advice.js'

const root = process.cwd()
const levels = new Set(LEVELS.map((level) => level.id))
const errors = new Set(ERROR_TYPES.map((error) => error.id))
const unitIds = new Set(UNITS.map((unit) => unit.id))

function files(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) files(path, found)
    else found.push(path)
  }
  return found
}

describe('진단 문항 은행', () => {
  it('문항마다 답, 검산, 단원, 개념, 난이도, 풀이가 있다', () => {
    const ids = new Set()
    const prompts = new Set()
    expect(ALL_ITEMS.length).toBeGreaterThanOrEqual(120)
    for (const item of ALL_ITEMS) {
      expect(ids.has(item.id), item.id).toBe(false)
      ids.add(item.id)
      expect(prompts.has(item.prompt), item.id).toBe(false)
      prompts.add(item.prompt)
      expect(unitIds.has(item.unitId)).toBe(true)
      expect(levels.has(item.level)).toBe(true)
      expect(item.concept.length).toBeGreaterThan(1)
      expect(item.solution.length).toBeGreaterThanOrEqual(2)
      expect(item.answer.length).toBeGreaterThan(0)
      expect(answersMatch(runCheck(item.check), item.answer)).toBe(true)
      expect(ADVICE[item.unitId], item.unitId).toBeTruthy()
      if (item.kind === 'choice') {
        expect(item.choices).toHaveLength(5)
        const correct = item.choices.filter((choice) => choice.correct)
        expect(correct).toHaveLength(1)
        expect(answersMatch(correct[0].value, item.answer)).toBe(true)
        const values = item.choices.map((choice) => normalizeAnswer(choice.value))
        expect(new Set(values).size).toBe(5)
        for (const choice of item.choices.filter((entry) => !entry.correct)) {
          expect(errors.has(choice.mistakeKind)).toBe(true)
          expect(choice.mistake.length).toBeGreaterThan(3)
          expect(answersMatch(choice.value, item.answer)).toBe(false)
        }
      } else {
        expect(item.accept.some((answer) => answersMatch(answer, item.answer))).toBe(true)
      }
    }
  })

  it('학년·시기·버전마다 15문항, 이전 학년 5문항, 하4 중7 상4이다', () => {
    for (const grade of GRADES) {
      for (const term of TERMS) {
        const sheets = ['A', 'B'].map((track) => presetSheet(grade.id, term.id, track))
        for (const sheet of sheets) {
          expect(sheet.items).toHaveLength(15)
          expect(sheet.code).toBe(`${grade.code}-${term.code}-${sheet.track}`)
          expect(sheet.items.filter((item) => item.role === 'prior')).toHaveLength(5)
          expect(sheet.items.filter((item) => item.level === 'low')).toHaveLength(4)
          expect(sheet.items.filter((item) => item.level === 'mid')).toHaveLength(7)
          expect(sheet.items.filter((item) => item.level === 'high')).toHaveLength(4)
          expect(sheet.items.filter((item) => item.kind === 'choice').length).toBeGreaterThanOrEqual(4)
          expect(sheet.items.filter((item) => item.kind === 'short').length).toBeGreaterThanOrEqual(4)
          const numbers = sheet.items.map((item) => item.number)
          expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
        }
        const [left, right] = sheets
        expect(left.items.map((item) => item.id).some((id) => right.items.some((item) => item.id === id))).toBe(false)
        const count = (sheet, key) => {
          const map = {}
          for (const item of sheet.items) map[item[key]] = (map[item[key]] || 0) + 1
          return map
        }
        expect(count(left, 'unitId')).toEqual(count(right, 'unitId'))
        expect(count(left, 'level')).toEqual(count(right, 'level'))
        expect(count(left, 'kind')).toEqual(count(right, 'kind'))
      }
    }
  })

  it('같은 학년의 A와 B는 문항을 공유하지 않고, 맞춤 단원은 고른 단원만 담는다', () => {
    for (const grade of GRADES) {
      const a = new Set(ALL_ITEMS.filter((item) => item.grade === grade.id && item.track === 'A').map((item) => item.id))
      for (const item of ALL_ITEMS.filter((entry) => entry.grade === grade.id && entry.track === 'B')) {
        expect(a.has(item.id)).toBe(false)
      }
    }
    const lateUnits = unitsFor('m1', 'late').map((unit) => unit.id)
    const custom = customSheet('m1', 'A', lateUnits)
    expect(custom.code).toBe(presetSheet('m1', 'late', 'A').code)
    const onlyFactor = customSheet('m1', 'A', ['e-frac', 'm1-factor'])
    expect(onlyFactor.items.length).toBeLessThanOrEqual(15)
    expect(onlyFactor.items.every((item) => item.unitId === 'e-frac' || item.unitId === 'm1-factor')).toBe(true)
    expect(onlyFactor.code.startsWith('M1-C-A-')).toBe(true)
  })

  it('로고는 공식 주소만 쓰고, 진단 폴더에 교습비와 전송 코드가 없다', () => {
    expect(LOGO_URL).toBe('https://i.ibb.co/FkKHd5BJ/logo.png')
    const text = files(join(root, 'diagnose')).map((path) => readFileSync(path, 'utf8')).join('\n')
    expect(text).not.toMatch(/교습비|수강료|등록금/)
    expect(text).not.toMatch(/fetch\s*\(|XMLHttpRequest|sendBeacon/)
    expect(text).not.toMatch(/i\.ibb\.co\/(?!FkKHd5BJ)/)
    expect(relative(root, join(root, 'index.html'))).toBe('index.html')
    expect(readFileSync(join(root, 'index.html'), 'utf8')).not.toContain('/diagnose/')
  })
})
