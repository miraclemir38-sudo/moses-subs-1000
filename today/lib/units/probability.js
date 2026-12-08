import { int, pick } from '../rng.js'
import { formatFrac, texFrac } from '../math.js'
import { finish, lesson } from '../problem.js'

const ONE = {
  even: { num: 1, den: 2, label: '짝수' },
  odd: { num: 1, den: 2, label: '홀수' },
  multiple3: { num: 1, den: 3, label: '3의 배수' },
  ge5: { num: 1, den: 3, label: '5 이상인 눈' },
  le2: { num: 1, den: 3, label: '2 이하인 눈' },
  prime: { num: 1, den: 2, label: '소수인 눈' },
}

const SUMS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 }

function batchim(word) {
  const code = word.charCodeAt(word.length - 1)
  return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0
}

function iga(word) {
  return batchim(word) ? '이' : '가'
}

function fractionProblem(ctx, rng, spec) {
  const answer = formatFrac(spec.num, spec.den)
  return finish({ ...ctx, rng, level: ctx.level, typeName: spec.typeName }, {
    typeId: spec.typeId,
    kind: 'fraction',
    mode: 'choice',
    params: spec.params,
    parts: spec.parts,
    answer,
    distractors: [
      answer,
      formatFrac(spec.den - spec.num, spec.den),
      formatFrac(spec.num, spec.den + 1),
      formatFrac(spec.num + 1, spec.den),
      `${spec.num}/${spec.den}`,
      formatFrac(1, spec.den),
    ],
    work: spec.work,
    explanation: spec.explanation,
    speech: spec.speech,
    narration: spec.narration,
    hook: spec.hook,
    visual: spec.visual,
    caption: spec.caption,
  })
}

export function oneDie(rng, level, ctx) {
  const keys = level === 'low' ? ['even', 'odd'] : level === 'high' ? ['multiple3', 'ge5', 'prime'] : ['even', 'multiple3', 'ge5', 'le2']
  const key = pick(rng, keys)
  const event = ONE[key]
  const complement = level === 'high'
  const num = complement ? event.den - event.num : event.num
  const den = event.den
  const withParticle = `${event.label}${iga(event.label)}`
  const phrase = complement ? `${withParticle} 아닌 눈이` : withParticle
  return fractionProblem({ ...ctx, level }, rng, {
    typeId: 'prob-die',
    typeName: '주사위 한 개',
    num,
    den,
    params: { event: key, complement, num, den },
    parts: [{ t: 'text', v: `주사위 한 개를 던질 때 ${phrase} 나올 확률을 구하시오.` }],
    work: [{ expr: complement ? `${den}-${event.num}` : `${event.num}`, result: num }, { expr: `${den}`, result: den }],
    explanation: [
      { text: `주사위의 모든 경우는 6가지이고, ${event.label}${batchim(event.label) ? '은' : '는'} ${event.num * (6 / event.den)}가지이다.` },
      ...(level !== 'low' ? [{ text: `기약분수로 쓰면 ${formatFrac(event.num, event.den)} 이다.`, tex: texFrac(event.num, event.den) }] : []),
      ...(level === 'high' ? [{ text: `여사건은 1에서 빼므로 ${formatFrac(num, den)} 이다.`, tex: texFrac(num, den) }] : []),
    ],
    ...lesson({
      setup: [`주사위 한 개에서 ${phrase} 나올 확률을 구하자.`],
      idea: [complement ? '전체 확률 1에서 그 사건의 확률을 빼.' : '되는 경우의 수를 전체 6으로 나눠.'],
      calc: [
        `${event.label}는 ${event.num * (6 / event.den)}가지야.`,
        complement
          ? `6 빼기 ${event.num * (6 / event.den)}은 ${6 - event.num * (6 / event.den)}가지라서, ${num}/${den}이야.`
          : `${event.num * (6 / event.den)} 나누기 6은 ${num}/${den}이야.`,
      ],
      answer: `기약분수로 쓰면 ${formatFrac(num, den)}이야.`,
      tip: '분모는 전체 경우의 수야.',
      calcMarks: ['6', String(event.num * (6 / event.den))],
      answerMarks: [formatFrac(num, den)],
    }),
    hook: '확률은 전체 분의 되는 경우이다.',
    visual: `주사위, ${phrase}`,
    caption: '주사위 한 개의 확률',
  })
}

export function twoDice(rng, level, ctx) {
  let num
  let den = 36
  let label
  let event
  let sum = 7
  if (level === 'high' && rng() < 0.5) {
    event = 'at-least-six'
    num = 11
    label = '적어도 한 개가 6'
  } else if (level === 'low') {
    event = rng() < 0.5 ? 'sum' : 'double'
    if (event === 'double') {
      num = 6
      label = '두 눈의 수가 같은 경우'
    } else {
      sum = 7
      num = 6
      label = '두 눈의 합이 7'
    }
  } else {
    event = 'sum'
    sum = pick(rng, level === 'high' ? [4, 5, 6, 7, 8, 9, 10] : [6, 7, 8, 9])
    num = SUMS[sum]
    label = `두 눈의 합이 ${sum}`
  }
  const answerNum = num
  return fractionProblem({ ...ctx, level }, rng, {
    typeId: 'prob-two',
    typeName: '주사위 두 개',
    num: answerNum,
    den,
    params: { event, sum, num: answerNum, den },
    parts: [{ t: 'text', v: `서로 다른 주사위 두 개를 던질 때, ${label}인 확률을 구하시오.` }],
    work: [{ expr: `${answerNum}`, result: answerNum }, { expr: '6*6', result: 36 }],
    explanation: [
      { text: '두 주사위의 모든 경우는 6×6 = 36가지이다.' },
      ...(level !== 'low'
        ? [{ text: event === 'at-least-six'
          ? '6이 하나도 없는 경우는 5×5 = 25가지이므로 적어도 한 개가 6인 경우는 11가지이다.'
          : `조건에 맞는 경우는 ${answerNum}가지이다.` }]
        : []),
      ...(level === 'high' ? [{ text: `확률은 ${formatFrac(answerNum, den)} 이다.`, tex: texFrac(answerNum, den) }] : []),
    ],
    ...lesson({
      setup: [`주사위 두 개에서 ${label}인 확률을 구하자.`],
      idea: [event === 'at-least-six' ? '6이 하나도 없는 경우를 전체에서 빼.' : '전체 경우 36에서 조건에 맞는 수를 세.'],
      calc: [
        event === 'at-least-six'
          ? '6이 없는 경우는 5 곱하기 5, 곧 25가지야.'
          : `조건에 맞는 경우는 ${answerNum}가지야.`,
        event === 'at-least-six'
          ? `36 빼기 25는 11이고, 확률은 11/36이야.`
          : `${answerNum} 나누기 36은 ${answerNum}/36이야.`,
      ],
      answer: `기약분수로 쓰면 ${formatFrac(answerNum, den)}이야.`,
      tip: '두 주사위는 전체 36부터 시작해.',
      calcMarks: ['36', event === 'at-least-six' ? '25' : String(answerNum)],
      answerMarks: [formatFrac(answerNum, den)],
    }),
    hook: '주사위 두 개는 서른여섯 가지부터 시작한다.',
    visual: label,
    caption: '주사위 두 개의 확률',
  })
}

export function bag(rng, level, ctx) {
  const red = level === 'low' ? int(rng, 1, 4) : int(rng, 1, 8)
  const blue = level === 'low' ? int(rng, 1, 4) : level === 'high' ? int(rng, 2, 9) : int(rng, 1, 7)
  const total = red + blue
  const askBlue = level === 'high'
  const num = askBlue ? blue : red
  const color = askBlue ? '파란' : '빨간'
  return fractionProblem({ ...ctx, level }, rng, {
    typeId: 'prob-bag',
    typeName: '주머니에서 꺼내기',
    num,
    den: total,
    params: { red, blue, ask: askBlue ? 'blue' : 'red' },
    parts: [
      { t: 'text', v: `빨간 구슬 ${red}개와 파란 구슬 ${blue}개가 들어 있는 주머니에서 한 개를 꺼낼 때, ${color} 구슬이 나올 확률을 구하시오.` },
    ],
    work: [{ expr: `${red}+${blue}`, result: total }, { expr: `${num}`, result: num }],
    explanation: [
      { text: `전체 구슬은 ${red}+${blue} = ${total}개이다.` },
      ...(level !== 'low' ? [{ text: `${color} 구슬은 ${num}개이므로 확률은 ${formatFrac(num, total)} 이다.`, tex: texFrac(num, total) }] : []),
      ...(level === 'high' ? [{ text: '꺼낸 뒤 넣지 않는 조건이 없으므로 한 개를 한 번 꺼내는 확률만 구한다.' }] : []),
    ],
    ...lesson({
      setup: [`빨간 구슬 ${red}개와 파란 구슬 ${blue}개가 들어 있어.`],
      idea: ['원하는 개수를 전체 개수로 나누면 확률이야.'],
      calc: [
        `${red} 더하기 ${blue}는 ${total}이야.`,
        `${num} 나누기 ${total}은 ${num}/${total}이야.`,
      ],
      answer: `${color} 구슬의 확률은 ${formatFrac(num, total)}이야.`,
      tip: '분모는 주머니 안 전체 개수야.',
      calcMarks: [String(total)],
      answerMarks: [formatFrac(num, total)],
    }),
    hook: '확률의 분모는 주머니 안 전체 개수다.',
    visual: `빨강 ${red}, 파랑 ${blue}`,
    caption: '구슬을 꺼낼 확률',
  })
}

export const unit = {
  id: 'm2-probability',
  grade: 'm2',
  semester: 2,
  name: '확률',
  types: [
    { id: 'prob-die', name: '주사위 한 개', generate: oneDie },
    { id: 'prob-two', name: '주사위 두 개', generate: twoDice },
    { id: 'prob-bag', name: '주머니에서 꺼내기', generate: bag },
  ],
}
