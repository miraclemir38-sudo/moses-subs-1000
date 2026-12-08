import { int, pick } from '../rng.js'
import { formatPoly, pairAnswer } from '../math.js'
import { finish, lesson, sayNumber } from '../problem.js'

function speakSide(coef, name) {
  if (coef === 1) return name
  if (coef === -1) return `마이너스 ${name}`
  if (coef < 0) return `마이너스 ${Math.abs(coef)}${name}`
  return `${coef}${name}`
}

function speakEquation(a, b, r) {
  const right = r < 0 ? `마이너스 ${Math.abs(r)}` : String(r)
  const yName = Math.abs(b) === 1 ? '와이' : `${Math.abs(b)}와이`
  const yPart = b < 0 ? `빼기 ${yName}` : `더하기 ${yName}`
  return `${speakSide(a, '엑스')} ${yPart}가 ${right}`
}

function nonzero(rng, span) {
  let value = 0
  while (value === 0) value = int(rng, -span, span)
  return value
}

export function elimination(rng, level, ctx) {
  const x = level === 'low' ? int(rng, 1, 9) : int(rng, -5, 8)
  const y = level === 'low' ? int(rng, 1, 9) : int(rng, -5, 8)
  const span = level === 'high' ? 4 : 3
  const a = level === 'low' ? 1 : int(rng, 1, span)
  const b = level === 'low' ? 1 : nonzero(rng, span)
  let d = level === 'low' ? -1 : nonzero(rng, span)
  let guard = 0
  while (d === b && guard < 8) {
    d = nonzero(rng, span)
    guard += 1
  }
  if (d === b) d = b + 1
  const c = a
  const r1 = a * x + b * y
  const r2 = c * x + d * y
  const answer = pairAnswer(x, y)
  const line1 = `${a}x${b < 0 ? b : `+${b}`}y=${r1}`
  const line2 = `${c}x${d < 0 ? d : `+${d}`}y=${r2}`
  const tex1 = `${a}x${b < 0 ? '' : '+'}${b}y=${r1}`
  const tex2 = `${c}x${d < 0 ? '' : '+'}${d}y=${r2}`
  return finish({ ...ctx, rng, level, typeName: '가감법' }, {
    typeId: 'sys-elim',
    kind: 'pair',
    mode: 'choice',
    params: { a, b, c, d, r1, r2, x, y },
    parts: [
      { t: 'text', v: '다음 연립방정식을 푸시오.  ' },
      { t: 'tex', v: `\\begin{cases}${tex1}\\\\${tex2}\\end{cases}`, plain: `${line1}, ${line2}` },
    ],
    answer,
    distractors: [answer, pairAnswer(y, x), pairAnswer(-x, y), pairAnswer(x, -y), pairAnswer(x + 1, y - 1)],
    work: [
      { expr: `${a}*${x}+(${b})*${y}`, result: r1 },
      { expr: `${c}*${x}+(${d})*${y}`, result: r2 },
    ],
    explanation: [
      { text: `두 식을 더하거나 빼서 한 문자를 없앤다. x = ${x}, y = ${y} 이다.` },
      ...(level !== 'low' ? [{ text: `검산하면 첫째 식은 ${r1}, 둘째 식은 ${r2} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '계수가 1이 아니면, 없앨 문자의 계수를 같게 만든 뒤 더하거나 뺀다.' }] : []),
    ],
    ...lesson({
      setup: [
        `한 식은 ${speakEquation(a, b, r1)}야.`,
        `다른 식은 ${speakEquation(c, d, r2)}야.`,
      ],
      idea: ['엑스 계수가 같아서, 두 식을 빼면 와이만 남아.'],
      calc: [
        `와이항은 ${sayNumber(b)} 빼기 ${sayNumber(d)}라서 ${sayNumber(b - d)}이야.`,
        `우변은 ${sayNumber(r1)} 빼기 ${sayNumber(r2)}라서 ${sayNumber(r1 - r2)}이야.`,
        `그래서 와이는 ${sayNumber(y)}야.`,
        a === 1
          ? `이 와이를 첫째 식에 넣으면 엑스는 ${sayNumber(x)}이야.`
          : `${sayNumber(r1 - b * y)}를 ${a}로 나누면 엑스는 ${sayNumber(x)}이야.`,
      ],
      answer: `해는 엑스 ${sayNumber(x)}, 와이 ${sayNumber(y)}야.`,
      tip: '구한 값을 처음 식에 넣어 검산해.',
      calcMarks: [String(Math.abs(r1 - r2))],
      answerMarks: [String(Math.abs(x)), String(Math.abs(y))],
    }),
    hook: '두 식을 더하면 한 글자가 사라질까.',
    visual: `${line1} / ${line2}`,
    caption: '연립방정식, 가감법',
  })
}

export function substitution(rng, level, ctx) {
  const x = level === 'low' ? int(rng, 0, 6) : int(rng, -4, 6)
  const p = level === 'low' ? pick(rng, [1, 2]) : int(rng, -3, 3) || 1
  const y = level === 'low' ? int(rng, 0, 8) : int(rng, -6, 8)
  const q = y - p * x
  const a = level === 'high' ? int(rng, 2, 5) : pick(rng, [1, 2])
  let b = level === 'low' ? 1 : pick(rng, [1, -1, 2])
  if (a + b * p === 0) b = 2
  const r = a * x + b * y
  const answer = pairAnswer(x, y)
  const yText = q === 0 ? `${p}x` : formatPoly(p, q)
  const second = `${a}x${b < 0 ? b : `+${b}`}y=${r}`
  return finish({ ...ctx, rng, level, typeName: '대입법' }, {
    typeId: 'sys-sub',
    kind: 'pair',
    mode: 'choice',
    params: { x, y, p, q, a, b, r },
    parts: [
      { t: 'text', v: '다음 연립방정식을 푸시오.  ' },
      { t: 'tex', v: `\\begin{cases}y=${yText}\\\\${a}x${b < 0 ? '' : '+'}${b}y=${r}\\end{cases}`, plain: `y=${yText}, ${second}` },
    ],
    answer,
    distractors: [answer, pairAnswer(y, x), pairAnswer(x, q), pairAnswer(x + 1, y), pairAnswer(x, y + 1)],
    work: [
      { expr: `${p}*${x}+(${q})`, result: y },
      { expr: `${a}*${x}+(${b})*${y}`, result: r },
    ],
    explanation: [
      { text: `y = ${yText} 를 둘째 식에 대입하면 x = ${x}, y = ${y} 이다.` },
      ...(level !== 'low' ? [{ text: `둘째 식에 넣으면 ${r}로 맞다.` }] : []),
      ...(level === 'high' ? [{ text: '대입 뒤에도 괄호를 분배하고 동류항을 모아야 한다.' }] : []),
    ],
    ...lesson({
      setup: [
        `와이는 ${speakSide(p, '엑스')}${q === 0 ? '' : q > 0 ? ` 더하기 ${q}` : ` 빼기 ${Math.abs(q)}`}야.`,
        `둘째 식은 ${speakEquation(a, b, r)}야.`,
      ],
      idea: ['둘째 식의 와이 자리에 첫째 식을 넣자.'],
      calc: [
        `${sayNumber(a)} 더하기 ${sayNumber(b)} 곱하기 ${sayNumber(p)}는 엑스 계수 ${sayNumber(a + b * p)}이야.`,
        `상수 ${sayNumber(b * q)}를 넘기면 ${sayNumber(a + b * p)}엑스가 ${sayNumber(r - b * q)}이야.`,
        `${sayNumber(r - b * q)} 나누기 ${sayNumber(a + b * p)}는 ${sayNumber(x)}이야.`,
        `이 엑스를 와이 식에 넣으면 ${sayNumber(y)}이야.`,
      ],
      answer: `해는 엑스 ${sayNumber(x)}, 와이 ${sayNumber(y)}야.`,
      tip: '대입한 뒤에는 엑스항만 한쪽으로 모아.',
      calcMarks: [String(Math.abs(a + b * p))],
      answerMarks: [String(Math.abs(x)), String(Math.abs(y))],
    }),
    hook: '한 식이 이미 풀려 있으면 넣으면 된다.',
    visual: `y=${yText}, ${second}`,
    caption: '연립방정식, 대입법',
  })
}

export function sumDiff(rng, level, ctx) {
  const small = level === 'low' ? int(rng, 1, 9) : level === 'high' ? int(rng, 4, 30) : int(rng, 2, 16)
  const diff = level === 'low' ? int(rng, 1, 8) : int(rng, 2, 18)
  const big = small + diff
  const sum = big + small
  const answer = String(big)
  return finish({ ...ctx, rng, level, typeName: '합과 차' }, {
    typeId: 'sys-word',
    kind: 'integer',
    mode: 'choice',
    params: { sum, diff, big, small },
    parts: [
      { t: 'text', v: `두 수의 합이 ${sum}이고 차가 ${diff}일 때, 큰 수를 구하시오.` },
    ],
    answer,
    distractors: [big, small, sum, diff, big + 1, Math.floor(sum / 2)],
    work: [{ expr: `(${sum}+${diff})/2`, result: big }, { expr: `(${sum}-${diff})/2`, result: small }],
    explanation: [
      { text: `큰 수는 (합+차)÷2 = (${sum}+${diff})÷2 = ${big} 이다.` },
      ...(level !== 'low' ? [{ text: `작은 수는 (합-차)÷2 = ${small} 이다. ${big}+${small} = ${sum}.` }] : []),
      ...(level === 'high' ? [{ text: '합과 차가 모두 짝수이거나 모두 홀수일 때만 두 수가 정수이다.' }] : []),
    ],
    ...lesson({
      setup: [`두 수의 합은 ${sum}이고, 차는 ${diff}야.`],
      idea: ['큰 수는 합과 차를 더해서 2로 나누면 나와.'],
      calc: [
        `${sum} 더하기 ${diff}는 ${sum + diff}이야.`,
        `${sum + diff} 나누기 2는 ${big}이야.`,
        `${sum} 빼기 ${diff}는 ${sum - diff}이고, 2로 나누면 작은 수는 ${small}이야.`,
      ],
      answer: `큰 수는 ${big}이야.`,
      tip: '작은 수와 큰 수를 더하면 처음 합이 맞는지 확인해.',
      calcMarks: [String(sum + diff), String(small)],
      answerMarks: [String(big)],
    }),
    hook: '합과 차만 알아도 큰 수를 구할 수 있다.',
    visual: `합 ${sum}, 차 ${diff}`,
    caption: '두 수의 합과 차',
  })
}

export const unit = {
  id: 'm2-system',
  grade: 'm2',
  semester: 1,
  name: '연립방정식',
  types: [
    { id: 'sys-elim', name: '가감법', generate: elimination },
    { id: 'sys-sub', name: '대입법', generate: substitution },
    { id: 'sys-word', name: '합과 차', generate: sumDiff },
  ],
}
