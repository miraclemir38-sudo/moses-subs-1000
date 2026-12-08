import { int, pick } from '../rng.js'
import { formatPoly, ineqAnswer, solveLinearIneq } from '../math.js'
import { finish } from '../problem.js'

const OPS = ['<', '>', '≤', '≥']
const TEX_OP = { '<': '<', '>': '>', '≤': '\\leq', '≥': '\\geq' }

function showOp(op) {
  return { '<': '<', '>': '>', '≤': '≤', '≥': '≥' }[op]
}

function ineqTex(leftA, leftB, rightA, rightB, op) {
  const left = formatPoly(leftA, leftB)
  const right = rightA === 0 ? String(rightB) : formatPoly(rightA, rightB)
  return { tex: `${left} ${TEX_OP[op]} ${right}`, plain: `${left} ${showOp(op)} ${right}` }
}

export function ineqPos(rng, level, ctx) {
  const op = pick(rng, OPS)
  const k = level === 'low' ? int(rng, 1, 8) : int(rng, -5, 8)
  const p = level === 'low' ? pick(rng, [1, 2]) : int(rng, 2, 6)
  const q = level === 'low' ? 0 : int(rng, -5, 6)
  const rightA = level === 'high' ? int(rng, 1, 4) : 0
  const leftA = p + rightA
  const leftB = q
  const rightB = q + p * k
  const solved = solveLinearIneq(leftA - rightA, leftB, rightB, op)
  const answer = ineqAnswer(solved.op, solved.k)
  const view = ineqTex(leftA, leftB, rightA, rightB, op)
  return finish({ ...ctx, rng, level, typeName: '일차부등식' }, {
    typeId: 'ineq-pos',
    kind: 'inequality',
    mode: 'short',
    params: { leftA, leftB, rightA, rightB, op, p: leftA - rightA },
    parts: [
      { t: 'text', v: '다음 부등식을 푸시오.  ' },
      { t: 'tex', v: view.tex, plain: view.plain },
    ],
    answer,
    work: [{ expr: `${rightB}-(${leftB})`, result: rightB - leftB }, { expr: `(${rightB}-(${leftB}))/(${leftA - rightA})`, result: solved.k }],
    explanation: [
      { text: rightA
        ? `우변의 x항을 이항하면 ${leftA - rightA}x ${showOp(op)} ${rightB - leftB} 이다.`
        : `상수항을 정리하면 ${formatPoly(leftA, 0)} ${showOp(op)} ${rightB - leftB} 이다.` },
      ...(level !== 'low' ? [{ text: `x의 계수 ${leftA - rightA}로 나누면 ${answer} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '계수가 양수이므로 부등호의 방향은 바뀌지 않는다.' }] : []),
    ],
    speech: [
      '일차부등식은 등식처럼 정리하되, 음수를 곱하거나 나눌 때만 부등호가 뒤집혀.',
      `이 문제의 계수는 양수라서 방향은 그대로야. 해는 ${answer}이야.`,
      level !== 'low' ? '양변에서 상수항과 엑스항을 각각 한쪽으로 모아.' : '양변을 계수로 나누면 돼.',
      level === 'high' ? '양쪽에 엑스가 있으면 먼저 한쪽으로 모아. 계수가 양수인지 확인하고 나눠.' : '계수만 보고 방향을 정해.',
    ],
    hook: '부등호 방향을 지켜야 해가 맞다.',
    visual: view.plain,
    caption: '일차부등식의 해',
  })
}

export function ineqFlip(rng, level, ctx) {
  const op = pick(rng, OPS)
  const mag = level === 'low' ? pick(rng, [1, 2]) : int(rng, 2, 5)
  const p = -mag
  const k = int(rng, -4, 6)
  const q = level === 'low' ? 0 : int(rng, -4, 5)
  const shift = level === 'high' ? int(rng, 1, mag) : 0
  const leftA = p + shift
  const rightA = shift
  const leftB = q
  const rightB = q + p * k
  const solved = solveLinearIneq(p, q, rightB, op)
  const answer = ineqAnswer(solved.op, solved.k)
  const view = ineqTex(leftA, leftB, rightA, rightB, op)
  return finish({ ...ctx, rng, level, typeName: '부등호가 바뀌는 부등식' }, {
    typeId: 'ineq-flip',
    kind: 'inequality',
    mode: 'short',
    params: { leftA, leftB, rightA, rightB, op, p },
    parts: [
      { t: 'text', v: '다음 부등식을 푸시오.  ' },
      { t: 'tex', v: view.tex, plain: view.plain },
    ],
    answer,
    work: [{ expr: `(${rightB}-(${leftB}))/(${p})`, result: k }],
    explanation: [
      { text: `x의 계수가 ${p}이므로 양변을 이 계수로 나누면 부등호가 바뀐다.` },
      ...(level !== 'low' ? [{ text: `경계값은 ${k}이고, 해는 ${answer} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '이항으로 x항을 모은 뒤에도 계수가 음수이면 나눌 때 방향을 바꾼다.' }] : []),
    ],
    speech: [
      '엑스 앞의 계수가 음수면, 나눌 때 부등호를 뒤집어야 해.',
      `정리하면 계수가 ${p}이야.`,
      `그래서 해는 ${answer}이야.`,
      level === 'high' ? '양쪽에 엑스가 있어도 먼저 모은 다음, 마지막 계수의 부호를 봐.' : '음수로 나누면 방향이 바뀌어.',
    ],
    hook: '음수로 나누면 부등호는 뒤집힌다.',
    visual: view.plain,
    caption: '부등호가 바뀌는 일차부등식',
  })
}

export function ineqCount(rng, level, ctx) {
  if (level === 'high') {
    const k = int(rng, 2, 6)
    const coef = 2
    const add = 1
    const rhs = coef * k + add
    const lo = 0
    const count = k - lo
    const plain = `${formatPoly(coef, add)} < ${rhs}`
    return finish({ ...ctx, rng, level, typeName: '정수 해의 개수' }, {
      typeId: 'ineq-count',
      kind: 'integer',
      mode: 'choice',
      params: { coef, add, rhs, lo, k, loClosed: true, hiClosed: false, hi: k },
      parts: [
        { t: 'text', v: `부등식 ${plain} 을 만족하는 ${lo} 이상의 정수는 몇 개인지 구하시오.` },
      ],
      answer: String(count),
      distractors: [count, count - 1, count + 1, k, rhs],
      work: [{ expr: `(${rhs}-${add})/${coef}`, result: k }, { expr: `${k}-${lo}`, result: count }],
      explanation: [
        { text: `${plain} 에서 ${coef}x < ${rhs - add}, 즉 x < ${k} 이다.` },
        { text: `${lo} 이상이면서 ${k}보다 작은 정수를 센다.` },
        { text: `그 개수는 ${count}이다.` },
      ],
      speech: [
        '먼저 부등식을 풀어 엑스 범위를 정하고, 그 안의 정수만 세자.',
        `${plain} 을 풀면 엑스는 ${k}보다 작아.`,
        `${lo}부터 세면 ${count}개야.`,
        '끝 수가 포함되는지는 등호가 있는지로 정해.',
      ],
      hook: '해를 구한 뒤, 그 사이의 정수만 세면 된다.',
      visual: `${plain}, x ≥ ${lo}`,
      caption: '부등식의 정수 해',
    })
  }
  const lo = level === 'low' ? 0 : -int(rng, 1, 4)
  const hi = level === 'low' ? int(rng, 2, 6) : int(rng, 1, 6)
  const loClosed = true
  const hiClosed = level !== 'low'
  const start = lo
  const end = hiClosed ? hi : hi - 1
  const count = end - start + 1
  const left = loClosed ? '≤' : '<'
  const right = hiClosed ? '≤' : '<'
  const plain = `${lo} ${left} x ${right} ${hi}`
  return finish({ ...ctx, rng, level, typeName: '정수 해의 개수' }, {
    typeId: 'ineq-count',
    kind: 'integer',
    mode: 'choice',
    params: { lo, hi, loClosed, hiClosed },
    parts: [
      { t: 'text', v: `부등식 ${plain} 을 만족하는 정수의 개수를 구하시오.` },
    ],
    answer: String(count),
    distractors: [count, count - 1, count + 1, hi - lo, hi],
    work: [{ expr: `${end}-(${start})+1`, result: count }],
    explanation: [
      { text: `작은 쪽 ${start}부터 큰 쪽 ${end}까지 정수를 센다. 개수는 ${count}이다.` },
      ...(level === 'mid' ? [{ text: '등호가 있는 끝은 포함하고, 없는 끝은 빼야 한다. 여기서는 양쪽 모두 포함한다.' }] : []),
    ],
    speech: [
      `부등식 ${plain} 안의 정수를 세어 보자.`,
      level === 'mid' ? '등호가 있으니 양쪽 끝을 둘 다 포함해.' : '오른쪽 끝은 등호가 없으니 포함하지 않아.',
      `개수는 ${count}이야.`,
      '수직선에 점을 찍어 보면 빠뜨리지 않아.',
    ],
    hook: '등호가 있으면 그 정수도 포함이다.',
    visual: plain,
    caption: '정수 해의 개수',
  })
}

export const unit = {
  id: 'm2-inequality',
  grade: 'm2',
  semester: 1,
  name: '일차부등식',
  types: [
    { id: 'ineq-pos', name: '일차부등식', generate: ineqPos },
    { id: 'ineq-flip', name: '부등호가 바뀌는 부등식', generate: ineqFlip },
    { id: 'ineq-count', name: '정수 해의 개수', generate: ineqCount },
  ],
}
