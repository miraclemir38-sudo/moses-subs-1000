import { int, pick } from '../rng.js'
import { formatFrac, texFrac, exactDecimal } from '../math.js'
import { finish } from '../problem.js'

const FINITE = {
  low: [2, 4, 5, 10],
  mid: [2, 4, 5, 8, 10, 20, 25],
  high: [8, 16, 20, 25, 40, 50],
}

export function repeatingOne(rng, level, ctx) {
  const d = level === 'low' ? int(rng, 1, 3) : level === 'high' ? int(rng, 4, 9) : int(rng, 1, 6)
  const answer = formatFrac(d, 9)
  const [n, den] = answer.includes('/') ? answer.split('/').map(Number) : [Number(answer), 1]
  return finish({ ...ctx, rng, level, typeName: '한 자리 순환소수' }, {
    typeId: 'repeating-one',
    kind: 'fraction',
    mode: 'choice',
    params: { d },
    parts: [
      { t: 'text', v: '다음 순환소수를 기약분수로 나타내시오.  ' },
      { t: 'tex', v: `0.\\dot{${d}}`, plain: `0.${d}${d}${d}…` },
    ],
    answer,
    distractors: [formatFrac(d, 9), formatFrac(d, 10), formatFrac(d + 1, 9), `${d}/9`, formatFrac(1, d || 1)],
    work: [
      { expr: `${d}*10-${d}`, result: d * 9 },
      { expr: `${d}*9/${d === 0 ? 1 : 9}`, result: d },
    ],
    explanation: [
      { text: `0.${d}${d}${d}…를 x라 하면 10x-x = 9x = ${d} 이다.`, tex: `9x=${d}` },
      ...(level !== 'low' ? [{ text: `x = ${d}/9 이고, 기약분수로 고치면 ${answer}이다.`, tex: texFrac(n, den) }] : []),
      ...(level === 'high' ? [{ text: `분모 9와 분자 ${d}의 최대공약수로 약분한다.` }] : []),
    ],
    speech: [
      `한 자리 순환소수 영 점 ${d} 반복을 분수로 바꿔 보자.`,
      `이 수를 엑스라고 두면, 십 배에서 자신을 뺀 값이 [[coef:9:x]]이고 그 값은 ${d}야.`,
      `그래서 엑스는 ${d} 나누기 9이고, 약분하면 ${answer}이야.`,
      level === 'high' ? '분모와 분자를 같은 수로 나눌 수 있는지 한 번 더 봐.' : '순환마디가 한 자리면 분모는 9야.',
    ].filter(Boolean),
    hook: `0.${d}가 끝나지 않고 반복하면 분수로는 얼마일까.`,
    visual: `0.${d} 반복`,
    caption: '한 자리 순환소수',
  })
}

export function repeatingTwo(rng, level, ctx) {
  const n = level === 'low' ? int(rng, 10, 20) : level === 'high' ? int(rng, 40, 99) : int(rng, 10, 60)
  const answer = formatFrac(n, 99)
  const text = String(n).padStart(2, '0')
  return finish({ ...ctx, rng, level, typeName: '두 자리 순환소수' }, {
    typeId: 'repeating-two',
    kind: 'fraction',
    mode: 'choice',
    params: { n },
    parts: [
      { t: 'text', v: '다음 순환소수를 기약분수로 나타내시오.  ' },
      { t: 'tex', v: `0.\\dot{${text[0]}}\\dot{${text[1]}}`, plain: `0.${text}${text}…` },
    ],
    answer,
    distractors: [formatFrac(n, 100), formatFrac(n, 90), formatFrac(n + 1, 99), `${n}/99`, formatFrac(n, 9)],
    work: [{ expr: `${n}*1`, result: n }, { expr: `100-1`, result: 99 }],
    explanation: [
      { text: `두 자리 순환소수이므로 99x = ${n} 이다.`, tex: `x=\\dfrac{${n}}{99}` },
      ...(level !== 'low' ? [{ text: `${n}/99를 기약분수로 고치면 ${answer}이다.` }] : []),
      ...(level === 'high' ? [{ text: '분모 99는 9×11이므로 분자와 공통인 인수가 있는지 확인한다.' }] : []),
    ],
    speech: [
      `순환마디가 ${text[0]} 하고 ${text[1]}인 소수를 분수로 고치자.`,
      `백 배에서 자신을 빼면 분모가 99가 돼. 분자는 ${n}이야.`,
      `약분하면 ${answer}이야.`,
      level === 'high' ? '99는 9 곱하기 11이라서, 분자와 겹치는 인수가 있는지 봐.' : '두 자리가 반복하면 분모는 99야.',
    ],
    hook: `0.${text}가 계속 반복하면 어떤 분수일까.`,
    visual: `0.${text} 반복`,
    caption: '두 자리 순환소수',
  })
}

export function finiteDecimal(rng, level, ctx) {
  const den = pick(rng, FINITE[level])
  const num = int(rng, 1, den - 1)
  const answer = formatFrac(num, den)
  const decimal = exactDecimal(num, den)
  return finish({ ...ctx, rng, level, typeName: '유한소수를 분수로' }, {
    typeId: 'finite-decimal',
    kind: 'fraction',
    mode: 'choice',
    params: { num, den },
    parts: [
      { t: 'text', v: '다음 유한소수를 기약분수로 나타내시오.  ' },
      { t: 'tex', v: decimal, plain: decimal },
    ],
    answer,
    distractors: [formatFrac(num, den), `${num}/${den}`, formatFrac(num, 10), formatFrac(num, 100), formatFrac(num + 1, den)],
    work: [{ expr: `${num}`, result: num }, { expr: `${den}`, result: den }],
    explanation: [
      { text: `${decimal} = ${num}/${den} 이다.` },
      ...(level !== 'low' ? [{ text: `기약분수로 약분하면 ${answer}이다.`, tex: texFrac(num, den) }] : []),
      ...(level === 'high' ? [{ text: '분모의 소인수가 2와 5뿐이면 유한소수이다. 약분 뒤에도 그 성질은 유지된다.' }] : []),
    ],
    speech: [
      `유한소수 ${decimal}을 분수로 바꿔 보자.`,
      `소수점 아래 자리만큼 10의 거듭제곱을 분모로 두면 ${num} 나누기 ${den}이야.`,
      `약분하면 ${answer}이야.`,
      level === 'high' ? '분모를 소인수분해해서 2와 5만 남는지 확인하면 유한소수인지 알 수 있어.' : '유한소수는 분모가 10의 거듭제곱 꼴로 맞춰져.',
    ],
    hook: `${decimal}은 분수로 얼마일까.`,
    visual: decimal,
    caption: '유한소수를 기약분수로',
  })
}

export const unit = {
  id: 'm2-rational',
  grade: 'm2',
  semester: 1,
  name: '유리수와 순환소수',
  types: [
    { id: 'repeating-one', name: '한 자리 순환소수', generate: repeatingOne },
    { id: 'repeating-two', name: '두 자리 순환소수', generate: repeatingTwo },
    { id: 'finite-decimal', name: '유한소수를 분수로', generate: finiteDecimal },
  ],
}
