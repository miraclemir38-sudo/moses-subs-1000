import { int, pick } from '../rng.js'
import { formatPoly, pairAnswer } from '../math.js'
import { finish } from '../problem.js'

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

function coef(rng, level) {
  const span = level === 'high' ? 6 : 3
  let value = 0
  while (value === 0) value = int(rng, -span, span)
  return value
}

export function elimination(rng, level, ctx) {
  const x = level === 'low' ? int(rng, 1, 9) : int(rng, -6, 9)
  const y = level === 'low' ? int(rng, 1, 9) : int(rng, -6, 9)
  let a = 1
  let b = 1
  let c = 1
  let d = -1
  if (level !== 'low') {
    for (let guard = 0; guard < 30; guard += 1) {
      a = coef(rng, level)
      b = coef(rng, level)
      c = coef(rng, level)
      d = coef(rng, level)
      if (a * d - b * c !== 0) break
    }
  }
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
    speech: [
      '연립방정식은 한 문자를 먼저 없애면 쉬워져.',
      `한 식은 ${speakEquation(a, b, r1)}이고, 다른 식은 ${speakEquation(c, d, r2)}야.`,
      `해는 엑스가 ${x < 0 ? `마이너스 ${Math.abs(x)}` : x}이고, 와이가 ${y < 0 ? `마이너스 ${Math.abs(y)}` : y}야.`,
      level === 'high' ? '계수를 맞춘 다음 더하거나 빼고, 구한 값을 원래 식에 넣어 확인해.' : '두 식을 더하고 빼면 엑스와 와이가 각각 나와.',
    ],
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
  const b = level === 'low' ? 1 : pick(rng, [1, -1, 2])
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
    speech: [
      '와이가 엑스로 풀려 있으면 그 식을 그대로 넣으면 돼.',
      `와이는 ${speakSide(p, '엑스')}${q === 0 ? '' : q > 0 ? ` 더하기 ${q}` : ` 빼기 ${Math.abs(q)}`}이고, 둘째 식은 ${speakEquation(a, b, r)}이야.`,
      `그러면 엑스는 ${x < 0 ? `마이너스 ${Math.abs(x)}` : x}이고, 와이는 ${y < 0 ? `마이너스 ${Math.abs(y)}` : y}야.`,
      level === 'high' ? '넣은 다음 괄호를 풀고, 엑스항을 한쪽으로 모아.' : '대입하면 미지수가 하나 남아서 바로 풀려.',
    ],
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
    speech: [
      `두 수의 합은 ${sum}이고, 차는 ${diff}야.`,
      '큰 수는 합과 차를 더해서 2로 나누면 나와.',
      `${sum} 더하기 ${diff}는 ${sum + diff}이고, 반으로 나누면 ${big}이야.`,
      level === 'high' ? '작은 수는 합에서 차를 빼서 2로 나누고, 둘을 더해 합이 맞는지 확인해.' : '합과 차만 있으면 큰 수와 작은 수가 바로 나와.',
    ],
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
