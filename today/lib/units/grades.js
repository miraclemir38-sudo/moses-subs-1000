import { intDistractors } from '../choices.js'
import { finish, lesson, sayNumber } from '../problem.js'
import { int } from '../rng.js'

function evalFormula(formula) {
  if (!/^[-+*/().\d\s]+$/.test(formula)) throw new Error(`식 거부 ${formula}`)
  return Function(`"use strict"; return (${formula})`)()
}

function sentence(text) {
  const value = String(text).trim()
  return /[.?]$/.test(value) ? value : `${value}.`
}

function pose(ctx, spec) {
  const answer = evalFormula(spec.formula)
  if (!Number.isInteger(answer)) throw new Error(`${spec.typeId} 정수가 아님 ${spec.formula}`)
  if (!Number.isInteger(spec.mid)) throw new Error(`${spec.typeId} 중간값`)
  const said = sayNumber(answer)
  const told = lesson({
    setup: [sentence(spec.scene)],
    idea: [sentence(spec.idea)],
    calc: [`${spec.step} ${sayNumber(spec.mid)}이다.`, `이어서 계산하면 ${said}이다.`],
    answer: `정답은 ${said}이다.`,
    tip: sentence(spec.tip),
    calcMarks: [String(Math.abs(spec.mid))],
    answerMarks: [String(Math.abs(answer))],
  })
  const parts = [{ t: 'text', v: spec.prompt }]
  return finish(
    { ...ctx, typeName: spec.typeName },
    {
      typeId: spec.typeId,
      kind: 'integer',
      mode: 'choice',
      params: { ...spec.params, formula: spec.formula },
      parts,
      answer: String(answer),
      distractors: intDistractors(answer),
      work: [{ expr: spec.formula, result: answer }],
      explanation: [
        { text: spec.explain },
        ...(ctx.level !== 'low' ? [{ text: '식을 한 줄씩 나누면 같은 값이 나온다.' }] : []),
        ...(ctx.level === 'high' ? [{ text: '수가 커져도 계산 순서는 같다.' }] : []),
      ],
      ...told,
      hook: sentence(spec.scene),
      visual: spec.typeName,
      caption: spec.typeName,
    },
  )
}

function kind(id, name, build) {
  return {
    id,
    name,
    generate(rng, level, ctx) {
      return build(rng, level, { ...ctx, rng, level })
    },
  }
}

function unit(id, grade, name, types) {
  return { id, grade, name, types }
}

function span(rng, level, low, mid, high) {
  const [lo, hi] = level === 'low' ? low : level === 'high' ? high : mid
  return int(rng, lo, hi)
}

function nz(rng, lo, hi) {
  let n = int(rng, lo, hi)
  if (n === 0) n = 1
  return n
}

function repeatMul(base, exp) {
  return Array.from({ length: exp }, () => String(base)).join('*')
}

function factorValue(rng, level, ctx) {
  const a = span(rng, level, [1, 3], [1, 4], [2, 5])
  const b = span(rng, level, [1, 2], [1, 3], [1, 4])
  return pose(ctx, {
    typeId: 'm1-factor-value',
    typeName: '거듭제곱의 값',
    formula: `${repeatMul(2, a)}*${repeatMul(3, b)}`,
    params: { a, b },
    mid: 2 ** a,
    prompt: `2의 ${a}제곱과 3의 ${b}제곱을 곱한 값은?`,
    tex: `2^{${a}}\\times 3^{${b}}`,
    scene: `2의 ${a}제곱과 3의 ${b}제곱을 곱한다.`,
    idea: '같은 소인수를 지수만큼 곱한다.',
    step: '2를 지수만큼 곱한 값은',
    explain: `2를 ${a}번 곱한 뒤 3을 ${b}번 곱한다.`,
    tip: '지수는 그 소인수를 곱하는 횟수이다.',
  })
}

function factorGcd(rng, level, ctx) {
  const cap = level === 'low' ? 3 : level === 'high' ? 5 : 4
  const a = int(rng, 1, cap)
  const b = int(rng, 1, cap)
  const c = int(rng, 1, cap)
  const d = int(rng, 1, cap)
  const e2 = Math.min(a, c)
  const e3 = Math.min(b, d)
  return pose(ctx, {
    typeId: 'm1-factor-gcd',
    typeName: '최대공약수',
    formula: `${repeatMul(2, e2)}*${repeatMul(3, e3)}`,
    params: { a, b, c, d },
    mid: 2 ** e2,
    prompt: `2^${a}×3^${b}과 2^${c}×3^${d}의 최대공약수는?`,
    tex: `2^{${a}}\\times 3^{${b}},\\ 2^{${c}}\\times 3^{${d}}`,
    scene: '두 수를 소인수분해한 뒤 공통 소인수를 고른다.',
    idea: '같은 소인수의 더 작은 지수를 곱한다.',
    step: '공통인 2의 거듭제곱은',
    explain: `2의 지수는 ${e2}, 3의 지수는 ${e3}이다.`,
    tip: '최대공약수는 공통 소인수만 모은 수이다.',
  })
}

function factorLcm(rng, level, ctx) {
  const cap = level === 'low' ? 3 : level === 'high' ? 4 : 3
  const a = int(rng, 1, cap)
  const b = int(rng, 1, cap)
  const c = int(rng, 1, cap)
  const d = int(rng, 1, cap)
  const e2 = Math.max(a, c)
  const e3 = Math.max(b, d)
  return pose(ctx, {
    typeId: 'm1-factor-lcm',
    typeName: '최소공배수',
    formula: `${repeatMul(2, e2)}*${repeatMul(3, e3)}`,
    params: { a, b, c, d },
    mid: 2 ** e2,
    prompt: `2^${a}×3^${b}과 2^${c}×3^${d}의 최소공배수는?`,
    tex: `2^{${a}}\\times 3^{${b}},\\ 2^{${c}}\\times 3^{${d}}`,
    scene: '두 수의 최소공배수를 소인수로 구한다.',
    idea: '같은 소인수의 더 큰 지수를 곱한다.',
    step: '2의 더 큰 거듭제곱은',
    explain: `2의 지수는 ${e2}, 3의 지수는 ${e3}이다.`,
    tip: '최소공배수는 각 소인수의 가장 큰 지수를 쓴다.',
  })
}

function intAdd(rng, level, ctx) {
  const a = span(rng, level, [-9, 9], [-20, 20], [-40, 40])
  const b = span(rng, level, [-9, -1], [-15, 15], [-30, 30])
  return pose(ctx, {
    typeId: 'm1-int-add',
    typeName: '정수의 덧셈',
    formula: `(${a})+(${b})`,
    params: { a, b },
    mid: a,
    prompt: `${a} + (${b})의 값은?`,
    tex: `${a}+(${b})`,
    scene: '부호가 있는 두 정수를 더한다.',
    idea: '부호가 같으면 절댓값을 더하고, 다르면 큰 쪽에서 뺀다.',
    step: '처음 수는',
    explain: `${a}에 ${b}를 더한다.`,
    tip: '빼기는 반대 부호를 더하는 것과 같다.',
  })
}

function intMul(rng, level, ctx) {
  const a = nz(rng, level === 'high' ? -12 : -6, level === 'low' ? 6 : 9)
  const b = nz(rng, level === 'low' ? -4 : -8, level === 'high' ? 9 : 6)
  return pose(ctx, {
    typeId: 'm1-int-mul',
    typeName: '정수의 곱셈',
    formula: `(${a})*(${b})`,
    params: { a, b },
    mid: a,
    prompt: `${a} × (${b})의 값은?`,
    tex: `${a}\\times(${b})`,
    scene: '부호가 있는 두 정수를 곱한다.',
    idea: '절댓값을 곱한 뒤, 부호가 다르면 음수로 둔다.',
    step: '처음 수는',
    explain: `${a}와 ${b}의 절댓값을 곱하고 부호를 정한다.`,
    tip: '음수가 짝수 개이면 결과는 양수이다.',
  })
}

function intDiv(rng, level, ctx) {
  const q = nz(rng, level === 'low' ? -6 : -12, level === 'high' ? 12 : 9)
  const b = int(rng, 2, level === 'high' ? 9 : 6)
  const a = b * q
  return pose(ctx, {
    typeId: 'm1-int-div',
    typeName: '정수의 나눗셈',
    formula: `(${a})/(${b})`,
    params: { a, b, q },
    mid: a,
    prompt: `${a} ÷ ${b}의 값은?`,
    tex: `${a}\\div ${b}`,
    scene: '나누어떨어지는 두 정수의 몫을 구한다.',
    idea: '나누는 수를 몇 번 곱하면 나누어지는 수가 되는지 본다.',
    step: '나누어지는 수는',
    explain: `${b} × ${q} = ${a}이다.`,
    tip: '몫의 부호는 곱셈과 같은 규칙이다.',
  })
}

function exprCoef(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -4 : -8, level === 'high' ? 9 : 6)
  const c = nz(rng, level === 'low' ? -4 : -8, level === 'high' ? 9 : 6)
  const b = int(rng, -5, 5)
  const d = int(rng, -5, 5)
  return pose(ctx, {
    typeId: 'm1-expr-coef',
    typeName: '동류항',
    formula: `(${a})+(${c})`,
    params: { a, c, b, d },
    mid: a,
    prompt: `${a}x + (${b}) + (${c})x + (${d})에서 x의 계수는?`,
    tex: `${a}x+(${b})+(${c})x+(${d})`,
    scene: '엑스 제곱이 없는 일차식을 동류항끼리 모은다.',
    idea: '문자가 같은 항의 계수만 더한다.',
    step: '첫 계수는',
    explain: `x의 계수는 ${a}와 ${c}를 더한 값이다.`,
    tip: '숫자만 있는 항은 계수에 넣지 않는다.',
  })
}

function exprValue(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -3 : -6, level === 'high' ? 8 : 5)
  const b = int(rng, level === 'low' ? -4 : -8, level === 'high' ? 10 : 6)
  const k = span(rng, level, [-3, 4], [-5, 6], [-8, 8])
  return pose(ctx, {
    typeId: 'm1-expr-value',
    typeName: '식의 값',
    formula: `(${a})*(${k})+(${b})`,
    params: { a, b, k },
    mid: a * k,
    prompt: `${a}x + (${b})에 x = ${k}를 대입한 값은?`,
    tex: `${a}x+(${b})`,
    scene: '문자에 수를 넣어 식의 값을 구한다.',
    idea: '문자를 수로 바꾼 뒤 곱셈을 먼저 한다.',
    step: '계수와 문자를 곱한 값은',
    explain: `${a} × ${k}에 ${b}를 더한다.`,
    tip: '대입한 뒤에는 문자가 남지 않는다.',
  })
}

function exprDist(rng, level, ctx) {
  const k = nz(rng, 2, level === 'high' ? 8 : level === 'low' ? 4 : 6)
  const a = nz(rng, level === 'low' ? -3 : -5, level === 'high' ? 6 : 4)
  const b = int(rng, -6, 6)
  return pose(ctx, {
    typeId: 'm1-expr-dist',
    typeName: '분배법칙',
    formula: `(${k})*(${a})`,
    params: { k, a, b },
    mid: k,
    prompt: `${k}(${a}x + (${b}))를 전개했을 때 x의 계수는?`,
    tex: `${k}(${a}x+(${b}))`,
    scene: '괄호 안을 분배법칙으로 편다.',
    idea: '괄호 밖의 수를 엑스 항과 상수항에 각각 곱한다.',
    step: '괄호 밖의 수는',
    explain: `x의 계수는 ${k} × ${a}이다.`,
    tip: '전개한 뒤 동류항이 있으면 다시 모은다.',
  })
}

function eqSimple(rng, level, ctx) {
  const x = span(rng, level, [-4, 6], [-8, 10], [-15, 15])
  const a = int(rng, 2, level === 'high' ? 8 : 5)
  const b = span(rng, level, [-4, 4], [-8, 8], [-12, 12])
  const c = a * x + b
  return pose(ctx, {
    typeId: 'm1-eq-simple',
    typeName: '일차방정식',
    formula: `((${c})-(${b}))/(${a})`,
    params: { a, b, c, x },
    mid: c - b,
    prompt: `${a}x + (${b}) = ${c}일 때 x의 값은?`,
    tex: `${a}x+(${b})=${c}`,
    scene: '일차방정식에서 문자 항을 한쪽으로 모은다.',
    idea: '상수항을 우변으로 옮긴 뒤 계수로 나눈다.',
    step: '상수항을 옮긴 값은',
    explain: `${c}에서 ${b}를 빼고 ${a}로 나눈다.`,
    tip: '등식의 양변에 같은 계산을 해도 같다.',
  })
}

function eqBoth(rng, level, ctx) {
  const x = span(rng, level, [-3, 5], [-6, 8], [-10, 12])
  const a = int(rng, 2, level === 'high' ? 7 : 5)
  let c = int(rng, -4, level === 'high' ? 6 : 4)
  if (c === a) c = a + 1
  const b = span(rng, level, [-3, 3], [-6, 6], [-10, 10])
  const d = a * x + b - c * x
  return pose(ctx, {
    typeId: 'm1-eq-both',
    typeName: '양변의 일차식',
    formula: `((${d})-(${b}))/((${a})-(${c}))`,
    params: { a, b, c, d, x },
    mid: d - b,
    prompt: `${a}x + (${b}) = ${c}x + (${d})일 때 x의 값은?`,
    tex: `${a}x+(${b})=${c}x+(${d})`,
    scene: '양변에 문자가 있는 방정식을 푼다.',
    idea: '문자 항은 좌변, 상수항은 우변으로 모은다.',
    step: '상수항을 모으면',
    explain: `x의 계수는 ${a} - (${c})이다.`,
    tip: '우변으로 옮기면 부호가 바뀐다.',
  })
}

function eqWord(rng, level, ctx) {
  const sum = span(rng, level, [12, 30], [20, 80], [40, 160])
  const one = int(rng, 1, sum - 1)
  return pose(ctx, {
    typeId: 'm1-eq-word',
    typeName: '합으로 미지수',
    formula: `(${sum})-(${one})`,
    params: { sum, one },
    mid: sum,
    prompt: `두 수의 합이 ${sum}이고 한 수가 ${one}일 때 다른 수는?`,
    scene: '합이 알려져 있을 때 나머지 수를 구한다.',
    idea: '합에서 알고 있는 수를 뺀다.',
    step: '두 수의 합은',
    explain: `${sum}에서 ${one}을 뺀다.`,
    tip: '구한 수를 다시 더해 합과 같은지 확인한다.',
  })
}

function directY(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -3 : -6, level === 'high' ? 8 : 5)
  const k = span(rng, level, [2, 5], [-6, 7], [-9, 9])
  const x = k === 0 ? 2 : k
  return pose(ctx, {
    typeId: 'm1-direct-y',
    typeName: '정비례의 값',
    formula: `(${a})*(${x})`,
    params: { a, x },
    mid: a,
    prompt: `y = ${a}x일 때 x = ${x}이면 y의 값은?`,
    tex: `y=${a}x`,
    scene: '정비례 관계에서 y의 값을 구한다.',
    idea: 'y는 x에 비례상수를 곱한 값이다.',
    step: '비례상수는',
    explain: `${a}에 ${x}를 곱한다.`,
    tip: '정비례 그래프는 원점을 지나는 직선이다.',
  })
}

function inverseY(rng, level, ctx) {
  const d = int(rng, 2, level === 'high' ? 12 : level === 'low' ? 6 : 9)
  const q = nz(rng, level === 'low' ? -4 : -8, level === 'high' ? 9 : 6)
  const k = d * q
  return pose(ctx, {
    typeId: 'm1-inverse-y',
    typeName: '반비례의 값',
    formula: `(${k})/(${d})`,
    params: { k, d },
    mid: k,
    prompt: `xy = ${k}이고 x = ${d}일 때 y의 값은?`,
    tex: `xy=${k}`,
    scene: '반비례 관계에서 나머지 값을 구한다.',
    idea: '곱이 일정하므로 한 수로 나누면 된다.',
    step: '두 수의 곱은',
    explain: `${k}를 ${d}로 나눈다.`,
    tip: '반비례는 한 수가 커지면 다른 수는 작아진다.',
  })
}

function directA(rng, level, ctx) {
  const x = int(rng, 2, level === 'high' ? 9 : 6)
  const a = nz(rng, level === 'low' ? -4 : -7, level === 'high' ? 8 : 5)
  const y = a * x
  return pose(ctx, {
    typeId: 'm1-direct-a',
    typeName: '비례상수',
    formula: `(${y})/(${x})`,
    params: { x, y, a },
    mid: y,
    prompt: `정비례 y = ax의 그래프가 점 (${x}, ${y})를 지날 때 a의 값은?`,
    tex: `(${x},\\ ${y})`,
    scene: '점을 지나는 정비례의 비례상수를 구한다.',
    idea: '비례상수는 y를 x로 나눈 값이다.',
    step: '점의 y좌표는',
    explain: `${y}를 ${x}로 나눈다.`,
    tip: '원점이 아닌 한 점이면 비례상수가 정해진다.',
  })
}

function angleComp(rng, level, ctx) {
  const a = span(rng, level, [15, 60], [10, 80], [5, 85])
  return pose(ctx, {
    typeId: 'm1-angle-comp',
    typeName: '여각',
    formula: `(90)-(${a})`,
    params: { a },
    mid: 90,
    prompt: `한 각이 ${a}도일 때 그 여각은 몇 도인가?`,
    scene: '합이 직각이 되는 각을 구한다.',
    idea: '여각은 90도에서 주어진 각을 뺀 각이다.',
    step: '직각은',
    explain: `90도에서 ${a}도를 뺀다.`,
    tip: '여각의 합은 90도이다.',
  })
}

function angleSupp(rng, level, ctx) {
  const a = span(rng, level, [20, 140], [10, 160], [5, 175])
  return pose(ctx, {
    typeId: 'm1-angle-supp',
    typeName: '보각',
    formula: `(180)-(${a})`,
    params: { a },
    mid: 180,
    prompt: `한 각이 ${a}도일 때 그 보각은 몇 도인가?`,
    scene: '합이 평각이 되는 각을 구한다.',
    idea: '보각은 180도에서 주어진 각을 뺀 각이다.',
    step: '평각은',
    explain: `180도에서 ${a}도를 뺀다.`,
    tip: '보각의 합은 180도이다.',
  })
}

function angleParallel(rng, level, ctx) {
  const a = span(rng, level, [30, 120], [20, 150], [15, 165])
  return pose(ctx, {
    typeId: 'm1-angle-parallel',
    typeName: '평행선의 동측내각',
    formula: `(180)-(${a})`,
    params: { a },
    mid: 180,
    prompt: `두 평행선을 한 직선이 자를 때 한 동측내각이 ${a}도이면 다른 동측내각은 몇 도인가?`,
    scene: '평행선에서 같은 쪽에 있는 안쪽 각을 구한다.',
    idea: '동측내각의 합은 180도이다.',
    step: '두 각의 합은',
    explain: `180도에서 ${a}도를 뺀다.`,
    tip: '엇각과 동위각은 크기가 같다.',
  })
}

function congPeri(rng, level, ctx) {
  const a = span(rng, level, [3, 8], [4, 15], [6, 24])
  const b = span(rng, level, [3, 8], [4, 15], [6, 24])
  const c = span(rng, level, [3, 8], [4, 15], [6, 24])
  return pose(ctx, {
    typeId: 'm1-cong-peri',
    typeName: '합동인 삼각형의 둘레',
    formula: `(${a})+(${b})+(${c})`,
    params: { a, b, c },
    mid: a + b,
    prompt: `합동인 삼각형의 세 변이 ${a}, ${b}, ${c}일 때 둘레는?`,
    scene: '합동인 삼각형은 대응하는 변이 같다.',
    idea: '둘레는 세 변의 합이다.',
    step: '두 변의 합은',
    explain: `${a}, ${b}, ${c}를 모두 더한다.`,
    tip: '합동이면 변의 길이를 다시 잴 필요가 없다.',
  })
}

function congAngle(rng, level, ctx) {
  const a = span(rng, level, [30, 70], [20, 80], [15, 90])
  const b = int(rng, 20, Math.min(80, 160 - a))
  return pose(ctx, {
    typeId: 'm1-cong-angle',
    typeName: '삼각형의 나머지 각',
    formula: `(180)-(${a})-(${b})`,
    params: { a, b },
    mid: 180 - a,
    prompt: `삼각형의 두 각이 ${a}도, ${b}도일 때 나머지 한 각은 몇 도인가?`,
    scene: '삼각형의 세 각을 더하면 평각이다.',
    idea: '180도에서 알고 있는 두 각을 뺀다.',
    step: '한 각을 뺀 값은',
    explain: `180도에서 ${a}도와 ${b}도를 뺀다.`,
    tip: '합동인 삼각형은 대응하는 각도 같다.',
  })
}

function congSide(rng, level, ctx) {
  const a = span(rng, level, [4, 12], [5, 20], [8, 30])
  const b = span(rng, level, [4, 12], [5, 20], [8, 30])
  return pose(ctx, {
    typeId: 'm1-cong-side',
    typeName: '대응변의 합',
    formula: `(${a})+(${b})`,
    params: { a, b },
    mid: a,
    prompt: `합동인 두 삼각형에서 대응하는 두 변이 ${a}, ${b}일 때 그 합은?`,
    scene: '합동에서 대응하는 변은 길이가 같다.',
    idea: '대응변 두 개를 더한다.',
    step: '한 대응변은',
    explain: `${a}와 ${b}를 더한다.`,
    tip: '대응 꼭짓점의 순서를 맞추면 대응변이 보인다.',
  })
}

function polySum(rng, level, ctx) {
  const n = span(rng, level, [3, 6], [4, 10], [5, 12])
  return pose(ctx, {
    typeId: 'm1-poly-sum',
    typeName: '내각의 합',
    formula: `((${n})-2)*180`,
    params: { n },
    mid: n - 2,
    prompt: `${n}각형의 내각의 합은 몇 도인가?`,
    scene: '다각형을 삼각형으로 나누어 내각의 합을 구한다.',
    idea: 'n각형은 삼각형 n-2개로 나뉜다.',
    step: '나누어지는 삼각형의 개수는',
    explain: `${n - 2}개에 180도를 곱한다.`,
    tip: '삼각형의 내각의 합은 180도이다.',
  })
}

function polyDiag(rng, level, ctx) {
  const n = span(rng, level, [4, 8], [5, 12], [6, 16])
  return pose(ctx, {
    typeId: 'm1-poly-diag',
    typeName: '대각선의 개수',
    formula: `((${n})*((${n})-3))/2`,
    params: { n },
    mid: n * (n - 3),
    prompt: `${n}각형의 대각선은 모두 몇 개인가?`,
    scene: '다각형의 대각선 개수를 구한다.',
    idea: '한 꼭짓점에서 n-3개의 대각선이 나오고, 양 끝을 두 번 세므로 2로 나눈다.',
    step: '나누기 전의 값은',
    explain: `${n} × ${n - 3}을 2로 나눈다.`,
    tip: '대각선은 이웃하지 않은 두 꼭짓점을 잇는다.',
  })
}

function polyExt(rng, level, ctx) {
  const choices = level === 'low' ? [3, 4, 6] : level === 'high' ? [5, 8, 9, 10, 12] : [4, 5, 6, 8, 10]
  const n = choices[Math.floor(rng() * choices.length)]
  return pose(ctx, {
    typeId: 'm1-poly-ext',
    typeName: '정다각형의 외각',
    formula: `(360)/(${n})`,
    params: { n },
    mid: 360,
    prompt: `정${n}각형의 한 외각은 몇 도인가?`,
    scene: '정다각형의 외각은 모두 같다.',
    idea: '외각의 합은 360도이므로 꼭짓점 수로 나눈다.',
    step: '외각의 합은',
    explain: `360도를 ${n}으로 나눈다.`,
    tip: '외각 하나의 크기는 변의 수가 많을수록 작아진다.',
  })
}

function boxVol(rng, level, ctx) {
  const a = span(rng, level, [2, 6], [3, 10], [4, 15])
  const b = span(rng, level, [2, 6], [3, 10], [4, 15])
  const c = span(rng, level, [2, 6], [3, 10], [4, 12])
  return pose(ctx, {
    typeId: 'm1-box-vol',
    typeName: '직육면체의 부피',
    formula: `(${a})*(${b})*(${c})`,
    params: { a, b, c },
    mid: a * b,
    prompt: `가로 ${a}, 세로 ${b}, 높이 ${c}인 직육면체의 부피는?`,
    scene: '직육면체의 부피를 세 모서리로 구한다.',
    idea: '부피는 가로, 세로, 높이를 곱한 값이다.',
    step: '밑넓이는',
    explain: `${a} × ${b} × ${c}이다.`,
    tip: '단위는 길이 단위를 세 번 곱한 부피 단위이다.',
  })
}

function boxFace(rng, level, ctx) {
  const a = span(rng, level, [2, 6], [3, 9], [4, 12])
  const b = span(rng, level, [2, 6], [3, 9], [4, 12])
  const c = span(rng, level, [2, 6], [3, 9], [4, 12])
  return pose(ctx, {
    typeId: 'm1-box-face',
    typeName: '직육면체의 겉넓이',
    formula: `2*((${a})*(${b})+(${b})*(${c})+(${c})*(${a}))`,
    params: { a, b, c },
    mid: a * b + b * c + c * a,
    prompt: `가로 ${a}, 세로 ${b}, 높이 ${c}인 직육면체의 겉넓이는?`,
    scene: '직육면체에서 서로 다른 세 면의 넓이를 구한다.',
    idea: '마주 보는 면이 두 장씩이므로 세 면의 합에 2를 곱한다.',
    step: '서로 다른 세 면의 합은',
    explain: `세 면의 넓이를 더해 2배 한다.`,
    tip: '정육면체이면 한 면의 6배이다.',
  })
}

function cubeVol(rng, level, ctx) {
  const a = span(rng, level, [2, 6], [3, 9], [5, 12])
  return pose(ctx, {
    typeId: 'm1-cube-vol',
    typeName: '정육면체의 부피',
    formula: `(${a})*(${a})*(${a})`,
    params: { a },
    mid: a * a,
    prompt: `한 모서리가 ${a}인 정육면체의 부피는?`,
    scene: '정육면체는 세 모서리가 같다.',
    idea: '부피는 모서리를 세 번 곱한 값이다.',
    step: '한 면의 넓이는',
    explain: `${a}를 세 번 곱한다.`,
    tip: '모서리를 알면 겉넓이도 한 면의 6배로 구할 수 있다.',
  })
}

function dataMean(rng, level, ctx) {
  const m = span(rng, level, [3, 12], [5, 30], [10, 50])
  const d1 = span(rng, level, [1, 3], [1, 6], [2, 10])
  const d2 = span(rng, level, [0, 3], [1, 8], [2, 12])
  const a = m + d1
  const b = m - d1
  const c = m + d2
  const d = m - d2
  return pose(ctx, {
    typeId: 'm1-data-mean',
    typeName: '평균',
    formula: `((${a})+(${b})+(${c})+(${d}))/4`,
    params: { a, b, c, d },
    mid: a + b,
    prompt: `자료 ${a}, ${b}, ${c}, ${d}의 평균은?`,
    scene: '자료의 평균을 구한다.',
    idea: '모두 더한 뒤 자료의 개수로 나눈다.',
    step: '처음 두 수의 합은',
    explain: `네 수의 합을 4로 나눈다.`,
    tip: '평균은 자료를 고르게 나눈 값이다.',
  })
}

function dataMedian(rng, level, ctx) {
  const mid = span(rng, level, [4, 15], [8, 30], [10, 40])
  const low1 = mid - int(rng, 1, level === 'high' ? 8 : 4)
  const low2 = low1 - int(rng, 0, 3)
  const high1 = mid + int(rng, 1, level === 'high' ? 8 : 4)
  const high2 = high1 + int(rng, 0, 4)
  const values = [high2, low1, mid, low2, high1]
  return pose(ctx, {
    typeId: 'm1-data-median',
    typeName: '중앙값',
    formula: `(${mid})+0`,
    params: { values, mid },
    mid,
    prompt: `자료 ${values.join(', ')}의 중앙값은?`,
    scene: '다섯 개의 자료에서 중앙에 오는 값을 찾는다.',
    idea: '작은 순서로 늘어놓은 뒤 가운데 값을 읽는다.',
    step: '가운데에 오는 값은',
    explain: '다섯 개이면 세 번째 값이 중앙값이다.',
    tip: '중앙값은 평균과 다를 수 있다.',
  })
}

function dataRange(rng, level, ctx) {
  const lo = span(rng, level, [1, 10], [0, 20], [-5, 30])
  const width = span(rng, level, [2, 8], [4, 20], [8, 40])
  const hi = lo + width
  const extra = lo + int(rng, 0, width)
  return pose(ctx, {
    typeId: 'm1-data-range',
    typeName: '범위',
    formula: `(${hi})-(${lo})`,
    params: { lo, hi, extra },
    mid: hi,
    prompt: `자료 ${lo}, ${extra}, ${hi}의 범위는?`,
    scene: '자료의 최댓값과 최솟값의 차이를 구한다.',
    idea: '범위는 최댓값에서 최솟값을 뺀 값이다.',
    step: '최댓값은',
    explain: `${hi}에서 ${lo}를 뺀다.`,
    tip: '범위가 크면 자료가 더 넓게 퍼져 있다.',
  })
}

function sqrtValue(rng, level, ctx) {
  const n = span(rng, level, [2, 9], [4, 16], [8, 25])
  const radicand = n * n
  return pose(ctx, {
    typeId: 'm3-sqrt-value',
    typeName: '제곱근',
    formula: `(${n})+0`,
    params: { n, radicand },
    mid: radicand,
    prompt: `${radicand}의 양의 제곱근은?`,
    tex: `\\sqrt{${radicand}}`,
    scene: `양의 제곱근 루트 ${radicand}의 값을 구한다.`,
    idea: `[[root:${radicand}]]는 제곱하면 이 수가 되는 양수이다.`,
    step: '제곱하면 되는 수는 제곱 자체가',
    explain: `${n}의 제곱은 ${radicand}이다.`,
    tip: '양의 제곱근은 하나만 고른다.',
  })
}

function sqrtSquare(rng, level, ctx) {
  const n = span(rng, level, [2, 10], [5, 18], [8, 30])
  return pose(ctx, {
    typeId: 'm3-sqrt-square',
    typeName: '제곱',
    formula: `(${n})*(${n})`,
    params: { n },
    mid: n,
    prompt: `${n}의 제곱은?`,
    tex: `${n}^{2}`,
    scene: '수를 두 번 곱해 제곱을 구한다.',
    idea: '제곱은 그 수를 한 번 더 곱한 값이다.',
    step: '곱하는 수는',
    explain: `${n} × ${n}이다.`,
    tip: '제곱근을 제곱하면 원래 수가 된다.',
  })
}

function sqrtBetween(rng, level, ctx) {
  const n = span(rng, level, [2, 8], [3, 14], [6, 20])
  return pose(ctx, {
    typeId: 'm3-sqrt-int',
    typeName: '제곱하여 만들기',
    formula: `(${n})*(${n})`,
    params: { n, radicand: n * n },
    mid: n,
    prompt: `어떤 양의 정수를 제곱하면 ${n * n}이다. 그 정수는?`,
    tex: `n^{2}=${n * n}`,
    scene: '제곱이 주어진 정수를 찾는다.',
    idea: '일의 자리부터 어떤 수의 제곱인지 본다.',
    step: '그 수는',
    explain: `${n} × ${n} = ${n * n}이다.`,
    tip: '완전제곱수는 제곱근이 정수인 수이다.',
  })
}

function radMul(rng, level, ctx) {
  const p = span(rng, level, [2, 6], [2, 9], [3, 12])
  const q = span(rng, level, [2, 6], [2, 9], [3, 12])
  return pose(ctx, {
    typeId: 'm3-rad-mul',
    typeName: '근호의 곱',
    formula: `(${p})*(${q})`,
    params: { p, q },
    mid: p,
    prompt: `√${p * p} × √${q * q}의 값은?`,
    tex: `\\sqrt{${p * p}}\\times\\sqrt{${q * q}}`,
    scene: '두 제곱근의 곱을 하나의 수로 만든다.',
    idea: '각각의 제곱근을 먼저 구한 뒤 곱한다.',
    step: '첫 제곱근은',
    explain: `${p} × ${q}이다.`,
    tip: '근호 안을 곱한 뒤 제곱근을 구해도 같다.',
  })
}

function radAdd(rng, level, ctx) {
  const c1 = span(rng, level, [1, 6], [2, 10], [3, 15])
  const c2 = span(rng, level, [1, 6], [2, 10], [3, 15])
  return pose(ctx, {
    typeId: 'm3-rad-add',
    typeName: '근호의 덧셈',
    formula: `(${c1})+(${c2})`,
    params: { c1, c2 },
    mid: c1,
    prompt: `${c1}√3 + ${c2}√3에서 √3의 계수는?`,
    tex: `${c1}\\sqrt{3}+${c2}\\sqrt{3}`,
    scene: '같은 근호끼리 계수를 더한다.',
    idea: '√3이 공통이므로 앞의 수만 더한다.',
    step: '첫 계수는',
    explain: `${c1}과 ${c2}를 더한다.`,
    tip: '근호 안이 다르면 그냥 더할 수 없다.',
  })
}

function radQuot(rng, level, ctx) {
  const k = span(rng, level, [2, 6], [2, 10], [3, 15])
  const b = int(rng, 2, level === 'high' ? 7 : 5)
  const inside = k * k * b
  return pose(ctx, {
    typeId: 'm3-rad-quot',
    typeName: '근호의 나눗셈',
    formula: `(${k})+0`,
    params: { k, b, inside, n: k, radicand: k * k },
    mid: inside,
    prompt: `√(${inside} ÷ ${b})의 값은?`,
    tex: `\\sqrt{${inside}\\div ${b}}`,
    scene: '나눗셈이 들어 있는 제곱근을 간단히 한다.',
    idea: '근호 안을 먼저 나눈 뒤 제곱근을 구한다.',
    step: '나누기 전의 수는',
    explain: `${inside} ÷ ${b} = ${k * k}이고, 제곱근은 ${k}이다.`,
    tip: '나눈 결과가 완전제곱수이면 근호가 사라진다.',
  })
}

function facSum(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -5 : -9, level === 'high' ? 12 : 8)
  const b = nz(rng, level === 'low' ? -5 : -9, level === 'high' ? 12 : 8)
  return pose(ctx, {
    typeId: 'm3-fac-sum',
    typeName: '두 수의 합',
    formula: `(${a})+(${b})`,
    params: { a, b },
    mid: a,
    prompt: `(x + (${a}))(x + (${b}))를 전개했을 때 x의 계수는?`,
    tex: `(x+(${a}))(x+(${b}))`,
    scene: '두 일차식의 곱에서 엑스 항을 찾는다.',
    idea: 'x의 계수는 두 상수항의 합이다.',
    step: '한 상수항은',
    explain: `${a}와 ${b}를 더한다.`,
    tip: '상수항은 두 수의 곱이다.',
  })
}

function facProd(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -6 : -10, level === 'high' ? 12 : 8)
  const b = nz(rng, level === 'low' ? -6 : -10, level === 'high' ? 12 : 8)
  return pose(ctx, {
    typeId: 'm3-fac-prod',
    typeName: '상수항',
    formula: `(${a})*(${b})`,
    params: { a, b },
    mid: a,
    prompt: `(x + (${a}))(x + (${b}))의 상수항은?`,
    tex: `(x+(${a}))(x+(${b}))`,
    scene: '전개한 이차식의 상수항을 구한다.',
    idea: '상수항은 두 상수끼리의 곱이다.',
    step: '한 수는',
    explain: `${a} × ${b}이다.`,
    tip: '인수분해할 때는 합과 곱을 함께 본다.',
  })
}

function facDiff(rng, level, ctx) {
  const a = span(rng, level, [2, 8], [3, 14], [5, 20])
  const b = span(rng, level, [1, 6], [2, 10], [3, 16])
  return pose(ctx, {
    typeId: 'm3-fac-diff',
    typeName: '합차공식',
    formula: `(${a})*(${a})-(${b})*(${b})`,
    params: { a, b },
    mid: a * a,
    prompt: `${a}의 제곱에서 ${b}의 제곱을 뺀 값은?`,
    tex: `${a}^{2}-${b}^{2}`,
    scene: '두 제곱의 차를 계산한다.',
    idea: '합차공식으로 (a-b)(a+b)를 써도 된다.',
    step: '앞 수의 제곱은',
    explain: `${a * a}에서 ${b * b}를 뺀다.`,
    tip: '제곱의 차는 합과 차의 곱이다.',
  })
}

function quadSum(rng, level, ctx) {
  const p = span(rng, level, [-4, 6], [-8, 10], [-12, 15])
  const q = span(rng, level, [-4, 6], [-8, 10], [-12, 15])
  return pose(ctx, {
    typeId: 'm3-quad-sum',
    typeName: '두 근의 합',
    formula: `(${p})+(${q})`,
    params: { p, q },
    mid: p,
    prompt: `(x - (${p}))(x - (${q})) = 0의 두 근의 합은?`,
    tex: `(x-(${p}))(x-(${q}))=0`,
    scene: '이차방정식의 두 근을 더한다.',
    idea: '곱이 0이면 각 인수가 0인 값이 근이다.',
    step: '한 근은',
    explain: `${p}와 ${q}를 더한다.`,
    tip: '근과 계수의 관계에서 합은 x 계수에 마이너스를 붙인 값이다.',
  })
}

function quadProd(rng, level, ctx) {
  const p = nz(rng, level === 'low' ? -5 : -8, level === 'high' ? 10 : 7)
  const q = nz(rng, level === 'low' ? -5 : -8, level === 'high' ? 10 : 7)
  return pose(ctx, {
    typeId: 'm3-quad-prod',
    typeName: '두 근의 곱',
    formula: `(${p})*(${q})`,
    params: { p, q },
    mid: p,
    prompt: `(x - (${p}))(x - (${q})) = 0의 두 근의 곱은?`,
    tex: `(x-(${p}))(x-(${q}))=0`,
    scene: '이차방정식의 두 근을 곱한다.',
    idea: '각 인수를 0으로 만드는 수가 근이다.',
    step: '한 근은',
    explain: `${p} × ${q}이다.`,
    tip: 'x^2의 계수가 1이면 두 근의 곱은 상수항이다.',
  })
}

function quadRoot(rng, level, ctx) {
  const n = span(rng, level, [2, 8], [3, 14], [6, 20])
  return pose(ctx, {
    typeId: 'm3-quad-root',
    typeName: '제곱이 같은 방정식',
    formula: `(${n})+0`,
    params: { n, radicand: n * n },
    mid: n * n,
    prompt: `x의 제곱 = ${n * n}일 때 양의 근은?`,
    tex: `x^{2}=${n * n}`,
    scene: '제곱이 완전제곱수인 이차방정식을 푼다.',
    idea: '양변의 양의 제곱근을 구한다.',
    step: '우변은',
    explain: `${n}의 제곱이 ${n * n}이다.`,
    tip: '음수 근은 부호만 반대이다.',
  })
}

function fnValue(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -2 : -3, level === 'high' ? 4 : 3)
  const b = int(rng, level === 'low' ? -3 : -5, level === 'high' ? 6 : 4)
  const c = int(rng, level === 'low' ? -4 : -8, level === 'high' ? 10 : 6)
  const t = span(rng, level, [-2, 3], [-3, 4], [-4, 5])
  return pose(ctx, {
    typeId: 'm3-fn-value',
    typeName: '이차함수의 함숫값',
    formula: `(${a})*(${t})*(${t})+(${b})*(${t})+(${c})`,
    params: { a, b, c, t },
    mid: a * t * t,
    prompt: `y = ${a}x의 제곱 + (${b})x + (${c})에서 x = ${t}일 때 y의 값은?`,
    tex: `y=${a}x^{2}+(${b})x+(${c})`,
    scene: '이차함수에 엑스 값을 대입한다.',
    idea: '제곱을 먼저 계산하고 일차항과 상수항을 더한다.',
    step: '엑스 제곱 항의 값은',
    explain: `${a} × ${t}의 제곱에 나머지 항을 더한다.`,
    tip: 'x가 0이면 y는 상수항이다.',
  })
}

function fnAxis(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? 1 : -3, level === 'high' ? 4 : 3)
  const h = span(rng, level, [-3, 4], [-6, 6], [-10, 10])
  const coef = a === 0 ? 1 : a
  const b = -2 * coef * h
  return pose(ctx, {
    typeId: 'm3-fn-axis',
    typeName: '축의 방정식',
    formula: `(0-(${b}))/(2*(${coef}))`,
    params: { a: coef, b, h },
    mid: b,
    prompt: `y = ${coef}x의 제곱 + (${b})x의 축은 x = □이다. □에 들어갈 수는?`,
    tex: `y=${coef}x^{2}+(${b})x`,
    scene: '이차함수 그래프의 축을 구한다.',
    idea: '축의 x좌표는 x 계수를 2a로 나눈 뒤 부호를 바꾼 값이다.',
    step: 'x의 계수는',
    explain: `-(${b}) ÷ ${2 * coef}이다.`,
    tip: 'y = a(x-p)의 제곱 + q이면 축은 x = p이다.',
  })
}

function fnDisc(rng, level, ctx) {
  const a = nz(rng, 1, level === 'high' ? 4 : 3)
  const b = span(rng, level, [-4, 6], [-8, 8], [-12, 12])
  const c = span(rng, level, [-4, 5], [-8, 8], [-10, 10])
  return pose(ctx, {
    typeId: 'm3-fn-disc',
    typeName: '판별식',
    formula: `(${b})*(${b})-4*(${a})*(${c})`,
    params: { a, b, c },
    mid: b * b,
    prompt: `${a}x의 제곱 + (${b})x + (${c}) = 0의 판별식 값은?`,
    tex: `${a}x^{2}+(${b})x+(${c})=0`,
    scene: '이차방정식의 판별식을 계산한다.',
    idea: '판별식은 b의 제곱에서 4ac를 뺀 값이다.',
    step: 'b의 제곱은',
    explain: `${b * b}에서 4 × ${a} × ${c}를 뺀다.`,
    tip: '판별식이 양수이면 서로 다른 두 실근이다.',
  })
}

function trigSin(rng, level, ctx) {
  const k = span(rng, level, [2, 8], [3, 14], [4, 20])
  const hyp = 2 * k
  return pose(ctx, {
    typeId: 'm3-trig-sin',
    typeName: '사인 30도',
    formula: `(${hyp})/2`,
    params: { hyp },
    mid: hyp,
    prompt: `빗변이 ${hyp}이고 한 예각이 30도인 직각삼각형에서 30도 맞은편 변의 길이는?`,
    scene: '직각삼각형에서 sin 30도로 맞은편 변을 구한다.',
    idea: '30도의 사인은 2분의 1이므로 빗변의 절반이다.',
    step: '빗변의 길이는',
    explain: `${hyp}의 절반이다.`,
    tip: '30도의 맞은편 변은 빗변의 절반이다.',
  })
}

function trigTan(rng, level, ctx) {
  const adj = span(rng, level, [3, 12], [4, 20], [6, 30])
  return pose(ctx, {
    typeId: 'm3-trig-tan',
    typeName: '탄젠트 45도',
    formula: `(${adj})+0`,
    params: { adj },
    mid: adj,
    prompt: `한 예각이 45도인 직각삼각형에서 그 각의 이웃변이 ${adj}일 때 맞은편 변의 길이는?`,
    scene: '직각삼각형에서 tan 45도로 변의 길이를 구한다.',
    idea: '45도의 탄젠트는 1이므로 두 변이 같다.',
    step: '이웃변은',
    explain: '맞은편 변도 같은 길이이다.',
    tip: '45도이면 직각이등변삼각형이다.',
  })
}

function trig345(rng, level, ctx) {
  const k = span(rng, level, [1, 4], [2, 8], [3, 12])
  const legA = 3 * k
  const legB = 4 * k
  const hyp = 5 * k
  return pose(ctx, {
    typeId: 'm3-trig-345',
    typeName: '삼각비의 빗변',
    formula: `(${legA})*(${legA})+(${legB})*(${legB})`,
    params: { legA, legB, hyp },
    mid: legA * legA,
    prompt: `직각을 낀 두 변이 ${legA}, ${legB}일 때 빗변의 제곱은?`,
    scene: 'cos 없이 변의 제곱으로 빗변을 구한다.',
    idea: '직각삼각형에서는 두 변의 제곱의 합이 빗변의 제곱이다.',
    step: '한 변의 제곱은',
    explain: `${legA}의 제곱과 ${legB}의 제곱을 더한다.`,
    tip: '3, 4, 5를 같은 수로 곱해도 직각삼각형이다.',
  })
}

function circleInscribed(rng, level, ctx) {
  const half = span(rng, level, [15, 70], [10, 85], [8, 120])
  const central = half * 2
  return pose(ctx, {
    typeId: 'm3-circle-ins',
    typeName: '원주각',
    formula: `(${central})/2`,
    params: { central },
    mid: central,
    prompt: `같은 호에 대한 중심각이 ${central}도일 때 원주각은 몇 도인가?`,
    scene: '같은 호를 보는 원주각과 중심각을 비교한다.',
    idea: '원주각은 중심각의 절반이다.',
    step: '중심각은',
    explain: `${central}도의 절반이다.`,
    tip: '같은 호에 대한 원주각끼리는 크기가 같다.',
  })
}

function circleSemi(rng, level, ctx) {
  const a = span(rng, level, [20, 60], [15, 70], [10, 80])
  return pose(ctx, {
    typeId: 'm3-circle-semi',
    typeName: '반원의 각',
    formula: `(90)-(${a})`,
    params: { a },
    mid: 90,
    prompt: `반원 위의 각이 90도인 삼각형에서 한 예각이 ${a}도일 때 다른 예각은 몇 도인가?`,
    scene: '지름을 한 변으로 하는 원주각은 직각이다.',
    idea: '직각삼각형의 두 예각의 합은 90도이다.',
    step: '직각은',
    explain: `90도에서 ${a}도를 뺀다.`,
    tip: '지름에 대한 원주각은 항상 90도이다.',
  })
}

function circleTangent(rng, level, ctx) {
  const a = span(rng, level, [20, 60], [15, 70], [10, 75])
  return pose(ctx, {
    typeId: 'm3-circle-tan',
    typeName: '접선과 반지름',
    formula: `(90)-(${a})`,
    params: { a },
    mid: 90,
    prompt: `접선과 반지름이 수직이고, 그 삼각형의 한 각이 ${a}도일 때 나머지 예각은 몇 도인가?`,
    scene: '원에서 접선은 접점의 반지름과 수직이다.',
    idea: '직각을 빼면 두 예각의 합이 90도이다.',
    step: '접선과 반지름이 이루는 각은',
    explain: `90도에서 ${a}도를 뺀다.`,
    tip: '접선은 접점에서 반지름과 90도를 이룬다.',
  })
}

function statMean(rng, level, ctx) {
  const m = span(rng, level, [4, 15], [6, 30], [10, 40])
  const d = span(rng, level, [1, 4], [2, 8], [3, 12])
  const a = m - d
  const b = m
  const c = m + d
  return pose(ctx, {
    typeId: 'm3-stat-mean',
    typeName: '대푯값 평균',
    formula: `((${a})+(${b})+(${c}))/3`,
    params: { a, b, c },
    mid: a + b + c,
    prompt: `자료 ${a}, ${b}, ${c}의 평균은?`,
    scene: '세 자료의 평균을 대푯값으로 구한다.',
    idea: '합을 자료의 개수 3으로 나눈다.',
    step: '세 수의 합은',
    explain: `합을 3으로 나눈다.`,
    tip: '평균은 극단적인 값의 영향을 받는다.',
  })
}

function statRange(rng, level, ctx) {
  const lo = span(rng, level, [0, 12], [-4, 20], [-10, 30])
  const width = span(rng, level, [2, 10], [5, 24], [8, 40])
  const hi = lo + width
  return pose(ctx, {
    typeId: 'm3-stat-range',
    typeName: '산포 범위',
    formula: `(${hi})-(${lo})`,
    params: { lo, hi },
    mid: hi,
    prompt: `자료의 최댓값이 ${hi}이고 최솟값이 ${lo}일 때 범위는?`,
    scene: '자료가 퍼진 정도를 범위로 본다.',
    idea: '범위는 최댓값과 최솟값의 차이다.',
    step: '최댓값은',
    explain: `${hi}에서 ${lo}를 뺀다.`,
    tip: '범위만으로는 가운데 값이 어떻게 모였는지 알기 어렵다.',
  })
}

function statDev(rng, level, ctx) {
  const m = span(rng, level, [4, 16], [6, 24], [8, 30])
  const d = span(rng, level, [1, 5], [2, 9], [3, 12])
  return pose(ctx, {
    typeId: 'm3-stat-dev',
    typeName: '편차의 제곱',
    formula: `(${d})*(${d})`,
    params: { m, d },
    mid: d,
    prompt: `평균이 ${m}인 자료에서 한 값이 ${m + d}일 때, 그 편차의 제곱은?`,
    scene: '평균에서 떨어진 정도를 제곱한다.',
    idea: '편차는 자료 값에서 평균을 뺀 수이다.',
    step: '편차는',
    explain: `${d}의 제곱이다.`,
    tip: '편차의 합은 0이므로 제곱한 뒤 평균을 낸다.',
  })
}

function polyAdd(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -5 : -9, level === 'high' ? 12 : 8)
  const c = nz(rng, level === 'low' ? -5 : -9, level === 'high' ? 12 : 8)
  const b = int(rng, -6, 6)
  const d = int(rng, -6, 6)
  return pose(ctx, {
    typeId: 'h1-poly-add',
    typeName: '다항식의 덧셈',
    formula: `(${a})+(${c})`,
    params: { a, c, b, d },
    mid: a,
    prompt: `(${a}x + (${b})) + (${c}x + (${d}))에서 x의 계수는?`,
    tex: `(${a}x+(${b}))+(${c}x+(${d}))`,
    scene: '엑스 제곱이 있는 식처럼 동류항을 모아 더한다.',
    idea: '차수가 같은 항의 계수만 더한다.',
    step: '첫 계수는',
    explain: `${a}와 ${c}를 더한다.`,
    tip: '상수항도 따로 더한다.',
  })
}

function polyMul(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -6 : -10, level === 'high' ? 12 : 8)
  const b = nz(rng, level === 'low' ? -6 : -10, level === 'high' ? 12 : 8)
  return pose(ctx, {
    typeId: 'h1-poly-mul',
    typeName: '다항식의 곱',
    formula: `(${a})*(${b})`,
    params: { a, b },
    mid: a,
    prompt: `(x + (${a}))(x + (${b}))의 상수항은?`,
    tex: `(x+(${a}))(x+(${b}))`,
    scene: '두 다항식을 곱해 상수항을 구한다.',
    idea: '상수항은 두 상수끼리 곱한 값이다.',
    step: '한 상수는',
    explain: `${a} × ${b}이다.`,
    tip: 'x의 계수는 두 상수의 합이다.',
  })
}

function polyDeg(rng, level, ctx) {
  const d1 = span(rng, level, [1, 2], [1, 3], [2, 4])
  const d2 = span(rng, level, [1, 2], [1, 3], [2, 5])
  return pose(ctx, {
    typeId: 'h1-poly-deg',
    typeName: '곱의 차수',
    formula: `(${d1})+(${d2})`,
    params: { d1, d2 },
    mid: d1,
    prompt: `${d1}차식과 ${d2}차식을 곱하면 차수는?`,
    scene: '두 다항식의 곱의 차수를 정한다.',
    idea: '곱의 최고차항은 각 최고차항의 곱이므로 차수를 더한다.',
    step: '한 차수는',
    explain: `${d1}과 ${d2}를 더한다.`,
    tip: '영다항식은 차수를 정하지 않는다.',
  })
}

function remLinear(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -4 : -7, level === 'high' ? 8 : 6)
  const b = span(rng, level, [-5, 6], [-10, 10], [-15, 15])
  const c = span(rng, level, [-3, 4], [-6, 6], [-9, 9])
  return pose(ctx, {
    typeId: 'h1-rem-linear',
    typeName: '나머지정리',
    formula: `(${a})*(${c})+(${b})`,
    params: { a, b, c },
    mid: a * c,
    prompt: `f(x) = ${a}x + (${b})를 x - (${c})로 나눈 나머지는?`,
    tex: `f(x)=${a}x+(${b})`,
    scene: '일차식을 일차식으로 나눈 나머지를 구한다.',
    idea: 'x - c로 나눈 나머지는 f(c)이다.',
    step: '계수와 대입값을 곱하면',
    explain: `${a} × ${c}에 ${b}를 더한다.`,
    tip: '나머지정리는 조립제법의 마지막 수와 같다.',
  })
}

function remQuad(rng, level, ctx) {
  const b = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  const c = span(rng, level, [-5, 6], [-10, 10], [-12, 12])
  const t = span(rng, level, [-2, 3], [-4, 4], [-6, 6])
  return pose(ctx, {
    typeId: 'h1-rem-quad',
    typeName: '이차식의 나머지',
    formula: `(${t})*(${t})+(${b})*(${t})+(${c})`,
    params: { b, c, t },
    mid: t * t,
    prompt: `f(x) = x의 제곱 + (${b})x + (${c})를 x - (${t})로 나눈 나머지는?`,
    tex: `f(x)=x^{2}+(${b})x+(${c})`,
    scene: '이차식을 x - t로 나눈 나머지를 구한다.',
    idea: '나머지는 f(t) 하나이다.',
    step: '대입값의 제곱은',
    explain: `${t}의 제곱에 일차항과 상수항을 더한다.`,
    tip: '나누는 식이 일차식이면 나머지는 상수이다.',
  })
}

function remSum(rng, level, ctx) {
  const p = span(rng, level, [-5, 6], [-10, 10], [-15, 15])
  const c = span(rng, level, [-4, 6], [-8, 10], [-12, 14])
  return pose(ctx, {
    typeId: 'h1-rem-sum',
    typeName: '두 함숫값의 합',
    formula: `(2)+2*(${c})`,
    params: { p, c },
    mid: c,
    prompt: `f(x) = x의 제곱 + (${p})x + (${c})일 때 f(1) + f(-1)의 값은?`,
    tex: `f(1)+f(-1)`,
    scene: '1과 마이너스 1을 대입한 값을 더한다.',
    idea: '일차항은 부호가 반대라 사라지고 상수항이 두 번 남는다.',
    step: '상수항은',
    explain: '1의 제곱이 두 번, 상수항이 두 번이다.',
    tip: '짝수 차항만 더해지고 홀수 차항은 사라진다.',
  })
}

function hFacSum(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -6 : -12, level === 'high' ? 15 : 10)
  const b = nz(rng, level === 'low' ? -6 : -12, level === 'high' ? 15 : 10)
  return pose(ctx, {
    typeId: 'h1-fac-sum',
    typeName: '인수의 합',
    formula: `(${a})+(${b})`,
    params: { a, b },
    mid: a,
    prompt: `x의 제곱 + (${a + b})x + (${a * b})를 인수분해할 때 두 인수의 상수항의 합은?`,
    tex: `x^{2}+(${a + b})x+(${a * b})`,
    scene: '이차식을 두 일차식의 곱으로 나눈다.',
    idea: '곱이 상수항이고 합이 x의 계수인 두 수를 찾는다.',
    step: '한 수는',
    explain: `두 수의 합은 ${a + b}이다.`,
    tip: '부호까지 포함해 합과 곱을 맞춘다.',
  })
}

function hFacSquare(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -6 : -10, level === 'high' ? 12 : 8)
  const b = nz(rng, level === 'low' ? -6 : -10, level === 'high' ? 12 : 8)
  return pose(ctx, {
    typeId: 'h1-fac-square',
    typeName: '완전제곱식',
    formula: `(${a})*(${a})+2*(${a})*(${b})+(${b})*(${b})`,
    params: { a, b },
    mid: a * a,
    prompt: `(${a} + (${b}))의 제곱을 전개한 값은?`,
    tex: `(${a}+(${b}))^{2}`,
    scene: '합의 제곱을 세 항으로 전개한다.',
    idea: '제곱, 곱의 두 배, 제곱 순서로 더한다.',
    step: '첫 제곱은',
    explain: `${a}의 제곱, 2 × ${a} × ${b}, ${b}의 제곱을 더한다.`,
    tip: '가운데 항이 곱의 두 배이면 완전제곱식이다.',
  })
}

function hFacDiff(rng, level, ctx) {
  const a = span(rng, level, [3, 10], [4, 16], [6, 24])
  const b = span(rng, level, [1, 8], [2, 12], [3, 18])
  return pose(ctx, {
    typeId: 'h1-fac-diff',
    typeName: '제곱의 차',
    formula: `(${a})*(${a})-(${b})*(${b})`,
    params: { a, b },
    mid: a * a,
    prompt: `${a}의 제곱에서 ${b}의 제곱을 뺀 값은?`,
    tex: `${a}^{2}-${b}^{2}`,
    scene: '제곱의 차를 계산한다.',
    idea: '합과 차의 곱으로 생각해도 된다.',
    step: '큰 제곱은',
    explain: `${a * a}에서 ${b * b}를 뺀다.`,
    tip: '공통인수가 있으면 먼저 꺼낸다.',
  })
}

function cReal(rng, level, ctx) {
  const a = span(rng, level, [-6, 8], [-12, 12], [-20, 20])
  const c = span(rng, level, [-6, 8], [-12, 12], [-20, 20])
  const b = int(rng, -5, 5)
  const d = int(rng, -5, 5)
  return pose(ctx, {
    typeId: 'h1-c-real',
    typeName: '복소수의 실수부',
    formula: `(${a})+(${c})`,
    params: { a, b, c, d },
    mid: a,
    prompt: `(${a} + ${b}i) + (${c} + ${d}i)의 실수부는?`,
    tex: `(${a}+${b}i)+(${c}+${d}i)`,
    scene: 'i를 포함한 두 복소수를 더한다.',
    idea: '실수부끼리, 허수부끼리 더한다.',
    step: '첫 실수부는',
    explain: `${a}와 ${c}를 더한다.`,
    tip: 'i는 실수와 동류항이 아니다.',
  })
}

function cImag(rng, level, ctx) {
  const b = span(rng, level, [-6, 8], [-12, 12], [-18, 18])
  const d = span(rng, level, [-6, 8], [-12, 12], [-18, 18])
  const a = int(rng, -4, 4)
  const c = int(rng, -4, 4)
  return pose(ctx, {
    typeId: 'h1-c-imag',
    typeName: '복소수의 허수부',
    formula: `(${b})+(${d})`,
    params: { a, b, c, d },
    mid: b,
    prompt: `(${a} + ${b}i) + (${c} + ${d}i)의 허수부는?`,
    tex: `(${a}+${b}i)+(${c}+${d}i)`,
    scene: 'i 앞의 계수만 모아 허수부를 구한다.',
    idea: '허수부는 i를 뺀 계수이다.',
    step: '첫 허수부는',
    explain: `${b}와 ${d}를 더한다.`,
    tip: 'i의 제곱은 -1이다.',
  })
}

function cMod(rng, level, ctx) {
  const a = span(rng, level, [1, 6], [1, 10], [2, 14])
  const b = span(rng, level, [1, 6], [1, 10], [2, 14])
  return pose(ctx, {
    typeId: 'h1-c-mod',
    typeName: '켤레의 곱',
    formula: `(${a})*(${a})+(${b})*(${b})`,
    params: { a, b },
    mid: a * a,
    prompt: `(${a} + ${b}i)(${a} - ${b}i)의 값은?`,
    tex: `(${a}+${b}i)(${a}-${b}i)`,
    scene: 'i와 그 켤레복소수를 곱한다.',
    idea: 'i의 제곱이 -1이므로 허수부는 사라지고 두 제곱의 합이 남는다.',
    step: '실수부의 제곱은',
    explain: `${a}의 제곱과 ${b}의 제곱을 더한다.`,
    tip: '이 값은 복소수 크기의 제곱이다.',
  })
}

function linkDisc(rng, level, ctx) {
  const a = int(rng, 1, level === 'high' ? 5 : 3)
  const b = span(rng, level, [-5, 6], [-9, 9], [-14, 14])
  const c = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  return pose(ctx, {
    typeId: 'h1-link-disc',
    typeName: '이차식의 판별식',
    formula: `(${b})*(${b})-4*(${a})*(${c})`,
    params: { a, b, c },
    mid: b * b,
    prompt: `${a}x의 제곱 + (${b})x + (${c}) = 0의 판별식은?`,
    tex: `D=${b}^{2}-4\\times${a}\\times${c}`,
    scene: '이차함수와 이차방정식이 만나는 점의 개수를 판별식으로 본다.',
    idea: '판별식은 b의 제곱에서 4ac를 뺀 값이다.',
    step: 'b의 제곱은',
    explain: `${b * b}에서 4 × ${a} × ${c}를 뺀다.`,
    tip: '판별식이 0이면 그래프는 x축과 한 점에서 만난다.',
  })
}

function linkSum(rng, level, ctx) {
  const a = int(rng, 1, level === 'high' ? 6 : 4)
  const sum = span(rng, level, [-6, 8], [-10, 12], [-16, 16])
  const b = -a * sum
  const prod = span(rng, level, [-6, 8], [-10, 10], [-12, 12])
  const c = a * prod
  return pose(ctx, {
    typeId: 'h1-link-sum',
    typeName: '근의 합',
    formula: `(0-(${b}))/(${a})`,
    params: { a, b, c },
    mid: b,
    prompt: `${a}x의 제곱 + (${b})x + (${c}) = 0의 두 근의 합은?`,
    tex: `${a}x^{2}+(${b})x+(${c})=0`,
    scene: '근과 계수의 관계로 두 근의 합을 구한다.',
    idea: '두 근의 합은 x 계수를 최고차항 계수로 나눈 뒤 부호를 바꾼 값이다.',
    step: 'x의 계수는',
    explain: `-(${b}) ÷ ${a}이다.`,
    tip: '두 근의 곱은 상수항을 최고차항 계수로 나눈 값이다.',
  })
}

function linkProd(rng, level, ctx) {
  const a = int(rng, 1, level === 'high' ? 6 : 4)
  const prod = span(rng, level, [-6, 8], [-12, 12], [-18, 18])
  const c = a * prod
  const b = span(rng, level, [-4, 6], [-8, 8], [-10, 10])
  return pose(ctx, {
    typeId: 'h1-link-prod',
    typeName: '근의 곱',
    formula: `(${c})/(${a})`,
    params: { a, b, c },
    mid: c,
    prompt: `${a}x의 제곱 + (${b})x + (${c}) = 0의 두 근의 곱은?`,
    tex: `${a}x^{2}+(${b})x+(${c})=0`,
    scene: '근과 계수의 관계로 두 근의 곱을 구한다.',
    idea: '두 근의 곱은 상수항을 최고차항 계수로 나눈 값이다.',
    step: '상수항은',
    explain: `${c} ÷ ${a}이다.`,
    tip: '합을 구할 때만 부호를 바꾼다.',
  })
}

function absSum(rng, level, ctx) {
  const a = span(rng, level, [1, 8], [-6, 10], [-12, 16])
  const b = span(rng, level, [1, 6], [2, 10], [3, 15])
  return pose(ctx, {
    typeId: 'h1-abs-sum',
    typeName: '절댓값 방정식',
    formula: `(${a})*2`,
    params: { a, b },
    mid: a + b,
    prompt: `|x - (${a})| = ${b}의 두 해의 합은?`,
    tex: `|x-(${a})|=${b}`,
    scene: '절댓값 방정식의 두 해를 더한다.',
    idea: '두 해는 중심에서 같은 거리만큼 떨어져 있으므로 합은 중심의 두 배이다.',
    step: '한 해는',
    explain: `중심 ${a}를 두 배 한다.`,
    tip: '절댓값이 0보다 작을 수는 없다.',
  })
}

function cubicSum(rng, level, ctx) {
  const p = span(rng, level, [-3, 5], [-6, 8], [-10, 12])
  const q = span(rng, level, [-3, 5], [-6, 8], [-10, 12])
  const r = span(rng, level, [-3, 5], [-6, 8], [-10, 12])
  return pose(ctx, {
    typeId: 'h1-cubic-sum',
    typeName: '삼차방정식의 근',
    formula: `(${p})+(${q})+(${r})`,
    params: { p, q, r },
    mid: p + q,
    prompt: `(x - (${p}))(x - (${q}))(x - (${r})) = 0의 세 근의 합은?`,
    tex: `(x-(${p}))(x-(${q}))(x-(${r}))=0`,
    scene: '곱이 0인 삼차방정식의 근을 더한다.',
    idea: '각 인수가 0이 되는 값이 근이다.',
    step: '두 근의 합은',
    explain: `${p}, ${q}, ${r}를 더한다.`,
    tip: '근이 중근이면 그 수를 두 번 센다.',
  })
}

function intBetween(rng, level, ctx) {
  const a = span(rng, level, [0, 8], [-5, 12], [-10, 20])
  const gap = span(rng, level, [2, 6], [3, 10], [4, 16])
  const b = a + gap
  return pose(ctx, {
    typeId: 'h1-between',
    typeName: '사이의 정수',
    formula: `(${b})-(${a})-1`,
    params: { a, b },
    mid: b - a,
    prompt: `${a}보다 크고 ${b}보다 작은 정수는 몇 개인가?`,
    scene: '두 수 사이에 있는 정수의 개수를 센다.',
    idea: '차이에서 양 끝은 빠지므로 1을 더 뺀다.',
    step: '두 수의 차는',
    explain: `${b} - ${a} - 1이다.`,
    tip: '이상, 이하가 아니면 양 끝은 포함하지 않는다.',
  })
}

function countPerm(rng, level, ctx) {
  const n = span(rng, level, [3, 6], [4, 8], [5, 10])
  return pose(ctx, {
    typeId: 'h1-perm',
    typeName: '순열',
    formula: `(${n})*((${n})-1)`,
    params: { n },
    mid: n,
    prompt: `${n}개에서 2개를 뽑아 일렬로 세우는 경우의 수는?`,
    tex: `_{${n}}P_{2}`,
    scene: '순서를 따져 두 자리를 채운다.',
    idea: '첫 자리는 n가지, 둘째 자리는 남은 n-1가지이다.',
    step: '첫 자리의 경우의 수는',
    explain: `${n} × ${n - 1}이다.`,
    tip: '순열이므로 뽑는 순서가 다르면 다른 경우이다.',
  })
}

function countComb(rng, level, ctx) {
  const n = span(rng, level, [3, 8], [4, 12], [6, 16])
  return pose(ctx, {
    typeId: 'h1-comb',
    typeName: '조합',
    formula: `((${n})*((${n})-1))/2`,
    params: { n },
    mid: n * (n - 1),
    prompt: `${n}개에서 2개를 순서 없이 고르는 경우의 수는?`,
    tex: `_{${n}}C_{2}`,
    scene: '순서를 따지지 않고 둘을 고른다.',
    idea: '일렬로 세운 수에서 둘의 순서를 2로 나눈다.',
    step: '순서까지 센 값은',
    explain: `${n} × ${n - 1}을 2로 나눈다.`,
    tip: '조합은 순서만 다른 경우를 하나로 본다.',
  })
}

function countFact(rng, level, ctx) {
  const n = level === 'low' ? int(rng, 3, 5) : level === 'high' ? int(rng, 4, 7) : int(rng, 3, 6)
  const formula = Array.from({ length: n }, (_, index) => String(index + 1)).join('*')
  let partial = 1
  for (let i = 1; i < n; i += 1) partial *= i
  return pose(ctx, {
    typeId: 'h1-fact',
    typeName: '계승',
    formula,
    params: { n },
    mid: partial,
    prompt: `${n}!의 값은?`,
    tex: `${n}!`,
    scene: '1부터 그 수까지 모두 곱한다.',
    idea: '계승은 1부터 n까지의 곱이다.',
    step: '바로 앞 수까지의 곱은',
    explain: `1부터 ${n}까지 곱한다.`,
    tip: 'n!은 n × (n-1)!이다.',
  })
}

function matAdd(rng, level, ctx) {
  const a = span(rng, level, [-6, 8], [-12, 12], [-20, 20])
  const c = span(rng, level, [-6, 8], [-12, 12], [-20, 20])
  return pose(ctx, {
    typeId: 'h1-mat-add',
    typeName: '행렬의 덧셈',
    formula: `(${a})+(${c})`,
    params: { a, c },
    mid: a,
    prompt: `두 행렬의 같은 자리 성분이 ${a}, ${c}일 때 더한 행렬의 그 성분은?`,
    scene: '행렬은 같은 자리끼리 더한다.',
    idea: '행과 열이 같은 성분만 더할 수 있다.',
    step: '첫 성분은',
    explain: `${a}와 ${c}를 더한다.`,
    tip: '크기가 다르면 더할 수 없다.',
  })
}

function matMul(rng, level, ctx) {
  const a = span(rng, level, [-3, 4], [-5, 6], [-8, 8])
  const b = span(rng, level, [-3, 4], [-5, 6], [-8, 8])
  const e = span(rng, level, [-3, 4], [-5, 6], [-8, 8])
  const g = span(rng, level, [-3, 4], [-5, 6], [-8, 8])
  return pose(ctx, {
    typeId: 'h1-mat-mul',
    typeName: '행렬의 곱',
    formula: `(${a})*(${e})+(${b})*(${g})`,
    params: { a, b, e, g },
    mid: a * e,
    prompt: `왼쪽 행렬의 첫 행이 ${a}, ${b}이고 오른쪽 행렬의 첫 열이 ${e}, ${g}일 때 곱의 (1,1) 성분은?`,
    scene: '행렬의 곱은 행과 열을 짝지어 곱한다.',
    idea: '같은 순서의 성분을 곱한 뒤 더한다.',
    step: '첫 곱은',
    explain: `${a} × ${e}와 ${b} × ${g}를 더한다.`,
    tip: '행렬의 곱은 순서를 바꾸면 달라질 수 있다.',
  })
}

function matDet(rng, level, ctx) {
  const a = span(rng, level, [-4, 5], [-7, 8], [-10, 10])
  const b = span(rng, level, [-4, 5], [-7, 8], [-10, 10])
  const c = span(rng, level, [-4, 5], [-7, 8], [-10, 10])
  const d = span(rng, level, [-4, 5], [-7, 8], [-10, 10])
  return pose(ctx, {
    typeId: 'h1-mat-det',
    typeName: '행렬식',
    formula: `(${a})*(${d})-(${b})*(${c})`,
    params: { a, b, c, d },
    mid: a * d,
    prompt: `행렬 [[${a}, ${b}], [${c}, ${d}]]의 ad - bc 값은?`,
    tex: `${a}\\times${d}-${b}\\times${c}`,
    scene: '2차 정사각행렬의 행렬식을 구한다.',
    idea: '대각선 곱에서 나머지 대각선 곱을 뺀다.',
    step: '한 대각선의 곱은',
    explain: `${a} × ${d}에서 ${b} × ${c}를 뺀다.`,
    tip: '행렬식이 0이면 역행렬이 없다.',
  })
}

function geoDist(rng, level, ctx) {
  const dx = span(rng, level, [1, 6], [2, 12], [3, 18])
  const dy = span(rng, level, [1, 6], [2, 12], [3, 18])
  return pose(ctx, {
    typeId: 'h1-geo-dist',
    typeName: '두 점의 거리',
    formula: `(${dx})*(${dx})+(${dy})*(${dy})`,
    params: { dx, dy },
    mid: dx * dx,
    prompt: `두 점의 x좌표 차가 ${dx}, y좌표 차가 ${dy}일 때 거리의 제곱은?`,
    scene: '좌표평면에서 두 점 사이 거리의 제곱을 구한다.',
    idea: '가로 차의 제곱과 세로 차의 제곱을 더한다.',
    step: '가로 차의 제곱은',
    explain: `${dx}의 제곱과 ${dy}의 제곱을 더한다.`,
    tip: '거리 자체는 그 제곱근이다.',
  })
}

function geoSlope(rng, level, ctx) {
  const x1 = span(rng, level, [-4, 6], [-8, 8], [-12, 12])
  const dx = nz(rng, level === 'low' ? 1 : -6, level === 'high' ? 8 : 6)
  const m = span(rng, level, [-3, 4], [-6, 6], [-9, 9])
  const y1 = span(rng, level, [-4, 6], [-8, 8], [-12, 12])
  const x2 = x1 + dx
  const y2 = y1 + m * dx
  return pose(ctx, {
    typeId: 'h1-geo-slope',
    typeName: '직선의 기울기',
    formula: `((${y2})-(${y1}))/((${x2})-(${x1}))`,
    params: { x1, y1, x2, y2 },
    mid: y2 - y1,
    prompt: `두 점 (${x1}, ${y1}), (${x2}, ${y2})를 지나는 직선의 기울기는?`,
    tex: `(${x1},${y1}),\\ (${x2},${y2})`,
    scene: '두 점을 지나는 직선의 기울기를 구한다.',
    idea: '기울기는 y의 증가량을 x의 증가량으로 나눈 값이다.',
    step: 'y의 증가량은',
    explain: `${y2 - y1}를 ${x2 - x1}로 나눈다.`,
    tip: 'x좌표가 같으면 기울기를 정할 수 없다.',
  })
}

function geoRadius(rng, level, ctx) {
  const a = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  const b = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  const r = span(rng, level, [2, 8], [3, 12], [4, 16])
  return pose(ctx, {
    typeId: 'h1-geo-radius',
    typeName: '원의 반지름',
    formula: `(${r})*(${r})`,
    params: { a, b, r },
    mid: r,
    prompt: `중심이 (${a}, ${b})이고 반지름이 ${r}인 원의 방정식에서 우변은?`,
    tex: `(x-(${a}))^{2}+(y-(${b}))^{2}=${r * r}`,
    scene: '원의 방정식에서 반지름의 제곱을 우변에 둔다.',
    idea: '표준형 원의 우변은 반지름의 제곱이다.',
    step: '반지름은',
    explain: `${r}의 제곱이다.`,
    tip: '중심은 괄호 안의 부호를 바꾼 점이다.',
  })
}

function geoMove(rng, level, ctx) {
  const x = span(rng, level, [-8, 8], [-15, 15], [-24, 24])
  const y = span(rng, level, [-8, 8], [-15, 15], [-24, 24])
  const p = nz(rng, level === 'low' ? -5 : -10, level === 'high' ? 12 : 8)
  return pose(ctx, {
    typeId: 'h1-geo-move',
    typeName: '도형의 평행이동',
    formula: `(${x})+(${p})`,
    params: { x, y, p },
    mid: x,
    prompt: `점 (${x}, ${y})를 x축 방향으로 ${p}만큼 평행이동한 점의 x좌표는?`,
    scene: '도형을 평행이동하면 모든 점의 좌표가 같이 움직인다.',
    idea: 'x축 방향의 이동은 x좌표에만 더한다.',
    step: '원래 x좌표는',
    explain: `${x}에 ${p}를 더한다.`,
    tip: 'y축 방향으로 옮기면 y좌표만 바뀐다.',
  })
}

function setUnion(rng, level, ctx) {
  const both = span(rng, level, [0, 6], [1, 12], [2, 20])
  const onlyA = span(rng, level, [0, 8], [1, 15], [2, 24])
  const onlyB = span(rng, level, [0, 8], [1, 15], [2, 24])
  const na = both + onlyA
  const nb = both + onlyB
  return pose(ctx, {
    typeId: 'h1-set-union',
    typeName: '합집합의 원소',
    formula: `(${na})+(${nb})-(${both})`,
    params: { na, nb, both },
    mid: na + nb,
    prompt: `n(A) = ${na}, n(B) = ${nb}, n(A∩B) = ${both}일 때 n(A∪B)는?`,
    scene: '두 집합을 합칠 때 겹친 원소를 한 번만 센다.',
    idea: '합집합의 원소 수는 두 수를 더한 뒤 교집합을 뺀다.',
    step: '그냥 더한 값은',
    explain: `${na} + ${nb}에서 ${both}를 뺀다.`,
    tip: '교집합을 빼지 않으면 겹친 원소를 두 번 센다.',
  })
}

function setPower(rng, level, ctx) {
  const n = span(rng, level, [2, 4], [3, 6], [4, 8])
  return pose(ctx, {
    typeId: 'h1-set-power',
    typeName: '부분집합의 개수',
    formula: repeatMul(2, n),
    params: { n },
    mid: 2,
    prompt: `원소가 ${n}개인 집합의 부분집합은 몇 개인가?`,
    tex: `2^{${n}}`,
    scene: '각 원소를 넣을지 말지로 부분집합을 센다.',
    idea: '원소마다 두 가지이므로 2를 n번 곱한다.',
    step: '한 원소의 선택은',
    explain: `2를 ${n}번 곱한다.`,
    tip: '공집합과 자기 자신도 부분집합이다.',
  })
}

function setComp(rng, level, ctx) {
  const u = span(rng, level, [8, 20], [12, 40], [20, 80])
  const a = int(rng, 0, u)
  return pose(ctx, {
    typeId: 'h1-set-comp',
    typeName: '여집합',
    formula: `(${u})-(${a})`,
    params: { u, a },
    mid: u,
    prompt: `전체 집합의 원소가 ${u}개이고 집합 A의 원소가 ${a}개일 때 여집합의 원소는 몇 개인가?`,
    scene: '전체에서 그 집합을 빼면 여집합이 남는다.',
    idea: '여집합의 원소 수는 전체에서 A를 뺀 수이다.',
    step: '전체 원소 수는',
    explain: `${u}에서 ${a}를 뺀다.`,
    tip: '여집합과 A를 합하면 전체 집합이다.',
  })
}

function fnCompose(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -3 : -5, level === 'high' ? 6 : 4)
  const b = span(rng, level, [-3, 4], [-6, 6], [-10, 10])
  const c = nz(rng, level === 'low' ? -3 : -5, level === 'high' ? 6 : 4)
  const d = span(rng, level, [-3, 4], [-6, 6], [-10, 10])
  const k = span(rng, level, [-2, 3], [-4, 4], [-6, 6])
  return pose(ctx, {
    typeId: 'h1-fn-compose',
    typeName: '합성함수',
    formula: `(${a})*((${c})*(${k})+(${d}))+(${b})`,
    params: { a, b, c, d, k },
    mid: c * k + d,
    prompt: `f(x) = ${a}x + (${b}), g(x) = ${c}x + (${d})일 때 f(g(${k}))의 값은?`,
    tex: `f(g(${k}))`,
    scene: '안쪽 함수의 값을 먼저 구해 바깥 함수에 넣는다.',
    idea: '합성은 괄호 안부터 계산한다.',
    step: 'g의 값은',
    explain: `g(${k})를 f에 대입한다.`,
    tip: 'f(g(x))와 g(f(x))는 다를 수 있다.',
  })
}

function fnInverse(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? 1 : -4, level === 'high' ? 6 : 4)
  const coef = a === 0 ? 1 : a
  const r = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  const b = span(rng, level, [-4, 5], [-8, 8], [-10, 10])
  const k = coef * r + b
  return pose(ctx, {
    typeId: 'h1-fn-inverse',
    typeName: '역함수의 값',
    formula: `((${k})-(${b}))/(${coef})`,
    params: { a: coef, b, k },
    mid: k - b,
    prompt: `f(x) = ${coef}x + (${b})일 때 f의 역함수에 ${k}를 넣은 값은?`,
    tex: `f^{-1}(${k})`,
    scene: '역함수는 함숫값에서 원래 입력을 되돌린다.',
    idea: 'y를 알고 x를 구하는 일차방정식이다.',
    step: '상수항을 옮긴 값은',
    explain: `${k}에서 ${b}를 빼고 ${coef}로 나눈다.`,
    tip: '역함수의 그래프는 y = x에 대해 대칭이다.',
  })
}

function fnSum(rng, level, ctx) {
  const a = nz(rng, level === 'low' ? -4 : -7, level === 'high' ? 8 : 6)
  const b = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  const p = span(rng, level, [-3, 4], [-6, 6], [-10, 10])
  const q = span(rng, level, [-3, 4], [-6, 6], [-10, 10])
  return pose(ctx, {
    typeId: 'h1-fn-sum',
    typeName: '함숫값의 합',
    formula: `(${a})*(${p})+(${b})+(${a})*(${q})+(${b})`,
    params: { a, b, p, q },
    mid: a * p + b,
    prompt: `f(x) = ${a}x + (${b})일 때 f(${p}) + f(${q})의 값은?`,
    tex: `f(${p})+f(${q})`,
    scene: '두 함숫값을 각각 구해 더한다.',
    idea: '같은 일차식을 두 번 계산한다.',
    step: '첫 함숫값은',
    explain: `f(${p})와 f(${q})를 더한다.`,
    tip: '일차함수의 합은 평균 위치에 상수를 두 번 더한 값이다.',
  })
}

function ratValue(rng, level, ctx) {
  const v = nz(rng, level === 'low' ? -4 : -8, level === 'high' ? 9 : 6)
  const d = nz(rng, 2, level === 'high' ? 9 : 6)
  const t = span(rng, level, [-4, 5], [-8, 8], [-12, 12])
  const num = v * d
  const a = num - t
  const b = d - t
  const numText = a < 0 ? `x-(${Math.abs(a)})` : `x+${a}`
  const denText = b < 0 ? `x-(${Math.abs(b)})` : `x+${b}`
  return pose(ctx, {
    typeId: 'h1-rat-value',
    typeName: '유리함수의 값',
    formula: `(${num})/(${d})`,
    params: { v, d, t, a, b },
    mid: num,
    prompt: `(${numText}) / (${denText})에 x = ${t}를 대입한 값은?`,
    tex: `\\dfrac{${numText.replaceAll('x', 'x')}}{${denText}}`,
    scene: '유리함수에 분모를 0으로 만들지 않는 값을 넣는다.',
    idea: '분자와 분모를 각각 계산한 뒤 나눈다.',
    step: '분자는',
    explain: `${num} ÷ ${d}이다.`,
    tip: '분모가 0이 되는 x에서는 함수값이 없다.',
  })
}

function ratAsymp(rng, level, ctx) {
  const c = span(rng, level, [1, 6], [-8, 9], [-14, 14])
  const shown = c === 0 ? 1 : c
  return pose(ctx, {
    typeId: 'h1-rat-asymp',
    typeName: '수직점근선',
    formula: `(${shown})+0`,
    params: { c: shown },
    mid: shown,
    prompt: `y = 1 / (x - (${shown}))의 수직점근선은 x = □이다. □에 들어갈 수는?`,
    tex: `y=\\dfrac{1}{x-(${shown})}`,
    scene: '분모가 0이 되는 곳이 수직점근선이다.',
    idea: 'x에서 뺀 수가 점근선의 x좌표이다.',
    step: '분모를 0으로 만드는 수는',
    explain: `x = ${shown}에서 분모가 0이다.`,
    tip: '수직점근선에서는 함숫값이 없다.',
  })
}

function radFn(rng, level, ctx) {
  const n = span(rng, level, [2, 8], [3, 12], [5, 18])
  const shift = int(rng, 0, level === 'high' ? 10 : 5)
  const x = n * n - shift
  return pose(ctx, {
    typeId: 'h1-rad-fn',
    typeName: '무리함수의 값',
    formula: `(${n})+0`,
    params: { n, shift, x, radicand: n * n },
    mid: n * n,
    prompt: `f(x) = √(x + ${shift})일 때 f(${x})의 값은?`,
    tex: `\\sqrt{x+${shift}}`,
    scene: '무리함수의 근호 안이 완전제곱수가 되게 대입한다.',
    idea: '근호 안을 계산한 뒤 양의 제곱근을 구한다.',
    step: '근호 안은',
    explain: `${x} + ${shift} = ${n * n}이고 제곱근은 ${n}이다.`,
    tip: '근호 안은 0 이상이어야 한다.',
  })
}

export const gradeUnits = [
  unit('m1-factor', 'm1', '소인수분해', [kind('m1-factor-value', '거듭제곱의 값', factorValue), kind('m1-factor-gcd', '최대공약수', factorGcd), kind('m1-factor-lcm', '최소공배수', factorLcm)]),
  unit('m1-integer', 'm1', '정수와 유리수', [kind('m1-int-add', '정수의 덧셈', intAdd), kind('m1-int-mul', '정수의 곱셈', intMul), kind('m1-int-div', '정수의 나눗셈', intDiv)]),
  unit('m1-expr', 'm1', '문자와 식', [kind('m1-expr-coef', '동류항', exprCoef), kind('m1-expr-value', '식의 값', exprValue), kind('m1-expr-dist', '분배법칙', exprDist)]),
  unit('m1-linear', 'm1', '일차방정식', [kind('m1-eq-simple', '일차방정식', eqSimple), kind('m1-eq-both', '양변의 일차식', eqBoth), kind('m1-eq-word', '합으로 미지수', eqWord)]),
  unit('m1-graph', 'm1', '정비례와 반비례', [kind('m1-direct-y', '정비례의 값', directY), kind('m1-inverse-y', '반비례의 값', inverseY), kind('m1-direct-a', '비례상수', directA)]),
  unit('m1-angle', 'm1', '기본 도형', [kind('m1-angle-comp', '여각', angleComp), kind('m1-angle-supp', '보각', angleSupp), kind('m1-angle-parallel', '평행선의 동측내각', angleParallel)]),
  unit('m1-congruent', 'm1', '작도와 합동', [kind('m1-cong-peri', '합동인 삼각형의 둘레', congPeri), kind('m1-cong-angle', '삼각형의 나머지 각', congAngle), kind('m1-cong-side', '대응변의 합', congSide)]),
  unit('m1-plane', 'm1', '평면도형', [kind('m1-poly-sum', '내각의 합', polySum), kind('m1-poly-diag', '대각선의 개수', polyDiag), kind('m1-poly-ext', '정다각형의 외각', polyExt)]),
  unit('m1-solid', 'm1', '입체도형', [kind('m1-box-vol', '직육면체의 부피', boxVol), kind('m1-box-face', '직육면체의 겉넓이', boxFace), kind('m1-cube-vol', '정육면체의 부피', cubeVol)]),
  unit('m1-data', 'm1', '자료의 정리와 해석', [kind('m1-data-mean', '평균', dataMean), kind('m1-data-median', '중앙값', dataMedian), kind('m1-data-range', '범위', dataRange)]),
  unit('m3-sqrt', 'm3', '제곱근과 실수', [kind('m3-sqrt-value', '제곱근', sqrtValue), kind('m3-sqrt-square', '제곱', sqrtSquare), kind('m3-sqrt-int', '제곱하여 만들기', sqrtBetween)]),
  unit('m3-radical', 'm3', '근호를 포함한 식', [kind('m3-rad-mul', '근호의 곱', radMul), kind('m3-rad-add', '근호의 덧셈', radAdd), kind('m3-rad-quot', '근호의 나눗셈', radQuot)]),
  unit('m3-factor', 'm3', '다항식의 곱셈과 인수분해', [kind('m3-fac-sum', '두 수의 합', facSum), kind('m3-fac-prod', '상수항', facProd), kind('m3-fac-diff', '합차공식', facDiff)]),
  unit('m3-quad-eq', 'm3', '이차방정식', [kind('m3-quad-sum', '두 근의 합', quadSum), kind('m3-quad-prod', '두 근의 곱', quadProd), kind('m3-quad-root', '제곱이 같은 방정식', quadRoot)]),
  unit('m3-quad-fn', 'm3', '이차함수와 그래프', [kind('m3-fn-value', '이차함수의 함숫값', fnValue), kind('m3-fn-axis', '축의 방정식', fnAxis), kind('m3-fn-disc', '판별식', fnDisc)]),
  unit('m3-trig', 'm3', '삼각비', [kind('m3-trig-sin', '사인 30도', trigSin), kind('m3-trig-tan', '탄젠트 45도', trigTan), kind('m3-trig-345', '삼각비의 빗변', trig345)]),
  unit('m3-circle', 'm3', '원의 성질', [kind('m3-circle-ins', '원주각', circleInscribed), kind('m3-circle-semi', '반원의 각', circleSemi), kind('m3-circle-tan', '접선과 반지름', circleTangent)]),
  unit('m3-stats', 'm3', '대푯값과 산포도', [kind('m3-stat-mean', '대푯값 평균', statMean), kind('m3-stat-range', '산포 범위', statRange), kind('m3-stat-dev', '편차의 제곱', statDev)]),
  unit('h1-poly', 'h1', '다항식의 연산', [kind('h1-poly-add', '다항식의 덧셈', polyAdd), kind('h1-poly-mul', '다항식의 곱', polyMul), kind('h1-poly-deg', '곱의 차수', polyDeg)]),
  unit('h1-remainder', 'h1', '나머지정리', [kind('h1-rem-linear', '나머지정리', remLinear), kind('h1-rem-quad', '이차식의 나머지', remQuad), kind('h1-rem-sum', '두 함숫값의 합', remSum)]),
  unit('h1-factor', 'h1', '고차 인수분해', [kind('h1-fac-sum', '인수의 합', hFacSum), kind('h1-fac-square', '완전제곱식', hFacSquare), kind('h1-fac-diff', '제곱의 차', hFacDiff)]),
  unit('h1-complex', 'h1', '복소수와 이차방정식', [kind('h1-c-real', '복소수의 실수부', cReal), kind('h1-c-imag', '복소수의 허수부', cImag), kind('h1-c-mod', '켤레의 곱', cMod)]),
  unit('h1-quad-link', 'h1', '이차방정식과 이차함수', [kind('h1-link-disc', '이차식의 판별식', linkDisc), kind('h1-link-sum', '근의 합', linkSum), kind('h1-link-prod', '근의 곱', linkProd)]),
  unit('h1-equations', 'h1', '여러 가지 방정식과 부등식', [kind('h1-abs-sum', '절댓값 방정식', absSum), kind('h1-cubic-sum', '삼차방정식의 근', cubicSum), kind('h1-between', '사이의 정수', intBetween)]),
  unit('h1-count', 'h1', '경우의 수', [kind('h1-perm', '순열', countPerm), kind('h1-comb', '조합', countComb), kind('h1-fact', '계승', countFact)]),
  unit('h1-matrix', 'h1', '행렬과 그 연산', [kind('h1-mat-add', '행렬의 덧셈', matAdd), kind('h1-mat-mul', '행렬의 곱', matMul), kind('h1-mat-det', '행렬식', matDet)]),
  unit('h1-geometry', 'h1', '도형의 방정식', [kind('h1-geo-dist', '두 점의 거리', geoDist), kind('h1-geo-slope', '직선의 기울기', geoSlope), kind('h1-geo-radius', '원의 반지름', geoRadius), kind('h1-geo-move', '도형의 평행이동', geoMove)]),
  unit('h1-set', 'h1', '집합과 명제', [kind('h1-set-union', '합집합의 원소', setUnion), kind('h1-set-power', '부분집합의 개수', setPower), kind('h1-set-comp', '여집합', setComp)]),
  unit('h1-function', 'h1', '함수', [kind('h1-fn-compose', '합성함수', fnCompose), kind('h1-fn-inverse', '역함수의 값', fnInverse), kind('h1-fn-sum', '함숫값의 합', fnSum)]),
  unit('h1-rational', 'h1', '유리함수와 무리함수', [kind('h1-rat-value', '유리함수의 값', ratValue), kind('h1-rat-asymp', '수직점근선', ratAsymp), kind('h1-rad-fn', '무리함수의 값', radFn)]),
]
