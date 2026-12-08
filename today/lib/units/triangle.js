import { int, pick } from '../rng.js'
import { isosceles } from '../figures.js'
import { finish, lesson } from '../problem.js'

const VERTICES = {
  low: [40, 60, 80],
  mid: [20, 40, 50, 70, 100],
  high: [30, 40, 70, 110, 120, 140],
}

export function isoBase(rng, level, ctx) {
  const vertex = pick(rng, VERTICES[level])
  const base = (180 - vertex) / 2
  let answer = String(base)
  let ask = 'base'
  if (level === 'mid') {
    ask = 'vertex'
    answer = String(vertex)
  }
  if (level === 'high') {
    ask = 'exterior'
    answer = String(180 - base)
  }
  const prompt = {
    base: `이등변삼각형의 꼭지각이 ${vertex}°일 때, 밑각의 크기를 구하시오.`,
    vertex: `이등변삼각형의 밑각이 ${base}°일 때, 꼭지각의 크기를 구하시오.`,
    exterior: `이등변삼각형의 꼭지각이 ${vertex}°이다. 밑각의 외각의 크기를 구하시오.`,
  }[ask]
  return finish({ ...ctx, rng, level, typeName: '이등변삼각형의 각' }, {
    typeId: 'tri-iso',
    kind: 'integer',
    mode: 'choice',
    params: { vertex, base, ask },
    parts: [{ t: 'text', v: prompt }],
    figure: isosceles(ask === 'vertex' ? '?' : vertex),
    answer,
    distractors: [base, vertex, 180 - vertex, 180 - base, base + vertex, Math.abs(vertex - base)],
    work: [{ expr: `(180-${vertex})/2`, result: base }, { expr: `180-${base}`, result: 180 - base }],
    explanation: [
      { text: `두 밑각은 같다. 밑각은 (180-${vertex})÷2 = ${base}° 이다.` },
      ...(level !== 'low' ? [{ text: ask === 'vertex' ? `밑각이 ${base}°이면 꼭지각은 180-2×${base} = ${vertex}° 이다.` : `밑각의 외각은 180-${base} = ${180 - base}° 이다.` }] : []),
      ...(level === 'high' ? [{ text: '외각은 이웃하지 않은 두 내각의 합과 같고, 삼각형에서는 180°에서 그 내각을 뺀 값이다.' }] : []),
    ],
    ...lesson({
      setup: [
        ask === 'vertex'
          ? `이등변삼각형의 밑각이 ${base}도일 때 꼭지각을 구하자.`
          : `이등변삼각형의 꼭지각이 ${vertex}도야.`,
      ],
      idea: ['두 밑각은 같고, 세 각의 합은 180도야.'],
      calc: [
        `180 빼기 ${vertex}는 ${180 - vertex}이야.`,
        `${180 - vertex}를 2로 나누면 밑각은 ${base}도야.`,
        ...(ask === 'exterior' ? [`180 빼기 밑각 ${base}는 ${180 - base}이야.`] : []),
        ...(ask === 'vertex' ? [`180 빼기 밑각 두 개, 곧 ${base} 곱하기 2는 ${vertex}이야.`] : []),
      ],
      answer: `구하는 각은 ${answer}도야.`,
      tip: '이등변삼각형은 밑각이 같다는 것부터 써.',
      calcMarks: [String(180 - vertex)],
      answerMarks: [answer],
    }),
    hook: '이등변삼각형은 밑각이 같다.',
    visual: `꼭지각 ${vertex}°`,
    caption: '이등변삼각형의 밑각',
  })
}

export function circumAngle(rng, level, ctx) {
  const angle = level === 'low' ? pick(rng, [20, 30, 40, 50]) : level === 'high' ? pick(rng, [25, 35, 40, 55, 70]) : pick(rng, [20, 30, 40, 60, 70])
  const central = 2 * angle
  const base = 90 - angle
  const answer = String(level === 'low' ? central : level === 'mid' ? angle : base)
  const ask = level === 'low' ? 'central' : level === 'mid' ? 'inscribed' : 'radius-base'
  const prompt = {
    central: `삼각형 ABC의 외심을 O라 하자. 각 A가 ${angle}°일 때, 중심각 BOC의 크기를 구하시오.`,
    inscribed: `삼각형 ABC의 외심을 O라 하자. 중심각 BOC가 ${central}°일 때, 각 A의 크기를 구하시오.`,
    'radius-base': `삼각형 ABC의 외심을 O라 하자. 각 A가 ${angle}°일 때, 이등변삼각형 OBC에서 각 OBC의 크기를 구하시오.`,
  }[ask]
  return finish({ ...ctx, rng, level, typeName: '외심과 중심각' }, {
    typeId: 'tri-circum',
    kind: 'integer',
    mode: 'choice',
    params: { angle, central, base, ask },
    parts: [{ t: 'text', v: prompt }],
    answer,
    distractors: [central, angle, base, 180 - central, 90 - angle, central + angle],
    work: [{ expr: `2*${angle}`, result: central }, { expr: `(180-${central})/2`, result: base }],
    explanation: [
      { text: `같은 호 BC에 대한 중심각은 원주각의 2배이므로 각 BOC = 2×${angle} = ${central}° 이다.` },
      ...(level !== 'low' ? [{ text: `OB와 OC는 반지름으로 같다. 각 OBC = (180-${central})÷2 = ${base}° 이다.` }] : []),
      ...(level === 'high' ? [{ text: '이등변삼각형 OBC의 꼭지각이 중심각이다. 밑각은 꼭지각을 뺀 나머지를 이등분한다.' }] : []),
    ],
    ...lesson({
      setup: [`각 에이가 ${angle}도인 삼각형에서 외심의 각을 구하자.`],
      idea: ['같은 호에서 중심각은 원주각의 두 배야.'],
      calc: [
        `${angle} 곱하기 2는 ${central}이야.`,
        ...(ask === 'radius-base' ? [`180 빼기 ${central}은 ${180 - central}이고, 2로 나누면 ${base}이야.`] : []),
      ],
      answer: `구하는 각은 ${answer}도야.`,
      tip: ask === 'radius-base' ? '반지름 두 변은 같으므로 그 삼각형은 이등변이야.' : '중심각만 두 배로 기억하면 돼.',
      calcMarks: [String(central)],
      answerMarks: [answer],
    }),
    hook: '중심각은 원주각의 두 배다.',
    visual: `각 A = ${angle}°`,
    caption: '외심과 중심각',
  })
}

export function incenterAngle(rng, level, ctx) {
  const a = pick(rng, level === 'low' ? [40, 60, 80] : [40, 50, 60, 70, 80])
  let b = pick(rng, [40, 50, 60, 70])
  if (a + b >= 160) b = 40
  const c = 180 - a - b
  const answer = String(90 + a / 2)
  const prompt = level === 'high'
    ? `삼각형 ABC의 내심을 I라 하자. 각 B = ${b}°, 각 C = ${c}°일 때, 각 BIC의 크기를 구하시오.`
    : `삼각형 ABC의 내심을 I라 하자. 각 A = ${a}°, 각 B = ${b}°일 때, 각 BIC의 크기를 구하시오.`
  return finish({ ...ctx, rng, level, typeName: '내심과 각' }, {
    typeId: 'tri-in',
    kind: 'integer',
    mode: 'choice',
    params: { a, b, c },
    parts: [{ t: 'text', v: prompt }],
    answer,
    distractors: [90 + a / 2, 90 + b / 2, a, 180 - a, 90 + c / 2, a / 2],
    work: [
      { expr: `180-${b}-${c}`, result: a },
      { expr: `90+${a}/2`, result: 90 + a / 2 },
    ],
    explanation: [
      level === 'high'
        ? { text: `각 A = 180-${b}-${c} = ${a}° 이다.` }
        : { text: `내심에서 각 BIC = 90° + (각 A)÷2 이다.` },
      ...(level !== 'low' ? [{ text: `90 + ${a}/2 = ${90 + a / 2}° 이다.` }] : []),
      ...(level === 'high' ? [{ text: '각 A를 먼저 구한 뒤에 내심 공식을 쓴다.' }] : []),
    ],
    ...lesson({
      setup: [level === 'high' ? `각 비가 ${b}도, 각 씨가 ${c}도인 삼각형의 내심을 보자.` : `각 에이가 ${a}도인 삼각형의 내심을 보자.`],
      idea: ['내심에서 두 변이 이루는 각은 90도에 그 꼭지각의 반을 더한 값이야.'],
      calc: [
        ...(level === 'high' ? [`180 빼기 ${b} 빼기 ${c}는 ${a}라서 각 에이는 ${a}도야.`] : []),
        `${a}의 반은 ${a / 2}이야.`,
        `90 더하기 ${a / 2}는 ${90 + a / 2}이야.`,
      ],
      answer: `각 비아이씨는 ${answer}도야.`,
      tip: '각 에이를 모르면 세 각의 합 180으로 먼저 구해.',
      calcMarks: [String(a / 2)],
      answerMarks: [answer],
    }),
    hook: '내심의 각은 90도에서 시작이다.',
    visual: `각 A = ${a}°`,
    caption: '내심과 각 BIC',
  })
}

export const unit = {
  id: 'm2-triangle',
  grade: 'm2',
  semester: 2,
  name: '이등변삼각형과 외심·내심',
  types: [
    { id: 'tri-iso', name: '이등변삼각형의 각', generate: isoBase },
    { id: 'tri-circum', name: '외심과 중심각', generate: circumAngle },
    { id: 'tri-in', name: '내심과 각', generate: incenterAngle },
  ],
}
