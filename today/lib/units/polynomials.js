import { int, pick } from '../rng.js'
import { formatMono, texMono, formatPoly } from '../math.js'
import { finish, lesson, markExpr } from '../problem.js'

function term(k, a, b) {
  const inner = formatPoly(a, b)
  if (k === 1) return `(${inner})`
  if (k === -1) return `-(${inner})`
  return `${k}(${inner})`
}

export function monoMul(rng, level, ctx) {
  const c1 = int(rng, 1, level === 'low' ? 3 : 6)
  const c2 = int(rng, 1, level === 'low' ? 4 : 6)
  const e1 = int(rng, 1, level === 'low' ? 2 : 4)
  const e2 = int(rng, 1, level === 'low' ? 2 : 3)
  const f1 = level === 'high' ? int(rng, 1, 3) : 0
  const f2 = level === 'high' ? int(rng, 0, 2) : 0
  const coef = c1 * c2
  const answer = formatMono(coef, e1 + e2, f1 + f2)
  const left = formatMono(c1, e1, f1)
  const right = formatMono(c2, e2, f2)
  return finish({ ...ctx, rng, level, typeName: '단항식의 곱셈' }, {
    typeId: 'mono-mul',
    kind: 'mono',
    mode: 'choice',
    params: { c1, e1, f1, c2, e2, f2 },
    parts: [
      { t: 'text', v: '다음을 계산하시오.  ' },
      { t: 'tex', v: `${texMono(c1, e1, f1)}\\times ${texMono(c2, e2, f2)}`, plain: `${left}×${right}` },
    ],
    answer,
    distractors: [
      answer,
      formatMono(c1 + c2, e1 + e2, f1 + f2),
      formatMono(coef, e1 * e2 || e1 + e2, f1 + f2),
      formatMono(coef, Math.abs(e1 - e2) || 1, f1 + f2),
      formatMono(coef, e1 + e2 + 1, f1 + f2),
    ],
    work: [
      { expr: `${c1}*${c2}`, result: coef },
      { expr: `${e1}+${e2}`, result: e1 + e2 },
    ],
    explanation: [
      { text: `계수는 ${c1}×${c2} = ${coef}, 지수는 ${e1}+${e2} = ${e1 + e2} 이다.` },
      ...(level !== 'low' ? [{ text: `따라서 ${answer} 이다.`, tex: texMono(coef, e1 + e2, f1 + f2) }] : []),
      ...(level === 'high' ? [{ text: 'y의 지수도 x와 같이 더한다. 문자가 다르면 서로 더하지 않는다.' }] : []),
    ],
    ...lesson({
      setup: [`단항식 ${left}와 ${right}를 곱하자.`],
      idea: ['계수는 곱하고, 같은 문자의 지수는 더해.'],
      calc: [
        `${c1} 곱하기 ${c2}는 ${coef}이야.`,
        `엑스 지수는 ${e1} 더하기 ${e2}라서 ${e1 + e2}이야.`,
        ...(f1 + f2 > 0 ? [`와이 지수는 ${f1} 더하기 ${f2}라서 ${f1 + f2}이야.`] : []),
      ],
      answer: `곱은 ${markExpr(answer)}이야.`,
      tip: '문자가 다르면 지수를 서로 더하지 마.',
      calcMarks: [String(coef), String(e1 + e2)],
      answerMarks: [markExpr(answer)],
    }),
    hook: '단항식을 곱할 때 지수는 더할까, 곱할까.',
    visual: `${left} × ${right}`,
    caption: '단항식의 곱셈',
  })
}

export function monoDiv(rng, level, ctx) {
  const c2 = int(rng, 1, level === 'low' ? 3 : 5)
  const cq = int(rng, 1, level === 'low' ? 4 : 6)
  const e2 = int(rng, 1, 2)
  const eq = int(rng, 0, level === 'low' ? 2 : 3)
  const f2 = level === 'high' ? int(rng, 0, 2) : 0
  const fq = level === 'high' ? int(rng, 1, 3) : 0
  const c1 = c2 * cq
  const e1 = e2 + eq
  const f1 = f2 + fq
  const answer = formatMono(cq, eq, fq)
  const left = formatMono(c1, e1, f1)
  const right = formatMono(c2, e2, f2)
  return finish({ ...ctx, rng, level, typeName: '단항식의 나눗셈' }, {
    typeId: 'mono-div',
    kind: 'mono',
    mode: 'choice',
    params: { c1, e1, f1, c2, e2, f2 },
    parts: [
      { t: 'text', v: '다음을 계산하시오.  ' },
      { t: 'tex', v: `${texMono(c1, e1, f1)}\\div ${texMono(c2, e2, f2)}`, plain: `${left}÷${right}` },
    ],
    answer,
    distractors: [
      answer,
      formatMono(c1 - c2, e1 - e2, Math.max(f1 - f2, 0)),
      formatMono(cq, e1 + e2, fq),
      formatMono(c1 * c2, eq, fq),
      formatMono(cq, eq + 1, fq),
    ],
    work: [
      { expr: `${c1}/${c2}`, result: cq },
      { expr: `${e1}-${e2}`, result: eq },
    ],
    explanation: [
      { text: `계수는 ${c1}÷${c2} = ${cq}, x의 지수는 ${e1}-${e2} = ${eq} 이다.` },
      ...(level !== 'low' ? [{ text: `따라서 ${answer} 이다.` }] : []),
      ...(level === 'high' ? [{ text: 'y의 지수는 나누는 쪽을 뺀다. 0이면 y는 적지 않는다.' }] : []),
    ],
    ...lesson({
      setup: [`${left}를 ${right}로 나누자.`],
      idea: ['나눗셈에서는 계수는 나누고, 지수는 빼.'],
      calc: [
        `${c1} 나누기 ${c2}는 ${cq}이야.`,
        `엑스 지수는 ${e1} 빼기 ${e2}라서 ${eq}이야.`,
      ],
      answer: `몫은 ${markExpr(answer)}이야.`,
      tip: '곱셈과 반대로, 지수는 빼면 돼.',
      calcMarks: [String(cq), String(eq)],
      answerMarks: [markExpr(answer)],
    }),
    hook: '나눌 때는 지수를 빼면 된다.',
    visual: `${left} ÷ ${right}`,
    caption: '단항식의 나눗셈',
  })
}

export function distribute(rng, level, ctx) {
  const count = level === 'low' ? 1 : level === 'mid' ? 2 : 3
  const terms = []
  for (let i = 0; i < count; i += 1) {
    const k = pick(rng, i === 0 ? [2, 3, 4] : [-3, -2, -1, 2, 3])
    const a = pick(rng, [1, 2, 3])
    const b = int(rng, -4, 4)
    terms.push({ k, a, b })
  }
  let coef = 0
  let constant = 0
  for (const termRow of terms) {
    coef += termRow.k * termRow.a
    constant += termRow.k * termRow.b
  }
  if (coef === 0) {
    terms[0].a = 1
    coef = 0
    constant = 0
    for (const termRow of terms) {
      coef += termRow.k * termRow.a
      constant += termRow.k * termRow.b
    }
  }
  const answer = formatPoly(coef, constant)
  const plain = terms
    .map((row, index) => {
      const body = term(row.k, row.a, row.b)
      if (index === 0) return body.startsWith('-') ? body : body
      if (row.k < 0) return body
      return `+${body}`
    })
    .join('')
  const tex = plain.replace(/x/g, 'x')
  return finish({ ...ctx, rng, level, typeName: '다항식의 계산' }, {
    typeId: 'distribute',
    kind: 'poly',
    mode: 'choice',
    params: { terms: terms.map((row) => ({ ...row })), coef, constant },
    parts: [
      { t: 'text', v: '다음 식을 전개하여 간단히 하시오.  ' },
      { t: 'tex', v: tex, plain },
    ],
    answer,
    distractors: [
      answer,
      formatPoly(coef, constant + 1),
      formatPoly(coef + 1, constant),
      formatPoly(-coef || 1, constant),
      formatPoly(coef, -constant || 1),
    ],
    work: [
      { expr: terms.map((row) => `(${row.k}*${row.a})`).join('+'), result: coef },
      { expr: terms.map((row) => `(${row.k}*${row.b})`).join('+'), result: constant },
    ],
    explanation: [
      { text: `분배하면 x의 계수는 ${coef}, 상수항은 ${constant} 이다.` },
      ...(level !== 'low' ? [{ text: `동류항을 모으면 ${answer} 이다.`, tex: answer.replace(/x/g, 'x') }] : []),
      ...(level === 'high' ? [{ text: '괄호가 세 개여도 각각 분배한 뒤 x항끼리, 상수항끼리 모은다.' }] : []),
    ],
    ...lesson({
      setup: [`식 ${plain}을 전개해서 정리하자.`],
      idea: ['괄호를 하나씩 분배한 다음, 엑스항과 상수항을 따로 모아.'],
      calc: [
        `엑스 계수를 모두 더하면 ${coef}이야.`,
        `상수항을 모두 더하면 ${constant}이야.`,
      ],
      answer: `정리하면 ${markExpr(answer)}이야.`,
      tip: '괄호가 여러 개여도 분배 순서는 같아.',
      calcMarks: [String(coef), String(constant)],
      answerMarks: [markExpr(answer)],
    }),
    hook: '괄호를 풀면 어떤 일차식으로 모일까.',
    visual: plain,
    caption: '다항식의 덧셈과 분배',
  })
}

export const unit = {
  id: 'm2-polynomials',
  grade: 'm2',
  semester: 1,
  name: '단항식과 다항식의 계산',
  types: [
    { id: 'mono-mul', name: '단항식의 곱셈', generate: monoMul },
    { id: 'mono-div', name: '단항식의 나눗셈', generate: monoDiv },
    { id: 'distribute', name: '다항식의 계산', generate: distribute },
  ],
}
