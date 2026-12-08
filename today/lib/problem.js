import { makeChoices, nearbyInt } from './choices.js'
import { formatFrac, texFrac, formatPoly, formatMono, texMono, formatLinear } from './math.js'

const STEP = { low: 1, mid: 2, high: 3 }

function choiceView(kind, value) {
  if (kind === 'fraction') {
    if (!value.includes('/')) return { value, label: value, tex: value }
    const [n, d] = value.split('/').map(Number)
    return { value, label: value, tex: texFrac(n, d) }
  }
  if (kind === 'inequality') {
    const shown = value.replace(/^(x)(≤|≥|<|>)(-?\d+)$/, '$1 $2 $3')
    const tex = shown
      .replace('≤', '\\leq')
      .replace('≥', '\\geq')
    return { value, label: shown, tex }
  }
  if (kind === 'pair') return { value, label: value, tex: value.replace(', ', ',\\ ') }
  if (kind === 'poly' || kind === 'mono' || kind === 'linear' || kind === 'expr') {
    const tex = value
      .replace(/x\^(\d+)/g, 'x^{$1}')
      .replace(/y\^(\d+)/g, 'y^{$1}')
    return { value, label: value, tex }
  }
  if (kind === 'slope') return { value, label: value, tex: value }
  return { value, label: value, tex: value }
}

function invent(kind, offset, answer) {
  if (kind === 'fraction') {
    if (!answer.includes('/')) return String(Number(answer) + offset + 1)
    const [n, d] = answer.split('/').map(Number)
    return formatFrac(n + offset, d + 1)
  }
  if (kind === 'inequality') {
    const match = answer.match(/^(x)(≤|≥|<|>)(-?\d+)$/)
    if (!match) return null
    const ops = ['<', '>', '≤', '≥']
    const op = ops[offset % ops.length]
    const k = Number(match[3]) + Math.ceil(offset / 4)
    return `x${op}${k}`
  }
  if (kind === 'pair') {
    const match = answer.match(/^\((-?\d+), (-?\d+)\)$/)
    if (!match) return null
    return `(${Number(match[1]) + offset}, ${Number(match[2]) - offset})`
  }
  if (kind === 'slope') {
    const match = answer.match(/^(-?\d+), (-?\d+)$/)
    if (!match) return null
    return `${Number(match[1]) + offset}, ${Number(match[2])}`
  }
  if (kind === 'integer') return nearbyInt(offset, answer)
  return `${answer}+${offset}`
}

export function markExpr(answer) {
  return String(answer)
    .replaceAll('x', '엑스')
    .replaceAll('y', '와이')
    .replaceAll('^2', '제곱')
    .replaceAll('^3', '세제곱')
    .replace(/(?<!\d)4(엑스|와이)/g, '네 $1')
}

export function sayNumber(n) {
  return n < 0 ? `마이너스 ${Math.abs(n)}` : String(n)
}

export function lesson({ setup, idea, calc, answer, tip, calcMarks, answerMarks }) {
  if (!setup?.length || !idea?.length || !calc?.length || !answer) {
    throw new Error('대본은 상황, 아이디어, 계산, 답이 모두 있어야 한다')
  }
  if (!calcMarks?.length || !answerMarks?.length) throw new Error('대본 검산 표식이 없다')
  const speech = [...setup, ...idea, ...calc, answer, ...(tip ? [tip] : [])]
  return {
    speech,
    narration: {
      calcFrom: setup.length + idea.length,
      answerAt: setup.length + idea.length + calc.length,
      calcMarks: calcMarks.map(String),
      answerMarks: answerMarks.map(String),
    },
  }
}

export function stemText(parts) {
  return parts.map((part) => (part.t === 'tex' ? part.plain || part.v : part.v)).join('')
}

export function finish(ctx, spec) {
  const steps = STEP[ctx.level]
  if (steps == null) throw new Error(`난이도 ${ctx.level}`)
  const choices =
    spec.mode === 'short'
      ? null
      : makeChoices(ctx.rng, spec.answer, spec.distractors || [], (offset, answer) =>
          invent(spec.kind, offset, answer),
        ).map((value) => choiceView(spec.kind, value))
  if (choices) {
    const keys = new Set(choices.map((choice) => choice.value.replace(/\s+/g, '')))
    if (keys.size !== choices.length) throw new Error(`보기 중복 ${spec.typeId}`)
    if (!choices.some((choice) => choice.value === spec.answer)) throw new Error(`정답 보기 없음 ${spec.typeId}`)
  }
  const explanation = [
    ...spec.explanation,
    { text: `정답은 ${spec.answer}이다.` },
  ]
  return {
    unitId: ctx.unitId,
    unitName: ctx.unitName,
    typeId: spec.typeId,
    typeName: ctx.typeName,
    level: ctx.level,
    steps,
    kind: spec.kind,
    mode: spec.mode,
    parts: spec.parts,
    stemText: stemText(spec.parts),
    figure: spec.figure || null,
    choices,
    answer: spec.answer,
    explanation,
    explanationFinal: spec.answer,
    speech: spec.speech,
    narration: spec.narration,
    hook: spec.hook,
    visual: spec.visual,
    caption: spec.caption,
    params: { ...spec.params, steps },
    work: spec.work || [],
  }
}

export { formatPoly, formatMono, texMono, formatLinear, texFrac }
