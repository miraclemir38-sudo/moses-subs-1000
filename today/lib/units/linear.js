import { int, pick } from '../rng.js'
import { formatLinear } from '../math.js'
import { finish, lesson, sayNumber, markExpr } from '../problem.js'

function slopePair(m, b) {
  return `${m}, ${b}`
}

export function slopeIntercept(rng, level, ctx) {
  const limit = level === 'low' ? 2 : level === 'high' ? 8 : 4
  let m = int(rng, -limit, limit)
  if (m === 0) m = 1
  const b = int(rng, level === 'low' ? -3 : -8, level === 'low' ? 3 : level === 'high' ? 12 : 6)
  const answer = slopePair(m, b)
  const eq = formatLinear(m, b)
  return finish({ ...ctx, rng, level, typeName: '기울기와 y절편' }, {
    typeId: 'linear-si',
    kind: 'slope',
    mode: 'choice',
    params: { m, b },
    parts: [
      { t: 'text', v: '일차함수의 기울기와 y절편을 차례로 구하시오.  ' },
      { t: 'tex', v: eq.replace(/x/g, 'x'), plain: eq },
    ],
    answer,
    distractors: [answer, slopePair(b, m), slopePair(m, b + 1), slopePair(m + 1, b), slopePair(-m, b)],
    work: [{ expr: `${m}+0`, result: m }, { expr: `${b}+0`, result: b }],
    explanation: [
      { text: `y = ax+b에서 기울기는 ${m}, y절편은 ${b} 이다.` },
      ...(level !== 'low' ? [{ text: `x의 계수가 기울기이고, 상수항이 y절편이다.` }] : []),
      ...(level === 'high' ? [{ text: '절편이 음수이면 식은 y = ax-수로 적혀 있다. 부호까지 읽는다.' }] : []),
    ],
    ...lesson({
      setup: [`일차함수 ${eq}에서 기울기와 절편을 찾자.`],
      idea: ['엑스 앞의 수가 기울기이고, 혼자 있는 수가 와이절편이야.'],
      calc: [
        `엑스 계수는 ${sayNumber(m)}이야.`,
        `상수항은 ${sayNumber(b)}이야.`,
      ],
      answer: `기울기는 ${sayNumber(m)}이고, 와이절편은 ${sayNumber(b)}야.`,
      tip: '절편이 빼기 뒤에 있으면 부호까지 읽어.',
      calcMarks: [String(Math.abs(m))],
      answerMarks: [String(Math.abs(m)), String(Math.abs(b))],
    }),
    hook: '식만 봐도 기울기가 보인다.',
    visual: eq,
    caption: '기울기와 y절편',
  })
}

export function twoPoints(rng, level, ctx) {
  const limit = level === 'low' ? 2 : level === 'high' ? 6 : 4
  let m = int(rng, -limit, limit)
  if (m === 0) m = pick(rng, [-1, 1])
  const b = int(rng, level === 'low' ? -2 : -6, level === 'low' ? 2 : 8)
  const x1 = int(rng, -2, 2)
  let x2 = int(rng, -3, 4)
  if (x2 === x1) x2 += 1
  const y1 = m * x1 + b
  const y2 = m * x2 + b
  const answer = formatLinear(m, b)
  return finish({ ...ctx, rng, level, typeName: '두 점을 지나는 직선' }, {
    typeId: 'linear-two',
    kind: 'linear',
    mode: 'short',
    params: { m, b, x1, y1, x2, y2 },
    parts: [
      { t: 'text', v: `두 점 (${x1}, ${y1}), (${x2}, ${y2})를 지나는 직선의 방정식을 구하시오.` },
    ],
    answer,
    work: [
      { expr: `(${y2}-(${y1}))/(${x2}-(${x1}))`, result: m },
      { expr: `${m}*${x1}+(${b})`, result: y1 },
    ],
    explanation: [
      { text: `기울기는 (${y2}-${y1})÷(${x2}-${x1}) = ${m} 이다.` },
      ...(level !== 'low' ? [{ text: `한 점을 대입하면 절편은 ${b}이고, 식은 ${answer} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '기울기를 구한 뒤 y-y1 = m(x-x1)에 대입해 정리한다.' }] : []),
    ],
    ...lesson({
      setup: [`점 (${x1}, ${y1})과 점 (${x2}, ${y2})를 지나는 직선을 구하자.`],
      idea: ['기울기는 와이 변화량을 엑스 변화량으로 나눈 값이야.'],
      calc: [
        `와이 변화량은 ${y2} 빼기 ${y1}이라 ${y2 - y1}이야.`,
        `엑스 변화량은 ${x2} 빼기 ${x1}이라 ${x2 - x1}이야.`,
        `${y2 - y1} 나누기 ${x2 - x1}는 ${m}이고, 한 점을 넣으면 절편은 ${sayNumber(b)}이야.`,
      ],
      answer: `직선의 식은 ${markExpr(answer)}이야.`,
      tip: '구한 식에 나머지 점도 넣어 보면 검산이 돼.',
      calcMarks: [String(y2 - y1), String(x2 - x1)],
      answerMarks: [markExpr(answer)],
    }),
    hook: '두 점 사이의 기울기부터 구한다.',
    visual: `(${x1}, ${y1}), (${x2}, ${y2})`,
    caption: '두 점을 지나는 일차함수',
  })
}

export function functionValue(rng, level, ctx) {
  const limit = level === 'low' ? 2 : level === 'high' ? 6 : 4
  let m = int(rng, level === 'low' ? 1 : -limit, limit)
  if (m === 0) m = 1
  const b = int(rng, level === 'low' ? -2 : -6, level === 'low' ? 3 : 8)
  const k = int(rng, level === 'low' ? 0 : -3, level === 'high' ? 6 : 4)
  const y = m * k + b
  const eq = formatLinear(m, b)
  const answer = String(y)
  return finish({ ...ctx, rng, level, typeName: '함숫값' }, {
    typeId: 'linear-value',
    kind: 'integer',
    mode: 'choice',
    params: { m, b, k, y },
    parts: [
      { t: 'text', v: `일차함수 ${eq} 에서 x = ${k}일 때의 함숫값을 구하시오.` },
    ],
    answer,
    distractors: [y, m * k, b, y + 1, y - 1, m + b + k],
    work: [{ expr: `${m}*${k}+(${b})`, result: y }],
    explanation: [
      { text: `${eq}에 x = ${k}를 대입하면 ${y} 이다.` },
      ...(level !== 'low' ? [{ text: `${m}×${k}+(${b}) = ${y} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '함숫값은 y의 값이다. x에 넣은 결과를 계산한다.' }] : []),
    ],
    ...lesson({
      setup: [`함수 ${eq}에 엑스 ${sayNumber(k)}를 넣자.`],
      idea: ['엑스 자리에 수를 넣고, 기울기를 곱한 뒤 절편을 더해.'],
      calc: [
        `${sayNumber(m)} 곱하기 ${sayNumber(k)}는 ${sayNumber(m * k)}이야.`,
        `${sayNumber(m * k)} 더하기 ${sayNumber(b)}는 ${sayNumber(y)}이야.`,
      ],
      answer: `함숫값은 ${sayNumber(y)}이야.`,
      tip: '음수를 곱할 때는 부호부터 정해.',
      calcMarks: [String(Math.abs(m * k))],
      answerMarks: [String(Math.abs(y))],
    }),
    hook: '엑스 자리에 수를 넣으면 함숫값이 나온다.',
    visual: `${eq}, x=${k}`,
    caption: '일차함수의 함숫값',
  })
}

export const unit = {
  id: 'm2-linear',
  grade: 'm2',
  semester: 1,
  name: '일차함수',
  types: [
    { id: 'linear-si', name: '기울기와 y절편', generate: slopeIntercept },
    { id: 'linear-two', name: '두 점을 지나는 직선', generate: twoPoints },
    { id: 'linear-value', name: '함숫값', generate: functionValue },
  ],
}
