import { int, pick } from '../rng.js'
import { finish, lesson } from '../problem.js'

const RATIOS = {
  low: [[1, 2], [1, 3], [2, 3], [1, 4]],
  mid: [[1, 2], [2, 3], [3, 4], [2, 5], [1, 4]],
  high: [[2, 3], [3, 5], [4, 5], [3, 4], [2, 7], [1, 4]],
}

export function correspondingSide(rng, level, ctx) {
  const [p, q] = pick(rng, RATIOS[level])
  const k = level === 'low' ? int(rng, 2, 5) : level === 'high' ? int(rng, 3, 8) : int(rng, 2, 7)
  const small = k * p
  const large = k * q
  const diff = large - small
  const ask = level === 'high' ? 'diff' : 'direct'
  const answer = String(large)
  const prompt = ask === 'diff'
    ? `두 도형의 닮음비가 ${p}:${q}이고, 대응하는 변의 차가 ${diff} cm일 때, 긴 변의 길이를 구하시오.`
    : `두 도형의 닮음비가 ${p}:${q}이다. 작은 쪽의 변이 ${small} cm일 때, 대응하는 큰 쪽의 변을 구하시오.`
  return finish({ ...ctx, rng, level, typeName: '닮음비와 변' }, {
    typeId: 'sim-side',
    kind: 'integer',
    mode: 'choice',
    params: { p, q, k, small, large, diff, ask },
    parts: [{ t: 'text', v: prompt }],
    answer,
    distractors: [large, small, diff, k * (p + q), large + p, small * q],
    work: [{ expr: `${k}*${q}`, result: large }, { expr: `${k}*${q}-${k}*${p}`, result: diff }],
    explanation: [
      { text: `닮음비 ${p}:${q}에서 실제 길이는 ${k}배인 ${small} cm, ${large} cm 이다.` },
      ...(level !== 'low' ? [{ text: `차이는 ${diff} cm이고, 긴 변은 ${large} cm 이다.` }] : []),
      ...(level === 'high' ? [{ text: `차가 ${diff} cm이면 비의 차이 ${q - p}가 ${k} cm에 해당한다. 긴 변은 ${q}×${k} = ${large} cm 이다.` }] : []),
    ],
    ...lesson({
      setup: [
        ask === 'diff'
          ? `닮음비는 [[ratio:${p}:${q}]]이고, 대응변의 차는 [[cm:${diff}]]야.`
          : `닮음비는 [[ratio:${p}:${q}]]이고, 작은 변은 [[cm:${small}]]야.`,
      ],
      idea: ['같은 배율을 비의 두 수에 곱하면 실제 길이가 돼.'],
      calc: [
        ask === 'diff'
          ? `${diff} 나누기 ${q - p}는 배율 ${k}이야.`
          : `${small} 나누기 ${p}는 배율 ${k}이야.`,
        `${k} 곱하기 ${q}는 ${large}이야.`,
      ],
      answer: `긴 변은 [[cm:${large}]]야.`,
      tip: p === 1 && q === 4 ? '길이가 [[times:4]]이면 넓이는 그 제곱 배야.' : '비의 앞과 뒤에 같은 배율을 곱해.',
      calcMarks: [String(k)],
      answerMarks: [String(large)],
    }),
    hook: '닮음비는 변의 길이에 그대로 적용된다.',
    visual: `닮음비 ${p}:${q}`,
    caption: '닮음비와 대응하는 변',
  })
}

export function areaRatio(rng, level, ctx) {
  const [p, q] = pick(rng, RATIOS[level])
  const k = level === 'low' ? int(rng, 1, 4) : int(rng, 1, 6)
  const small = k * p * p
  const large = k * q * q
  const answer = String(level === 'high' ? small : large)
  const prompt = level === 'high'
    ? `두 도형의 닮음비가 ${p}:${q}이고, 큰 쪽의 넓이가 ${large} cm²일 때, 작은 쪽의 넓이를 구하시오.`
    : `두 도형의 닮음비가 ${p}:${q}이고, 작은 쪽의 넓이가 ${small} cm²일 때, 큰 쪽의 넓이를 구하시오.`
  return finish({ ...ctx, rng, level, typeName: '닮음비와 넓이' }, {
    typeId: 'sim-area',
    kind: 'integer',
    mode: 'choice',
    params: { p, q, k, small, large, ask: level === 'high' ? 'small' : 'large' },
    parts: [{ t: 'text', v: prompt }],
    answer,
    distractors: [large, small, k * p * q, large + small, small * q, large * p],
    work: [{ expr: `${k}*${p}*${p}`, result: small }, { expr: `${k}*${q}*${q}`, result: large }],
    explanation: [
      { text: `넓이비는 닮음비의 제곱이므로 ${p * p}:${q * q} 이다.` },
      ...(level !== 'low' ? [{ text: `작은 넓이 ${small}, 큰 넓이 ${large} 이다.` }] : []),
      ...(level === 'high' ? [{ text: `큰 넓이에서 넓이비를 거꾸로 적용하면 작은 넓이는 ${small} cm² 이다.` }] : []),
    ],
    ...lesson({
      setup: [
        level === 'high'
          ? `닮음비는 [[ratio:${p}:${q}]]이고, 큰 넓이는 ${large}야.`
          : `닮음비는 [[ratio:${p}:${q}]]이고, 작은 넓이는 ${small}야.`,
      ],
      idea: ['넓이비는 닮음비를 제곱한 값이야.'],
      calc: [
        `${p}의제곱은 ${p * p}이고, ${q}의제곱은 ${q * q}이야.`,
        `${small} 나누기 ${p * p}는 ${k}이고, ${k} 곱하기 ${q * q}는 ${large}이야.`,
      ],
      answer: level === 'high' ? `작은 넓이는 ${small}이야.` : `큰 넓이는 ${large}이야.`,
      tip: p === 1 && q === 4 ? '길이가 [[times:4]]이면 넓이는 열여섯 배야.' : '변의 비를 제곱한 뒤에 넓이를 곱해.',
      calcMarks: [String(p * p), String(q * q)],
      answerMarks: [String(level === 'high' ? small : large)],
    }),
    hook: '넓이는 닮음비를 제곱해야 한다.',
    visual: `닮음비 ${p}:${q}`,
    caption: '닮음비와 넓이비',
  })
}

export function parallelLine(rng, level, ctx) {
  const m = level === 'low' ? pick(rng, [1, 2]) : int(rng, 1, 4)
  const n = level === 'low' ? pick(rng, [2, 3]) : int(rng, 2, 6)
  const k = level === 'high' ? int(rng, 2, 6) : int(rng, 1, 5)
  const ad = k * m
  const db = k * n
  const ab = ad + db
  const answer = String(level === 'mid' ? db : ad)
  const prompt = level === 'mid'
    ? `삼각형 ABC에서 DE가 BC에 평행하고 AD:DB = ${m}:${n}, AB = ${ab} cm일 때, DB의 길이를 구하시오.`
    : `삼각형 ABC에서 DE가 BC에 평행하고 AD:DB = ${m}:${n}, AB = ${ab} cm일 때, AD의 길이를 구하시오.`
  return finish({ ...ctx, rng, level, typeName: '평행선과 선분' }, {
    typeId: 'sim-parallel',
    kind: 'integer',
    mode: 'choice',
    params: { m, n, k, ad, db, ab },
    parts: [{ t: 'text', v: prompt }],
    answer,
    distractors: [ad, db, ab, k, m + n, ad + 1],
    work: [{ expr: `${k}*${m}`, result: ad }, { expr: `${k}*${n}`, result: db }, { expr: `${ad}+${db}`, result: ab }],
    explanation: [
      { text: `AD:DB = ${m}:${n} 이고 AB = AD+DB = ${ab} cm 이므로 한 칸은 ${k} cm 이다.` },
      ...(level !== 'low' ? [{ text: `AD = ${ad} cm, DB = ${db} cm 이다.` }] : []),
      ...(level === 'high' ? [{ text: '평행선이 만드는 작은 삼각형은 큰 삼각형과 닮음이고, 꼭짓점부터의 선분비가 닮음비이다.' }] : []),
    ],
    ...lesson({
      setup: [`에이디대디비가 [[ratio:${m}:${n}]]이고, 에이비는 [[cm:${ab}]]야.`],
      idea: ['비의 합으로 전체를 나누면 한 칸의 길이가 나와.'],
      calc: [
        `${m}과 ${n}의 합은 ${m + n}이야.`,
        `${ab}를 ${m + n}로 나누면 한 칸은 [[cm:${k}]]야.`,
      ],
      answer: level === 'mid' ? `디비는 ${n}칸이니까 [[cm:${db}]]야.` : `에이디는 ${m}칸이니까 [[cm:${ad}]]야.`,
      tip: '평행선이면 꼭짓점에서 자른 비가 닮음비와 같아.',
      calcMarks: [String(m + n), String(k)],
      answerMarks: [String(level === 'mid' ? db : ad)],
    }),
    hook: '평행선은 변을 같은 비로 나눈다.',
    visual: `AD:DB = ${m}:${n}, AB = ${ab}cm`,
    caption: '평행선과 선분의 비',
  })
}

export const unit = {
  id: 'm2-similarity',
  grade: 'm2',
  semester: 2,
  name: '도형의 닮음',
  types: [
    { id: 'sim-side', name: '닮음비와 변', generate: correspondingSide },
    { id: 'sim-area', name: '닮음비와 넓이', generate: areaRatio },
    { id: 'sim-parallel', name: '평행선과 선분', generate: parallelLine },
  ],
}
