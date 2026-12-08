import { int, pick } from '../rng.js'
import { finish, lesson } from '../problem.js'

const RHOMBUS = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [8, 15, 17],
  [9, 12, 15],
  [7, 24, 25],
]

export function paraAngle(rng, level, ctx) {
  const angle = level === 'low' ? pick(rng, [40, 50, 60, 70, 80]) : level === 'high' ? pick(rng, [35, 55, 65, 75, 110]) : int(rng, 8, 28) * 5
  const ask = level === 'low' ? 'adjacent' : level === 'mid' ? 'opposite' : 'opposite-sum'
  const answer = String(ask === 'adjacent' ? 180 - angle : ask === 'opposite' ? angle : 2 * angle)
  const prompt = {
    adjacent: `평행사변형의 한 각이 ${angle}°일 때, 이웃한 각의 크기를 구하시오.`,
    opposite: `평행사변형의 한 각이 ${angle}°일 때, 마주 보는 각의 크기를 구하시오.`,
    'opposite-sum': `평행사변형의 한 각이 ${angle}°일 때, 마주 보는 두 각의 합을 구하시오.`,
  }[ask]
  return finish({ ...ctx, rng, level, typeName: '평행사변형의 각' }, {
    typeId: 'quad-para',
    kind: 'integer',
    mode: 'choice',
    params: { angle, ask },
    parts: [{ t: 'text', v: prompt }],
    answer,
    distractors: [180 - angle, angle, 2 * angle, 180, 90, angle + 10],
    work: [{ expr: `180-${angle}`, result: 180 - angle }, { expr: `2*${angle}`, result: 2 * angle }],
    explanation: [
      { text: `이웃한 두 각의 합은 180°이므로 이웃각은 ${180 - angle}° 이다.` },
      ...(level !== 'low' ? [{ text: `마주 보는 각은 서로 같으므로 ${angle}°이고, 그 합은 ${2 * angle}° 이다.` }] : []),
      ...(level === 'high' ? [{ text: '마주 보는 두 각은 각각 같은 크기이므로 합은 한 각의 2배이다.' }] : []),
    ],
    ...lesson({
      setup: [`평행사변형의 한 각이 ${angle}도야.`],
      idea: ['이웃한 각의 합은 180도이고, 마주 보는 각은 서로 같아.'],
      calc: [
        `180 빼기 ${angle}는 ${180 - angle}이야.`,
        ...(ask === 'opposite-sum' ? [`마주 보는 각 ${angle}을 두 번 더하면 ${2 * angle}이야.`] : [`마주 보는 각은 그대로 ${angle}도야.`]),
      ],
      answer: `구하는 각은 ${answer}도야.`,
      tip: '평행사변형은 대각이 같고, 이웃각은 평각을 이뤄.',
      calcMarks: [String(180 - angle)],
      answerMarks: [answer],
    }),
    hook: '평행사변형에서 이웃한 각은 한 직선으로 붙는다.',
    visual: `한 각 ${angle}°`,
    caption: '평행사변형의 각',
  })
}

export function paraSide(rng, level, ctx) {
  const angle = pick(rng, [50, 60, 70, 80, 110, 120])
  const side = level === 'low' ? int(rng, 4, 9) : level === 'high' ? int(rng, 12, 24) : int(rng, 6, 15)
  const answer = String(side)
  return finish({ ...ctx, rng, level, typeName: '평행사변형의 대변' }, {
    typeId: 'quad-side',
    kind: 'integer',
    mode: 'choice',
    params: { angle, side },
    parts: [
      { t: 'text', v: `평행사변형 ABCD에서 AB = ${side} cm, 각 A = ${angle}°일 때, 변 CD의 길이를 구하시오.` },
    ],
    answer,
    distractors: [side, side + 1, side - 1, 180 - angle, angle, side * 2],
    work: [{ expr: `${side}*1`, result: side }, { expr: `180-${angle}`, result: 180 - angle }],
    explanation: [
      { text: `평행사변형의 대변은 길이가 같다. CD = AB = ${side} cm 이다.` },
      ...(level !== 'low' ? [{ text: `각의 크기 ${angle}°는 대변의 길이를 바꾸지 않는다. 이웃각은 ${180 - angle}°이다.` }] : []),
      ...(level === 'high' ? [{ text: '각을 길이와 섞지 않는다. 마주 보는 변만 읽으면 된다.' }] : []),
    ],
    ...lesson({
      setup: [`평행사변형에서 변 에이비는 [[cm:${side}]]이고, 각 에이는 ${angle}도야.`],
      idea: ['마주 보는 변의 길이는 서로 같아. 각의 크기는 길이를 바꾸지 않아.'],
      calc: [
        `180 빼기 ${angle}는 ${180 - angle}이지만, 이건 이웃각이야.`,
        `대변은 주어진 ${side}를 그대로 쓰면 돼.`,
      ],
      answer: `변 씨디는 [[cm:${side}]]야.`,
      tip: '각을 길이와 섞지 말고, 마주 보는 변만 읽어.',
      calcMarks: [String(side), String(180 - angle)],
      answerMarks: [String(side)],
    }),
    hook: '마주 보는 변은 길이가 같다.',
    visual: `AB = ${side}cm`,
    caption: '평행사변형의 대변',
  })
}

export function rhombusSide(rng, level, ctx) {
  const pool = level === 'low' ? RHOMBUS.slice(0, 2) : level === 'high' ? RHOMBUS.slice(2) : RHOMBUS.slice(0, 4)
  const [m, n, side] = pick(rng, pool)
  const answer = String(side)
  return finish({ ...ctx, rng, level, typeName: '마름모의 변' }, {
    typeId: 'quad-rhombus',
    kind: 'integer',
    mode: 'choice',
    params: { m, n, side },
    parts: [
      { t: 'text', v: `마름모의 두 대각선 길이가 ${2 * m} cm, ${2 * n} cm일 때, 한 변의 길이를 구하시오.` },
    ],
    answer,
    distractors: [side, m + n, 2 * m, 2 * n, side + 1, m * n > 40 ? side + 2 : m * n],
    work: [{ expr: `${m}*${m}+${n}*${n}`, result: side * side }],
    explanation: [
      { text: `대각선은 서로를 이등분하고 수직이다. 반 조각은 ${m} cm, ${n} cm 이다.` },
      ...(level !== 'low' ? [{ text: `피타고라스 정리로 ${m}²+${n}² = ${side * side} = ${side}² 이므로 변의 길이는 ${side} cm 이다.` }] : []),
      ...(level === 'high' ? [{ text: '대각선 전체 길이가 아니라 이등분된 길이를 직각삼각형의 두 변으로 쓴다.' }] : []),
    ],
    ...lesson({
      setup: [`마름모의 두 대각선은 [[cm:${2 * m}]]와 [[cm:${2 * n}]]야.`],
      idea: ['대각선은 서로를 수직이등분하니까, 직각삼각형의 두 변은 그 절반이야.'],
      calc: [
        `절반은 ${m}과 ${n}이야.`,
        `${m}의제곱은 ${m * m}이고, ${n}의제곱은 ${n * n}이야.`,
        `${m * m} 더하기 ${n * n}은 ${side * side}이고, 이것은 ${side}의제곱이야.`,
      ],
      answer: `한 변은 [[cm:${side}]]야.`,
      tip: '대각선 전체가 아니라 이등분한 길이를 넣어.',
      calcMarks: [String(m * m), String(side * side)],
      answerMarks: [String(side)],
    }),
    hook: '마름모 대각선은 수직으로 만난다.',
    visual: `대각선 ${2 * m}cm, ${2 * n}cm`,
    caption: '마름모의 대각선과 변',
  })
}

export const unit = {
  id: 'm2-quad',
  grade: 'm2',
  semester: 2,
  name: '사각형의 성질',
  types: [
    { id: 'quad-para', name: '평행사변형의 각', generate: paraAngle },
    { id: 'quad-side', name: '평행사변형의 대변', generate: paraSide },
    { id: 'quad-rhombus', name: '마름모의 변', generate: rhombusSide },
  ],
}
