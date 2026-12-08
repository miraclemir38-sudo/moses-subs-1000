import { int, pick } from '../rng.js'
import { formatExpExpr } from '../math.js'
import { finish } from '../problem.js'

export function expProduct(rng, level, ctx) {
  const base = level === 'high' ? pick(rng, [2, 3, 5]) : pick(rng, [2, 3])
  const m = level === 'low' ? int(rng, 1, 3) : int(rng, 2, 5)
  const n = level === 'low' ? int(rng, 1, 3) : int(rng, 2, 5)
  const p = level === 'high' ? int(rng, 1, 4) : 0
  const answer = String(m + n + p)
  const shown = p
    ? `${base}^{${m}}\\times ${base}^{${n}}\\times ${base}^{${p}}`
    : `${base}^{${m}}\\times ${base}^{${n}}`
  const plain = p ? `${base}^${m}×${base}^${n}×${base}^${p}` : `${base}^${m}×${base}^${n}`
  return finish({ ...ctx, rng, level, typeName: '같은 밑의 곱' }, {
    typeId: 'exp-product',
    kind: 'integer',
    mode: 'choice',
    params: { base, m, n, p },
    parts: [
      { t: 'text', v: '다음을 하나의 거듭제곱으로 나타낼 때, 지수를 구하시오.  ' },
      { t: 'tex', v: shown, plain },
    ],
    answer,
    distractors: [m + n + p, m * n + p, m + n, m * n * (p || 1), Math.abs(m - n) + p, m + n + p + 1],
    work: [{ expr: `${m}+${n}+${p}`, result: m + n + p }],
    explanation: [
      { text: `밑이 ${base}로 같으므로 지수를 더한다. ${m}+${n}${p ? `+${p}` : ''} = ${m + n + p}.`, tex: `${base}^{${answer}}` },
      ...(level !== 'low' ? [{ text: `따라서 ${plain.replaceAll('×', ' × ')} = ${base}^${answer} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '세 거듭제곱도 밑이 같으면 지수만 모두 더한다.' }] : []),
    ],
    speech: [
      `밑이 ${base}로 같은 거듭제곱을 곱하면 지수를 더하면 돼.`,
      p
        ? `${base}의 ${m}승, ${n}승, ${p}승을 곱하는 거야.`
        : `${base}의 ${m}승 곱하기 ${base}의 ${n}승이야.`,
      `지수를 더하면 ${answer}이야.`,
      level === 'high' ? '인수가 세 개여도 밑만 같으면 같은 법칙이야.' : '곱셈이면 지수는 더하기야.',
    ],
    hook: '밑이 같으면 지수는 더할까, 곱할까.',
    visual: plain,
    caption: '지수법칙, 곱하면 지수는 더하기',
  })
}

export function expPower(rng, level, ctx) {
  const base = pick(rng, [2, 3, 5])
  const m = level === 'low' ? int(rng, 2, 3) : level === 'high' ? int(rng, 3, 6) : int(rng, 2, 5)
  const n = level === 'low' ? int(rng, 2, 3) : level === 'high' ? int(rng, 3, 6) : int(rng, 2, 4)
  const answer = String(m * n)
  return finish({ ...ctx, rng, level, typeName: '거듭제곱의 거듭제곱' }, {
    typeId: 'exp-power',
    kind: 'integer',
    mode: 'choice',
    params: { base, m, n },
    parts: [
      { t: 'text', v: '다음을 하나의 거듭제곱으로 나타낼 때, 지수를 구하시오.  ' },
      { t: 'tex', v: `(${base}^{${m}})^{${n}}`, plain: `(${base}^${m})^${n}` },
    ],
    answer,
    distractors: [m * n, m + n, m ** n > 80 ? m * n + 1 : m ** n, m * n + 1, Math.abs(m - n) || m + n],
    work: [{ expr: `${m}*${n}`, result: m * n }],
    explanation: [
      { text: `거듭제곱의 거듭제곱은 지수를 곱한다. ${m}×${n} = ${m * n}.`, tex: `${base}^{${answer}}` },
      ...(level !== 'low' ? [{ text: `(${base}^${m})^${n} = ${base}^${answer} 이다.` }] : []),
      ...(level === 'high' ? [{ text: '더하는 법칙과 헷갈리지 않도록, 괄호 밖의 지수는 곱한다.' }] : []),
    ],
    speech: [
      `괄호 안에 [[pow:${base}:${m}]]이 있고, 그 전체를 다시 ${n}제곱하는 거야.`,
      '거듭제곱의 거듭제곱은 지수를 곱해.',
      `${m} 곱하기 ${n}은 ${answer}이니까 밑 ${base}의 ${answer}승이야.`,
      level === 'high' ? '괄호를 풀 때 지수를 더하면 안 돼. 곱하는 거야.' : '바깥 지수는 곱하기야.',
    ],
    hook: '괄호 밖 지수는 더할까, 곱할까.',
    visual: `(${base}^${m})^${n}`,
    caption: '거듭제곱의 거듭제곱',
  })
}

export function expNegative(rng, level, ctx) {
  const base = level === 'low' ? 2 : level === 'high' ? pick(rng, [2, 3, 5]) : pick(rng, [2, 3])
  const maxExp = base === 2 ? 8 : base === 3 ? 5 : 4
  const minExp = level === 'high' ? (base === 5 ? 2 : 4) : 1
  let exp = int(rng, Math.min(minExp, maxExp), maxExp)
  if (level === 'low') exp = int(rng, 1, 3)
  if (level === 'high' && base ** exp < 16) exp = Math.min(maxExp, exp + 2)
  const neg = int(rng, 1, 3)
  const pos = exp + neg
  const value = base ** exp
  const answer = String(value)
  return finish({ ...ctx, rng, level, typeName: '음의 지수' }, {
    typeId: 'exp-negative',
    kind: 'integer',
    mode: 'choice',
    params: { base, neg, pos, exp, value },
    parts: [
      { t: 'text', v: '다음을 계산하시오.  ' },
      { t: 'tex', v: `${base}^{-${neg}}\\times ${base}^{${pos}}`, plain: `${base}^(-${neg})×${base}^${pos}` },
    ],
    answer,
    distractors: [value, base ** Math.max(exp - 1, 0), value * base, neg + pos, base ** neg, value + base],
    work: [
      { expr: `${pos}-${neg}`, result: exp },
      { expr: `${base}**${exp}`, result: value },
    ],
    explanation: [
      { text: `지수법칙으로 ${pos}-(${neg}) = ${exp} 이다.`, tex: `${base}^{${exp}}` },
      ...(level !== 'low' ? [{ text: `${base}^${exp} = ${value} 이다.` }] : []),
      ...(level === 'high' ? [{ text: `음의 지수는 역수라는 뜻이지만, 같은 밑끼리는 먼저 지수를 계산하는 편이 짧다.` }] : []),
    ],
    speech: [
      `음의 지수가 보이면 먼저 같은 밑끼리 지수를 정리하자.`,
      `${base}의 마이너스 ${neg}승 곱하기 ${base}의 ${pos}승이야.`,
      `지수는 ${pos} 빼기 ${neg}, 즉 ${exp}야. 값은 ${value}이야.`,
      level === 'high' ? '음의 지수를 바로 분수로 바꿔도 되지만, 곱셈이면 지수를 먼저 더하는 게 빨라.' : '같은 밑이면 음수 지수도 그냥 더하면 돼.',
    ],
    hook: '음의 지수가 있어도 밑이 같으면 계산이 짧아진다.',
    visual: `${base}^(-${neg}) × ${base}^${pos}`,
    caption: '음의 지수 계산',
  })
}

export function expExpr(rng, level, ctx) {
  const base = pick(rng, [2, 3, 5])
  let coef = 1
  let add = int(rng, 2, 4)
  let plain = ''
  let tex = ''
  let speechExpr = ''
  if (level === 'high') {
    coef = pick(rng, [2, 3])
    const b = int(rng, 1, 3)
    add = b * coef
    plain = `(${base}^{x+${b}})^${coef}`
    tex = `(${base}^{x+${b}})^{${coef}}`
    speechExpr = `[[powExpr:${base}:x+${b}]]을 ${coef}제곱하면 지수가 ${coef}배가 돼.`
  } else if (level === 'mid') {
    const p = int(rng, 1, 3)
    const q = int(rng, 1, 3)
    add = p + q
    plain = `${base}^{x+${p}}×${base}^${q}`
    tex = `${base}^{x+${p}}\\times ${base}^{${q}}`
    speechExpr = `[[powExpr:${base}:x+${p}]] 곱하기 ${base}의 ${q}승이야.`
  } else {
    add = int(rng, 2, 3)
    const q = add - 1
    plain = `${base}^{x+1}×${base}^${q}`
    tex = `${base}^{x+1}\\times ${base}^{${q}}`
    speechExpr = `[[powExpr:${base}:x+1]] 곱하기 ${base}의 ${q}승이야.`
  }
  const answer = formatExpExpr(coef, add)
  return finish({ ...ctx, rng, level, typeName: '문자가 있는 지수' }, {
    typeId: 'exp-expr',
    kind: 'expr',
    mode: 'short',
    params: { base, coef, add, ask: level === 'high' ? 'power' : 'product' },
    parts: [
      { t: 'text', v: '다음을 하나의 거듭제곱으로 나타낼 때, 지수를 구하시오.  ' },
      { t: 'tex', v: tex, plain },
    ],
    answer,
    work: [{ expr: `${coef}+${add}-${coef}`, result: add }],
    explanation: [
      { text: level === 'high'
        ? `바깥 지수 ${coef}를 괄호 안 지수 전체에 곱하면 ${answer} 이다.`
        : `밑이 같으므로 지수를 더하면 ${answer} 이다.` },
      ...(level !== 'low' ? [{ text: `결과의 지수는 ${answer} 이다.`, tex: `${base}^{${answer}}` }] : []),
      ...(level === 'high' ? [{ text: '문자 x가 들어 있어도 지수법칙은 그대로이다. 분배해서 곱한다.' }] : []),
    ],
    speech: [
      '지수에 문자가 있어도 법칙은 같아.',
      speechExpr,
      `정리한 지수는 ${answer}이야.`,
      level === 'high' ? '괄호 전체를 제곱하면 엑스항과 상수항을 둘 다 그 배수로 만들어.' : '같은 밑의 곱은 지수끼리 더해.',
    ],
    hook: '지수에 엑스가 있어도 법칙은 그대로다.',
    visual: plain,
    caption: '문자가 들어 있는 지수법칙',
  })
}

export const unit = {
  id: 'm2-exponents',
  grade: 'm2',
  semester: 1,
  name: '지수법칙',
  types: [
    { id: 'exp-product', name: '같은 밑의 곱', generate: expProduct },
    { id: 'exp-power', name: '거듭제곱의 거듭제곱', generate: expPower },
    { id: 'exp-negative', name: '음의 지수', generate: expNegative },
    { id: 'exp-expr', name: '문자가 있는 지수', generate: expExpr },
  ],
}
