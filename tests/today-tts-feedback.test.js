import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { readingHasBatchim } from '../today/lib/josa.js'
import { applyTts } from '../today/lib/tts.js'
import { parseFeedback } from '../dday/feedback.js'
import { applyLevel, canSubmitForm, decodeFeedback, emptySummary, encodeFeedback, exampleSummary, formBody, ingestCode, reactionsPayload, SUMMARY_KEY } from '../today/lib/feedback.js'
import { formatLevels, parseLevels, suggest } from '../today/lib/levels.js'
import { isCorrect } from '../today/lib/grade.js'
import { addAttempt, emptyRecord, parentText, streak } from '../today/lib/record.js'

function loadClassic(path) {
  const sandbox = { module: { exports: {} }, exports: {} }
  vm.runInNewContext(readFileSync(path, 'utf8'), sandbox, { filename: path })
  return sandbox.module.exports
}

const lz = loadClassic('today/vendor/lz-string.min.js')
const rules = JSON.parse(readFileSync('today/config/tts_rules.json', 'utf8'))
const feedbackConfig = JSON.parse(readFileSync('today/config/feedback.json', 'utf8'))

describe('TTS 규칙', () => {
  it('설정 파일의 규칙으로 읽기 표기를 고친다', () => {
    const raw = '길이가 6센티미터이니까 비는 2:3이고 x:15이며 3의제곱:5의제곱이다. 4배면? 직각이등변삼각형의 가로 2, 세로 6, 3x.'
    const spoken = applyTts(raw, rules)
    expect(spoken).toContain('6센치미터니까')
    expect(spoken).not.toContain('센티미터이니까')
    expect(spoken).not.toContain('센치미터이니까')
    expect(spoken).toContain('2대3')
    expect(spoken).toContain('엑스대십오')
    expect(spoken).toContain('3의제곱대5의제곱')
    expect(spoken).toContain('네 배')
    expect(spoken).not.toContain('4배')
    expect(spoken).toContain('면.')
    expect(spoken).not.toContain('면?')
    expect(spoken).toContain('직각 이등변삼각형')
    expect(spoken).not.toContain('직각이등변삼각형')
    expect(spoken).toContain('가로2')
    expect(spoken).toContain('세로6')
    expect(spoken).toContain('3엑스')
  })

  it('표식도 같은 설정으로 읽는다', () => {
    expect(applyTts('[[cm:6]]', rules)).toBe('6센치미터')
    expect(applyTts('반지름이 6센티미터이니까 넓이를 구해.', rules)).toBe('반지름이 6센치미터니까 넓이를 구해.')
    expect(applyTts('두 변이 8센치미터와 15센치미터야.', rules)).toBe('두 변이 8센치미터와 15센치미터야.')
    expect(applyTts('6cm야.', rules)).toBe('6센치미터야.')
    expect(applyTts('[[ratio:2:3]]', rules)).toBe('2대3')
    expect(applyTts('[[ratio:x:15]]', rules)).toBe('엑스대십오')
    expect(applyTts('[[ratio:3^2:5^2]]', rules)).toBe('3의제곱대5의제곱')
    expect(applyTts('[[pow:3:2]]', rules)).toBe('3의제곱')
    expect(applyTts('[[pow:5:3]]', rules)).toBe('5의세제곱')
    expect(applyTts('[[powExpr:8:x+1]]', rules)).toBe('팔의 엑스더하기1승')
    expect(applyTts('[[coef:3:x]]', rules)).toBe('3엑스')
    expect(applyTts('마이너스 엑스 빼기 3와이', rules)).toBe('마이너스엑스 빼기 3와이')
    expect(applyTts('4엑스', rules)).toBe('네 엑스')
    expect(applyTts('마이너스 4와이', rules)).toBe('마이너스 네 와이')
    expect(readingHasBatchim(0)).toBe(true)
    expect(readingHasBatchim(10)).toBe(true)
    expect(readingHasBatchim(100)).toBe(true)
    expect(readingHasBatchim(1000)).toBe(true)
    expect(readingHasBatchim(10000)).toBe(true)
    expect(readingHasBatchim(15)).toBe(false)
    expect(readingHasBatchim(2)).toBe(false)
    expect(applyTts('마이너스 7이야. 마이너스 1라서. 15야. 2야. 센치미터야.', rules)).toBe(
      '마이너스7이야. 마이너스1이라서. 15야. 2야. 센치미터야.',
    )
    expect(applyTts('[[dim:가로:2]]', rules)).toBe('가로2')
    expect(applyTts('[[times:4]]', rules)).toBe('네 배')
    expect(applyTts('[[tri:right-isosceles]]', rules)).toBe('직각 이등변삼각형')
    expect(applyTts('[[root:2]]', rules)).toBe('루트2')
    expect(applyTts('루트 12이다.', rules)).toBe('루트12이다.')
    expect(applyTts('√8이다.', rules)).toBe('루트8이다.')
    expect(applyTts('엑스 제곱이다.', rules)).toBe('엑스제곱이다.')
    expect(applyTts('와이 세제곱이다.', rules)).toBe('와이세제곱이다.')
    expect(applyTts('x^2이다.', rules)).toBe('엑스제곱이다.')
    expect(applyTts('sin 30도.', rules)).toBe('사인 30도.')
    expect(applyTts('cos 60도.', rules)).toBe('코사인 60도.')
    expect(applyTts('tan 45도.', rules)).toBe('탄젠트 45도.')
    expect(applyTts('i의 제곱은 i^2이다.', rules)).toBe('아이의 제곱은 아이제곱이다.')
  })
})

describe('피드백 집계', () => {
  const thresholds = feedbackConfig.thresholds

  it('기준값은 설정 파일에 있다', () => {
    expect(feedbackConfig.form.actionUrl).toBe('')
    for (const value of Object.values(feedbackConfig.form.entries)) expect(value).toBe('')
    expect(thresholds.minSample).toBe(5)
    expect(thresholds.down).toEqual({ hardRate: 0.5, maxAccuracy: 0.5 })
    expect(thresholds.up).toEqual({ easyRate: 0.6, minAccuracy: 0.85 })
    expect(SUMMARY_KEY).toBe('moses_today_feedback_summary')
  })

  it('표본이 적으면 수준을 말하지 않는다', () => {
    expect(suggest({ easy: 0, ok: 0, hard: 4, like: 0, answered: 4, correct: 0 }, 'mid', thresholds)).toBe('insufficient')
  })

  it('어려움이 많고 정답률이 낮으면 한 단계 내린다', () => {
    expect(suggest({ easy: 0, ok: 2, hard: 8, like: 0, answered: 10, correct: 3 }, 'mid', thresholds)).toBe('down')
    expect(suggest({ easy: 0, ok: 5, hard: 5, like: 0, answered: 10, correct: 5 }, 'mid', thresholds)).toBe('hold')
    expect(suggest({ easy: 0, ok: 0, hard: 5, like: 0, answered: 5, correct: 2 }, 'low', thresholds)).toBe('hold')
  })

  it('쉬움이 많고 정답률이 높으면 한 단계 올린다', () => {
    expect(suggest({ easy: 8, ok: 1, hard: 1, like: 0, answered: 10, correct: 9 }, 'mid', thresholds)).toBe('up')
    expect(suggest({ easy: 6, ok: 4, hard: 0, like: 0, answered: 10, correct: 8 }, 'mid', thresholds)).toBe('hold')
    expect(suggest({ easy: 8, ok: 1, hard: 1, like: 0, answered: 10, correct: 9 }, 'high', thresholds)).toBe('hold')
  })

  it('바꾼 기준값을 따른다', () => {
    const custom = { minSample: 2, down: { hardRate: 0.9, maxAccuracy: 0.1 }, up: { easyRate: 0.9, minAccuracy: 0.99 } }
    expect(suggest({ easy: 0, ok: 2, hard: 8, like: 0, answered: 10, correct: 3 }, 'mid', custom)).toBe('hold')
  })

  it('같은 코드는 한 번만 센다', () => {
    const code = encodeFeedback(reactionsPayload([
      { unitId: 'm2-pythagoras', typeId: 'pyth-hyp', date: '2026-12-08', correct: false, ease: 'hard', like: true },
      { unitId: 'm2-pythagoras', typeId: 'pyth-hyp', date: '2026-12-08', correct: true, ease: 'ok', like: false },
    ], 'batch-1'), lz)
    const first = ingestCode(emptySummary(), code, { lz, thresholds, levels: {}, now: '2026-12-08T00:00:00.000Z' })
    const second = ingestCode(first.summary, code, { lz, thresholds, levels: {}, now: '2026-12-08T01:00:00.000Z' })
    expect(first.added).toBe(true)
    expect(second.added).toBe(false)
    expect(second.reason).toBe('duplicate')
    const stat = second.summary.detail['m2-pythagoras/pyth-hyp']
    expect(stat.hard).toBe(1)
    expect(stat.ok).toBe(1)
    expect(stat.like).toBe(1)
    expect(stat.answered).toBe(2)
    expect(stat.correct).toBe(1)
    expect(stat.suggestion).toBe('insufficient')
    const parsed = parseFeedback(second.summary)
    expect(parsed.units.some((unit) => unit.name === '피타고라스')).toBe(true)
    expect(parsed.units.find((unit) => unit.name === '피타고라스').counts.mid).toBe(1)
    expect(decodeFeedback(code, lz).items).toHaveLength(2)
  })

  it('적용하면 수준이 바뀌고 링크에 실린다', () => {
    const seeded = exampleSummary()
    expect(seeded.demo).toBe(true)
    expect(seeded.detail['m2-pythagoras/pyth-hyp'].suggestion).toBe('down')
    expect(seeded.detail['m2-pythagoras/pyth-leg'].suggestion).toBe('up')
    expect(seeded.detail['m2-pythagoras/pyth-rect'].suggestion).toBe('insufficient')
    expect(seeded.units.some((unit) => unit.name === '피타고라스' && unit.counts.mid >= 0)).toBe(true)
    const applied = applyLevel(seeded, 'm2-pythagoras/pyth-hyp', 'low', thresholds, '2026-12-08T00:00:00.000Z')
    expect(applied.demo).toBe(false)
    expect(applied.detail['m2-pythagoras/pyth-hyp'].level).toBe('low')
    const link = formatLevels({ 'm2-pythagoras/pyth-hyp': 'low', 'm2-pythagoras/pyth-leg': 'mid' })
    expect(parseLevels(link)).toEqual({ 'm2-pythagoras/pyth-hyp': 'low' })
  })

  it('구글 폼은 주소가 있을 때만 만든다', () => {
    expect(canSubmitForm(feedbackConfig.form)).toBe(false)
    expect(canSubmitForm({ actionUrl: 'https://example.com/forms/x', entries: {} })).toBe(false)
    const config = {
      actionUrl: 'https://docs.google.com/forms/d/e/demo/formResponse',
      entries: { unitId: 'entry.1', ease: '2', like: '' },
    }
    expect(canSubmitForm(config)).toBe(true)
    const body = formBody(config, { unitId: 'm2-quad', typeId: 'quad-para', date: '2026-12-08', correct: true, ease: 'ok', like: false })
    expect(body.get('entry.1')).toBe('m2-quad')
    expect(body.get('entry.2')).toBe('ok')
    expect(body.get('entry.like')).toBeNull()
  })
})

describe('채점과 기록', () => {
  it('같은 답을 다른 표기로 인정한다', () => {
    expect(isCorrect('inequality', 'x < 3', 'x<3')).toBe(true)
    expect(isCorrect('fraction', '2/4', '1/2')).toBe(true)
    expect(isCorrect('pair', '(2,3)', '(2, 3)')).toBe(true)
    expect(isCorrect('linear', 'y = 2x - 1', 'y=2x-1')).toBe(true)
    expect(isCorrect('slope', '2,-3', '2, -3')).toBe(true)
  })

  it('연속 출석과 학부모 문구를 계산한다', () => {
    let record = emptyRecord()
    record = addAttempt(record, { date: '2026-12-07', unitId: 'm2-quad', typeId: 'quad-para', correct: true, given: '110', answer: '110', stem: '각' })
    record = addAttempt(record, { date: '2026-12-08', unitId: 'm2-quad', typeId: 'quad-para', correct: false, given: '70', answer: '110', stem: '각' })
    expect(streak(record, '2026-12-08')).toBe(2)
    expect(streak(record, '2026-12-09')).toBe(2)
    const text = parentText(record, '2026-12-08')
    expect(text).toContain('정답률')
    expect(text).toContain('연속 출석 2일')
    expect(text).not.toMatch(/홍길동|학생이름/)
  })
})
