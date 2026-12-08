import { answersMatch } from './normalize.js'

const POINTS = { right: 1, partial: 0.5, wrong: 0, blank: 0 }
const CIRCLED = '①②③④⑤'

export function judge(item, input) {
  const raw = String(input ?? '').trim()
  if (!raw) return { auto: null, mistakeKind: null, mistake: null }
  if (item.kind === 'choice') {
    const token = raw.replace(/[①②③④⑤]/g, (ch) => String(CIRCLED.indexOf(ch) + 1))
    const index = Number(token)
    if (Number.isInteger(index) && index >= 1 && index <= item.choices.length && String(index) === token) {
      const choice = item.choices[index - 1]
      return {
        auto: choice.correct ? 'right' : 'wrong',
        mistakeKind: choice.correct ? null : choice.mistakeKind,
        mistake: choice.correct ? null : choice.mistake,
      }
    }
    const found = item.choices.find((choice) => answersMatch(choice.value, raw))
    if (found) {
      return {
        auto: found.correct ? 'right' : 'wrong',
        mistakeKind: found.correct ? null : found.mistakeKind,
        mistake: found.correct ? null : found.mistake,
      }
    }
    return { auto: 'wrong', mistakeKind: null, mistake: null }
  }
  const ok = item.accept.some((answer) => answersMatch(answer, raw))
  return { auto: ok ? 'right' : 'wrong', mistakeKind: null, mistake: null }
}

export function resolveMark(item, mark = {}) {
  const judged = judge(item, mark.input)
  let verdict = mark.verdict || null
  if (!verdict) {
    if (judged.auto === 'right') verdict = 'right'
    else if (judged.auto === 'wrong') verdict = 'wrong'
    else verdict = 'blank'
  }
  if (!Object.prototype.hasOwnProperty.call(POINTS, verdict)) throw new Error(`판정 ${verdict}`)
  const errorType = verdict === 'right' || verdict === 'blank' ? null : mark.errorType || judged.mistakeKind || null
  return {
    itemId: item.id,
    number: item.number,
    unitId: item.unitId,
    unitName: item.unitName,
    role: item.role,
    level: item.level,
    concept: item.concept,
    verdict,
    points: POINTS[verdict],
    errorType,
    mistake: verdict === 'wrong' || verdict === 'partial' ? mark.mistakeNote || judged.mistake || null : null,
    auto: judged.auto,
  }
}
