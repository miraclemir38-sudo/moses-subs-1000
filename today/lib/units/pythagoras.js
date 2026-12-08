import { int, pick } from '../rng.js'
import { rightTriangle, rectangle } from '../figures.js'
import { finish, lesson } from '../problem.js'

const POOL = {
  low: [[3, 4, 5], [6, 8, 10]],
  mid: [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]],
  high: [[8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37], [15, 20, 25], [9, 40, 41]],
}

export function hypotenuse(rng, level, ctx) {
  const [a, b, c] = pick(rng, POOL[level])
  return finish({ ...ctx, rng, level, typeName: '빗변의 길이' }, {
    typeId: 'pyth-hyp',
    kind: 'integer',
    mode: 'choice',
    params: { a, b, c },
    parts: [
      { t: 'text', v: `직각삼각형의 두 직각변의 길이가 ${a} cm, ${b} cm일 때, 빗변의 길이를 구하시오.` },
    ],
    figure: rightTriangle(`${a}cm`, `${b}cm`),
    answer: String(c),
    distractors: [c, a + b, c + 1, c - 1, a + b - 1, Math.abs(b - a)],
    work: [{ expr: `${a}*${a}+${b}*${b}`, result: c * c }],
    explanation: [
      { text: `피타고라스 정리에 따라 빗변의 제곱은 ${a}²+${b}² = ${c * c} 이다.` },
      ...(level !== 'low' ? [{ text: `${c * c} = ${c}² 이므로 빗변은 ${c} cm 이다.` }] : []),
      ...(level === 'high' ? [{ text: '길이는 양수이므로 제곱근 중 양의 값을 고른다.' }] : []),
    ],
    ...lesson({
      setup: [`직각을 낀 두 변이 [[cm:${a}]]와 [[cm:${b}]]야.`],
      idea: ['빗변의 제곱은 두 직각변의 제곱을 더한 값이야.'],
      calc: [
        `${a}의제곱은 ${a * a}이야.`,
        `${b}의제곱은 ${b * b}이야.`,
        `${a * a} 더하기 ${b * b}는 ${c * c}이야.`,
        `${c * c}는 ${c}의제곱이야.`,
      ],
      answer: `빗변은 [[cm:${c}]]야.`,
      calcMarks: [String(a * a), String(c * c)],
      answerMarks: [String(c)],
    }),
    hook: '직각만 보이면 빗변의 제곱부터 생각한다.',
    visual: `직각변 ${a}cm, ${b}cm`,
    caption: '빗변의 길이',
  })
}

export function leg(rng, level, ctx) {
  const triple = pick(rng, POOL[level])
  const hideA = rng() < 0.5
  const a = hideA ? triple[0] : triple[1]
  const known = hideA ? triple[1] : triple[0]
  const c = triple[2]
  return finish({ ...ctx, rng, level, typeName: '한 변의 길이' }, {
    typeId: 'pyth-leg',
    kind: 'integer',
    mode: 'choice',
    params: { a, b: known, c },
    parts: [
      { t: 'text', v: `직각삼각형의 빗변이 ${c} cm, 한 직각변이 ${known} cm일 때, 나머지 직각변의 길이를 구하시오.` },
    ],
    figure: rightTriangle('?', `${known}cm`),
    answer: String(a),
    distractors: [a, c - known, a + 1, a - 1, known, c],
    work: [{ expr: `${c}*${c}-${known}*${known}`, result: a * a }],
    explanation: [
      { text: `모르는 변의 제곱은 ${c}²-${known}² = ${a * a} 이다.` },
      ...(level !== 'low' ? [{ text: `${a * a} = ${a}² 이므로 나머지 변은 ${a} cm 이다.` }] : []),
      ...(level === 'high' ? [{ text: '빗변의 제곱에서 아는 직각변의 제곱을 빼야 한다. 더하면 안 된다.' }] : []),
    ],
    ...lesson({
      setup: [`빗변은 [[cm:${c}]]이고, 아는 직각변은 [[cm:${known}]]야.`],
      idea: ['빗변의 제곱에서 아는 변의 제곱을 빼.'],
      calc: [
        `${c}의제곱은 ${c * c}이야.`,
        `${known}의제곱은 ${known * known}이야.`,
        `${c * c} 빼기 ${known * known}은 ${a * a}이고, 이것은 ${a}의제곱이야.`,
      ],
      answer: `나머지 변은 [[cm:${a}]]야.`,
      calcMarks: [String(c * c), String(a * a)],
      answerMarks: [String(a)],
    }),
    hook: '빗변을 알 때는 제곱을 빼면 된다.',
    visual: `빗변 ${c}cm, 한 변 ${known}cm`,
    caption: '직각변 한 변 구하기',
  })
}

export function rectDiagonal(rng, level, ctx) {
  const [a, b, c] = pick(rng, POOL[level])
  return finish({ ...ctx, rng, level, typeName: '직사각형의 대각선' }, {
    typeId: 'pyth-rect',
    kind: 'integer',
    mode: 'choice',
    params: { a, b, c },
    parts: [
      { t: 'text', v: `가로 ${a} cm, 세로 ${b} cm인 직사각형의 대각선 길이를 구하시오.` },
    ],
    figure: rectangle(a, b),
    answer: String(c),
    distractors: [c, a + b, c + 1, c - 1, Math.abs(a - b) + 1, a + b - 2],
    work: [{ expr: `${a}*${a}+${b}*${b}`, result: c * c }],
    explanation: [
      { text: `대각선은 직각삼각형의 빗변이다. ${a}²+${b}² = ${c * c} = ${c}².` },
      ...(level !== 'low' ? [{ text: `대각선의 길이는 ${c} cm 이다.` }] : []),
      ...(level === 'high' ? [{ text: '가로와 세로가 직각을 이루므로 피타고라스 정리를 그대로 쓴다.' }] : []),
    ],
    ...lesson({
      setup: [`가로가 [[cm:${a}]]이고 세로가 [[cm:${b}]]인 직사각형이야.`],
      idea: ['대각선은 직각삼각형의 빗변이라서, 가로의제곱과 세로의제곱을 더해.'],
      calc: [
        `${a}의제곱은 ${a * a}이고, ${b}의제곱은 ${b * b}이야.`,
        `${a * a} 더하기 ${b * b}는 ${c * c}이고, 이것은 ${c}의제곱이야.`,
      ],
      answer: `대각선은 [[cm:${c}]]야.`,
      calcMarks: [String(a * a), String(c * c)],
      answerMarks: [String(c)],
    }),
    hook: '직사각형 대각선은 직각삼각형의 빗변이다.',
    visual: `가로 ${a}cm, 세로 ${b}cm`,
    caption: '직사각형의 대각선',
  })
}

export function rightIso(rng, level, ctx) {
  const leg = level === 'high' ? int(rng, 3, 10) * 2 : level === 'mid' ? int(rng, 4, 12) : int(rng, 3, 6)
  const square = 2 * leg * leg
  const area = (leg * leg) / 2
  const ask = level === 'high' ? 'area' : 'square'
  const answer = String(ask === 'area' ? area : square)
  const prompt = ask === 'area'
    ? `직각이등변삼각형의 직각을 낀 변이 ${leg} cm일 때, 삼각형의 넓이를 구하시오.`
    : `직각이등변삼각형의 직각을 낀 변이 ${leg} cm일 때, 빗변의 제곱을 구하시오.`
  return finish({ ...ctx, rng, level, typeName: '직각이등변삼각형' }, {
    typeId: 'pyth-iso',
    kind: 'integer',
    mode: 'choice',
    params: { leg, square, area, ask },
    parts: [{ t: 'text', v: prompt }],
    figure: rightTriangle(`${leg}cm`, `${leg}cm`),
    answer,
    distractors: [square, area, leg * leg, leg * 2, square + leg, area + leg],
    work: [{ expr: `2*${leg}*${leg}`, result: square }, { expr: `${leg}*${leg}/2`, result: area }],
    explanation: [
      { text: `두 직각변이 같으므로 빗변의 제곱은 ${leg}²+${leg}² = ${square} 이다.` },
      ...(level !== 'low' ? [{ text: `넓이는 ${leg}×${leg}÷2 = ${area} cm² 이다.` }] : []),
      ...(level === 'high' ? [{ text: '빗변 길이는 루트가 남지만, 넓이는 두 직각변만으로 정수이다.' }] : []),
    ],
    ...lesson({
      setup: [`[[tri:right-isosceles]]의 직각변은 [[cm:${leg}]]야.`],
      idea: ['두 직각변이 같으니 빗변의 제곱은 한 변의 제곱을 두 배 한 값이야.'],
      calc: [
        `${leg}의제곱은 ${leg * leg}이야.`,
        ask === 'area'
          ? `${leg * leg}를 2로 나누면 넓이는 ${area}이야.`
          : `${leg * leg} 더하기 ${leg * leg}는 ${square}이야.`,
      ],
      answer: ask === 'area' ? `넓이는 ${area}이야.` : `빗변의 제곱은 ${square}이야.`,
      tip: '길이를 근호로 쓰지 않아도, 제곱이나 넓이는 정수로 나와.',
      calcMarks: [String(leg * leg)],
      answerMarks: [answer],
    }),
    hook: '직각이등변이면 제곱부터 보면 수가 깔끔하다.',
    visual: `직각변 ${leg}cm`,
    caption: '직각이등변삼각형',
  })
}

export const unit = {
  id: 'm2-pythagoras',
  grade: 'm2',
  semester: 2,
  name: '피타고라스 정리',
  types: [
    { id: 'pyth-hyp', name: '빗변의 길이', generate: hypotenuse },
    { id: 'pyth-leg', name: '한 변의 길이', generate: leg },
    { id: 'pyth-rect', name: '직사각형의 대각선', generate: rectDiagonal },
    { id: 'pyth-iso', name: '직각이등변삼각형', generate: rightIso },
  ],
}
