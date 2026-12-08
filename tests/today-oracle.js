import { formatExpExpr, formatFrac, formatLinear, formatMono, formatPoly, ineqAnswer, pairAnswer } from '../today/lib/math.js'

const FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }
const ONE = {
  even: [1, 2],
  odd: [1, 2],
  multiple3: [1, 3],
  ge5: [1, 3],
  le2: [1, 3],
  prime: [1, 2],
}
const SUMS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 }

function solveIneq(p, q, r, op) {
  const k = (r - q) / p
  return { k, op: p < 0 ? FLIP[op] : op }
}

function shownIneq(s) {
  return solveIneq(s.leftA - s.rightA, s.leftB, s.rightB, s.op)
}

export function expectedAnswer(problem) {
  const s = problem.params
  if (typeof s?.formula === 'string') return String(evalMath(s.formula))
  switch (problem.typeId) {
    case 'repeating-one':
      return formatFrac(s.d, 9)
    case 'repeating-two':
      return formatFrac(s.n, 99)
    case 'finite-decimal':
      return formatFrac(s.num, s.den)
    case 'exp-product':
      return String(s.m + s.n + (s.p || 0))
    case 'exp-power':
      return String(s.m * s.n)
    case 'exp-negative':
      return String(s.base ** (s.pos - s.neg))
    case 'exp-expr':
      return formatExpExpr(s.coef, s.add)
    case 'mono-mul':
      return formatMono(s.c1 * s.c2, s.e1 + s.e2, s.f1 + s.f2)
    case 'mono-div':
      return formatMono(s.c1 / s.c2, s.e1 - s.e2, s.f1 - s.f2)
    case 'distribute': {
      let coef = 0
      let constant = 0
      for (const term of s.terms) {
        coef += term.k * term.a
        constant += term.k * term.b
      }
      return formatPoly(coef, constant)
    }
    case 'ineq-pos':
    case 'ineq-flip': {
      const solved = shownIneq(s)
      return ineqAnswer(solved.op, solved.k)
    }
    case 'ineq-count': {
      if (s.coef) return String((s.rhs - s.add) / s.coef - s.lo)
      const start = s.loClosed ? s.lo : s.lo + 1
      const end = s.hiClosed ? s.hi : s.hi - 1
      return String(end - start + 1)
    }
    case 'sys-elim':
      return pairAnswer(s.x, s.y)
    case 'sys-sub':
      return pairAnswer(s.x, s.y)
    case 'sys-word':
      return String((s.sum + s.diff) / 2)
    case 'linear-si':
      return `${s.m}, ${s.b}`
    case 'linear-two':
      return formatLinear(s.m, s.b)
    case 'linear-value':
      return String(s.m * s.k + s.b)
    case 'tri-iso':
      if (s.ask === 'vertex') return String(s.vertex)
      if (s.ask === 'exterior') return String(180 - (180 - s.vertex) / 2)
      return String((180 - s.vertex) / 2)
    case 'tri-circum':
      if (s.ask === 'central') return String(2 * s.angle)
      if (s.ask === 'inscribed') return String(s.angle)
      return String(90 - s.angle)
    case 'tri-in':
      return String(90 + (180 - s.b - s.c) / 2)
    case 'quad-para':
      if (s.ask === 'adjacent') return String(180 - s.angle)
      if (s.ask === 'opposite') return String(s.angle)
      return String(2 * s.angle)
    case 'quad-side':
      return String(s.side)
    case 'quad-rhombus':
      return String(s.side)
    case 'sim-side':
      return String(s.k * s.q)
    case 'sim-area':
      return String(s.ask === 'small' ? s.k * s.p * s.p : s.k * s.q * s.q)
    case 'sim-parallel':
      return String(problem.level === 'mid' ? s.k * s.n : s.k * s.m)
    case 'pyth-hyp':
    case 'pyth-rect':
      return String(s.c)
    case 'pyth-leg':
      return String(s.a)
    case 'pyth-iso':
      return String(s.ask === 'area' ? (s.leg * s.leg) / 2 : 2 * s.leg * s.leg)
    case 'prob-die': {
      const [num, den] = ONE[s.event]
      return formatFrac(s.complement ? den - num : num, den)
    }
    case 'prob-two':
      if (s.event === 'at-least-six') return formatFrac(11, 36)
      if (s.event === 'double') return formatFrac(6, 36)
      return formatFrac(SUMS[s.sum], 36)
    case 'prob-bag':
      return formatFrac(s.ask === 'blue' ? s.blue : s.red, s.red + s.blue)
    default:
      throw new Error(`oracle 없음 ${problem.typeId}`)
  }
}

export function assertRelations(problem) {
  const s = problem.params
  if (typeof s?.formula === 'string') {
    if (s.n != null && s.radicand != null && s.n * s.n !== s.radicand) throw new Error('제곱근 관계')
    if (s.shift != null && s.x != null && s.radicand != null && s.x + s.shift !== s.radicand) throw new Error('무리함수')
    if (s.legA != null && s.legA * s.legA + s.legB * s.legB !== s.hyp * s.hyp) throw new Error('직각 관계')
    if (Array.isArray(s.values)) {
      const sorted = [...s.values].sort((left, right) => left - right)
      const median = sorted[(sorted.length - 1) >> 1]
      if (median !== s.mid) throw new Error('중앙값')
    }
    const value = evalMath(s.formula)
    if (!Number.isInteger(value)) throw new Error('정수 정답')
    if (String(value) !== String(problem.answer)) throw new Error('공식 불일치')
    return
  }
  if (problem.typeId === 'sys-elim') {
    if (s.a * s.x + s.b * s.y !== s.r1 || s.c * s.x + s.d * s.y !== s.r2) {
      throw new Error('연립방정식이 해를 만족하지 않습니다')
    }
    if (s.a * s.d - s.b * s.c === 0) throw new Error('연립방정식의 해가 유일하지 않습니다')
  }
  if (problem.typeId === 'sys-sub') {
    if (s.p * s.x + s.q !== s.y || s.a * s.x + s.b * s.y !== s.r) throw new Error('대입이 맞지 않습니다')
  }
  if (problem.typeId === 'sys-word') {
    if ((s.sum + s.diff) % 2 !== 0) throw new Error('합과 차가 정수가 아닙니다')
  }
  if (problem.typeId === 'linear-two') {
    if (s.m * s.x1 + s.b !== s.y1 || s.m * s.x2 + s.b !== s.y2) throw new Error('두 점이 직선 위에 없습니다')
  }
  if (problem.typeId === 'tri-in' && s.a + s.b + s.c !== 180) throw new Error('삼각형 내각의 합')
  if (problem.typeId === 'quad-rhombus' && s.m * s.m + s.n * s.n !== s.side * s.side) {
    throw new Error('마름모 대각선')
  }
  if ((problem.typeId === 'pyth-hyp' || problem.typeId === 'pyth-rect' || problem.typeId === 'pyth-leg') && s.a * s.a + s.b * s.b !== s.c * s.c) {
    throw new Error('피타고라스')
  }
  if (problem.typeId === 'pyth-hyp' && problem.level === 'low' && s.c > 10) throw new Error('하 난이도 범위')
  if (problem.typeId === 'pyth-hyp' && problem.level === 'high' && s.c < 15) throw new Error('상 난이도 범위')
  if (problem.typeId === 'repeating-one' && problem.level === 'low' && s.d > 3) throw new Error('순환소수 범위')
  if (problem.typeId === 'repeating-one' && problem.level === 'high' && s.d < 4) throw new Error('순환소수 범위')
  if (problem.typeId === 'exp-product' && problem.level === 'low' && s.p !== 0) throw new Error('지수 단계')
  if (problem.typeId === 'exp-product' && problem.level === 'high' && s.p < 1) throw new Error('지수 단계')
  if (problem.typeId === 'ineq-pos' && problem.level === 'low' && (s.rightA !== 0 || s.leftB !== 0)) throw new Error('부등식 단계')
  if (problem.typeId === 'ineq-pos' && problem.level === 'high' && s.rightA <= 0) throw new Error('부등식 단계')
  if (problem.typeId === 'pyth-iso' && problem.level === 'high' && s.leg % 2 !== 0) throw new Error('넓이 정수')
  if (problem.typeId === 'exp-negative' && problem.level === 'low' && s.base ** (s.pos - s.neg) > 8) throw new Error('음의 지수 범위')
  if (problem.typeId === 'exp-negative' && problem.level === 'high' && s.base ** (s.pos - s.neg) < 16) throw new Error('음의 지수 범위')
}

export function evalMath(expr) {
  if (!/^[-+*/().\d\s]+$/.test(expr)) throw new Error(`계산식 거부 ${expr}`)
  return Function(`"use strict"; return (${expr})`)()
}
