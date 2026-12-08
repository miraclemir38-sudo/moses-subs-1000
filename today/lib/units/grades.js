import { intDistractors } from '../choices.js'
import { readingHasBatchim } from '../josa.js'
import { finish, lesson, sayNumber } from '../problem.js'
import { int } from '../rng.js'

function evalFormula(formula) {
  if (!/^[-+*/().\d\s]+$/.test(formula)) throw new Error(`식 거부 ${formula}`)
  return Function(`"use strict"; return (${formula})`)()
}

function dot(text) {
  const value = String(text).trim()
  return /[.?!]$/.test(value) ? value : `${value}.`
}

function ya(n) {
  return `${sayNumber(n)}${readingHasBatchim(n) ? '이야' : '야'}`
}

function eul(n) {
  return `${sayNumber(n)}${readingHasBatchim(n) ? '을' : '를'}`
}

function eun(n) {
  return `${sayNumber(n)}${readingHasBatchim(n) ? '은' : '는'}`
}

function euro(n) {
  return `${sayNumber(n)}${readingHasBatchim(n) ? '으로' : '로'}`
}

function coefX(a) {
  if (a === 1) return '엑스'
  if (a === -1) return '마이너스엑스'
  if (a < 0) return `마이너스 ${Math.abs(a)}엑스`
  return `${a}엑스`
}

function speakAxB(a, b) {
  const head = coefX(a)
  if (b === 0) return head
  if (b > 0) return `${head} 더하기 ${b}`
  return `${head} 빼기 ${Math.abs(b)}`
}

function showLin(a, b) {
  const head = a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`
  if (b === 0) return head
  if (b > 0) return `${head} + ${b}`
  return `${head} - ${Math.abs(b)}`
}

function showXPlus(n) {
  if (n === 0) return 'x'
  if (n > 0) return `x + ${n}`
  return `x - ${Math.abs(n)}`
}

function showComplex(re, im) {
  if (im === 0) return String(re)
  if (im > 0) return `${re} + ${im}i`
  return `${re} - ${Math.abs(im)}i`
}

function speakComplex(re, im) {
  const imag = im < 0 ? `빼기 ${Math.abs(im)}아이` : `더하기 ${im}아이`
  return `${sayNumber(re)} ${imag}`
}

function lastNum(line) {
  const found = [...String(line).matchAll(/마이너스\s*\d+|\d+/g)]
  return found.length ? found[found.length - 1][0].replace(/\s+/g, '') : ''
}

function hasOperation(line) {
  return /더하|빼|곱하|나누|제곱/.test(line)
}

function separateAnswer(speech) {
  const calc = speech.calc.map(dot)
  let answer = dot(speech.answer)
  const sameEnding = () => lastNum(calc.at(-1)) && lastNum(calc.at(-1)) === lastNum(answer)
  if (sameEnding() && calc.length >= 2) {
    answer = calc.pop()
  } else if (sameEnding() && calc.length === 1 && hasOperation(calc[0]) && !hasOperation(answer)) {
    const line = calc[0]
    const nums = [...line.matchAll(/마이너스\s*\d+|\d+/g)].map((item) => item[0].replace(/\s+/g, ''))
    const closing = lastNum(line)
    const earlier = nums.find((item) => item !== closing)
    const marks = [...new Set((speech.calcMarks || []).map(String))]
    if (earlier) {
      const noted = [...new Set([...marks, earlier])].join('이랑 ')
      calc[0] = dot(`여기에 쓰는 수는 ${noted}이야`)
      if (lastNum(calc[0]) === closing) calc[0] = dot(`${[...new Set(marks)].join('이랑 ')} 앞에 있는 수는 ${earlier}이야`)
      answer = line
    } else {
      calc[0] = dot(`같은 수 ${closing}을 다시 봐`)
      answer = line
    }
  }
  return { ...speech, calc, answer }
}

function squareTerm(a) {
  if (a === 1) return 'x의 제곱'
  if (a === -1) return '-x의 제곱'
  return `${a}x의 제곱`
}

function showQuad(a, b, c) {
  let text = squareTerm(a)
  if (b === 1) text += ' + x'
  else if (b === -1) text += ' - x'
  else if (b > 0) text += ` + ${b}x`
  else if (b < 0) text += ` - ${Math.abs(b)}x`
  if (c > 0) text += ` + ${c}`
  else if (c < 0) text += ` - ${Math.abs(c)}`
  return text
}

function speakRoot(root) {
  if (root > 0) return `엑스 빼기 ${root}`
  if (root < 0) return `엑스 더하기 ${Math.abs(root)}`
  return '엑스'
}

function speakDivisor(root) {
  if (root > 0) return `엑스 빼기 ${euro(root)}`
  if (root < 0) return `엑스 더하기 ${euro(Math.abs(root))}`
  return '엑스로'
}

function speakQuad(a, b, c) {
  const head = a === 1 ? '엑스제곱' : a === -1 ? '마이너스 엑스제곱' : `${coefX(a)}제곱`
  let text = head
  if (b === 1) text += ' 더하기 엑스'
  else if (b === -1) text += ' 빼기 엑스'
  else if (b > 0) text += ` 더하기 ${coefX(b)}`
  else if (b < 0) text += ` 빼기 ${coefX(Math.abs(b))}`
  if (c > 0) text += ` 더하기 ${c}`
  else if (c < 0) text += ` 빼기 ${Math.abs(c)}`
  return text
}

function assertTalk(id, speech) {
  const all = [...speech.setup, ...speech.idea, ...speech.calc, speech.answer, ...(speech.tip ? [speech.tip] : [])]
  for (const line of all) {
    if (/이다\.|한다\./.test(line)) throw new Error(`${id} 문어체 ${line}`)
    if (line.includes('이어서 계산하면')) throw new Error(`${id} 빈 계산 ${line}`)
    if (/-\d/.test(line) || /[A-Za-z()]/.test(line)) throw new Error(`${id} 기호 ${line}`)
  }
  if (speech.calc.some((line) => !/\d/.test(line))) throw new Error(`${id} 계산에 수가 없다`)
  for (let i = 1; i < all.length; i += 1) {
    if (all[i] === all[i - 1]) throw new Error(`${id} 같은 문장`)
  }
}

function pose(ctx, spec) {
  const answer = evalFormula(spec.formula)
  if (!Number.isInteger(answer)) throw new Error(`${spec.typeId} 정수가 아님 ${spec.formula}`)
  const raw = separateAnswer(spec.speak(answer))
  const speech = {
    setup: raw.setup.map(dot),
    idea: raw.idea.map(dot),
    calc: raw.calc.map(dot),
    answer: dot(raw.answer),
    tip: raw.tip ? dot(raw.tip) : undefined,
    calcMarks: raw.calcMarks,
    answerMarks: raw.answerMarks,
  }
  assertTalk(spec.typeId, speech)
  const told = lesson(speech)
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
      explanation: [{ text: spec.explain }],
      ...told,
      hook: told.speech[0],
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
    prompt: `2의 ${a}제곱과 3의 ${b}제곱을 곱한 값은?`,
    explain: `2를 ${a}번 곱하면 ${2 ** a}이고, 여기에 3을 ${b}번 곱한다.`,
    speak(answer) {
      const part = 2 ** a
      return {
        setup: [`2를 ${a}번, 3을 ${b}번 곱한 값을 구하자.`],
        idea: ['같은 소인수를 지수만큼 먼저 곱하면 돼.'],
        calc: [`2를 ${a}번 곱하면 ${ya(part)}.`, `거기에 3을 ${b}번 곱하면 ${ya(answer)}.`],
        answer: `값은 ${ya(answer)}.`,
        tip: '지수는 그 소인수를 곱하는 횟수야.',
        calcMarks: [String(part)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `2의 ${a}제곱 곱하기 3의 ${b}제곱과, 2의 ${c}제곱 곱하기 3의 ${d}제곱의 최대공약수는?`,
    explain: `공통인 2의 지수는 ${e2}, 3의 지수는 ${e3}이다.`,
    speak(answer) {
      const part = 2 ** e2
      return {
        setup: [`2의 ${a}제곱 곱하기 3의 ${b}제곱과, 2의 ${c}제곱 곱하기 3의 ${d}제곱의 최대공약수를 구하자.`],
        idea: ['같은 소인수에서는 더 작은 지수를 고르면 돼.'],
        calc: [`공통인 2의 거듭제곱은 ${ya(part)}.`, `거기에 3의 ${e3}제곱 ${eul(3 ** e3)} 곱하면 ${ya(answer)}.`],
        answer: `최대공약수는 ${ya(answer)}.`,
        tip: '공통으로 들어 있는 소인수만 모아.',
        calcMarks: [String(part)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `2의 ${a}제곱 곱하기 3의 ${b}제곱과, 2의 ${c}제곱 곱하기 3의 ${d}제곱의 최소공배수는?`,
    explain: `더 큰 2의 지수는 ${e2}, 3의 지수는 ${e3}이다.`,
    speak(answer) {
      const part = 2 ** e2
      return {
        setup: [`2의 ${a}제곱 곱하기 3의 ${b}제곱과, 2의 ${c}제곱 곱하기 3의 ${d}제곱의 최소공배수를 구하자.`],
        idea: ['같은 소인수에서는 더 큰 지수를 고르면 돼.'],
        calc: [`2의 더 큰 거듭제곱은 ${ya(part)}.`, `거기에 3의 ${e3}제곱 ${eul(3 ** e3)} 곱하면 ${ya(answer)}.`],
        answer: `최소공배수는 ${ya(answer)}.`,
        tip: '각 소인수의 가장 큰 지수만 남기면 돼.',
        calcMarks: [String(part)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: b < 0 ? `${a} - ${Math.abs(b)}의 값은?` : `${a} + ${b}의 값은?`,
    explain: `${a}에 ${b}를 더하면 ${a + b}이다.`,
    speak(answer) {
      const how = b < 0 ? `${sayNumber(a)}에서 ${eul(Math.abs(b))} 빼면` : `${sayNumber(a)}에 ${eul(b)} 더하면`
      return {
        setup: [b < 0 ? `${sayNumber(a)}에서 ${eul(Math.abs(b))} 빼 보자.` : `${sayNumber(a)}에 ${eul(b)} 더해 보자.`],
        idea: ['부호가 같으면 절댓값을 더하고, 다르면 큰 쪽에서 빼.'],
        calc: [`${how} ${ya(answer)}.`],
        answer: `계산 결과는 ${ya(answer)}.`,
        tip: '빼기는 반대 부호를 더하는 것과 같아.',
        calcMarks: [String(Math.abs(b))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: b < 0 ? `${a} × (${b})의 값은?` : `${a} × ${b}의 값은?`,
    explain: `${a}와 ${b}를 곱하면 ${a * b}이다.`,
    speak(answer) {
      return {
        setup: [`${sayNumber(a)} 곱하기 ${eul(b)} 계산하자.`],
        idea: ['절댓값을 먼저 곱하고, 부호가 다르면 마이너스를 붙여.'],
        calc: answer === a * b
          ? [`${Math.abs(a)} 곱하기 ${Math.abs(b)}는 ${ya(a * b)}.`]
          : [`${Math.abs(a)} 곱하기 ${Math.abs(b)}는 ${ya(Math.abs(a * b))}.`, `부호를 붙이면 ${ya(answer)}.`],
        answer: `곱은 ${ya(answer)}.`,
        tip: '음수가 짝수 개이면 결과는 양수야.',
        calcMarks: [String(Math.abs(a * b))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${a} ÷ ${b}의 값은?`,
    explain: `${b} 곱하기 ${q}는 ${a}이므로 몫은 ${q}이다.`,
    speak(answer) {
      return {
        setup: [`${sayNumber(a)} 나누기 ${eul(b)} 계산하자.`],
        idea: ['나누는 수를 몇 번 곱하면 나누어지는 수가 되는지 보면 돼.'],
        calc: [`${sayNumber(b)} 곱하기 ${sayNumber(q)}는 ${ya(a)}.`, `그래서 몫은 ${ya(answer)}.`],
        answer: `나눈 결과는 ${ya(answer)}.`,
        tip: '몫의 부호도 곱셈이랑 같아.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showLin(a, b)} + ${showLin(c, d)}에서 x의 계수는?`,
    explain: `x의 계수는 ${a}와 ${c}를 더한 ${a + c}이다.`,
    speak(answer) {
      return {
        setup: [`${speakAxB(a, b)}에 ${speakAxB(c, d)}를 더하자.`],
        idea: ['엑스항끼리, 숫자끼리 따로 모으면 돼.'],
        calc: [`엑스 계수 ${sayNumber(a)} 더하기 ${sayNumber(c)}는 ${ya(answer)}.`],
        answer: `엑스의 계수는 ${ya(answer)}.`,
        tip: '숫자만 있는 항은 계수에 넣지 마.',
        calcMarks: [String(Math.abs(a)), String(Math.abs(c))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showLin(a, b)}에 x = ${k}를 대입한 값은?`,
    explain: `${a} 곱하기 ${k}에 ${b}를 더하면 ${a * k + b}이다.`,
    speak(answer) {
      const prod = a * k
      return {
        setup: [`${speakAxB(a, b)}에 엑스 대신 ${eul(k)} 넣자.`],
        idea: ['곱셈을 먼저 하고, 그다음 상수항을 더해.'],
        calc: [`${coefX(a)} 곱하기 ${sayNumber(k)}는 ${ya(prod)}.`, `거기에 ${sayNumber(b)}를 더하면 ${ya(answer)}.`],
        answer: `식의 값은 ${ya(answer)}.`,
        tip: '넣은 뒤에는 문자가 남지 않아.',
        calcMarks: [String(Math.abs(prod))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${k}(${showLin(a, b)})를 전개했을 때 x의 계수는?`,
    explain: `x의 계수는 ${k} 곱하기 ${a}인 ${k * a}이다.`,
    speak(answer) {
      return {
        setup: [`${k} 곱하기 ${speakAxB(a, b)}를 펼치자.`],
        idea: ['괄호 밖 수를 엑스항과 상수항에 각각 곱하면 돼.'],
        calc: [`${k} 곱하기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `엑스 계수는 ${ya(answer)}.`,
        tip: '펼친 뒤 같은 항이 있으면 다시 모아.',
        calcMarks: [String(Math.abs(k))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showLin(a, b)} = ${c}일 때 x의 값은?`,
    explain: `${c}에서 ${b}를 빼고 ${a}로 나누면 ${x}이다.`,
    speak(answer) {
      const moved = c - b
      const move = b < 0 ? `양변에 ${eul(Math.abs(b))} 더하면` : `양변에서 ${eul(b)} 빼면`
      return {
        setup: [`${speakAxB(a, b)}은 ${sayNumber(c)}와 같아.`],
        idea: ['상수항을 한쪽으로 옮긴 뒤, 엑스 계수로 나누자.'],
        calc: [`${move} ${coefX(a)}는 ${ya(moved)}.`, `양변을 ${euro(a)} 나누면 엑스는 ${ya(answer)}.`],
        answer: `엑스 값은 ${ya(answer)}.`,
        tip: '양변에 같은 계산을 해도 식은 같아.',
        calcMarks: [String(Math.abs(moved))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showLin(a, b)} = ${showLin(c, d)}일 때 x의 값은?`,
    explain: `상수항을 모으면 ${d - b}이고, x의 계수 ${a - c}로 나누면 ${x}이다.`,
    speak(answer) {
      const moved = d - b
      const coef = a - c
      return {
        setup: [`${speakAxB(a, b)}은 ${speakAxB(c, d)}와 같아.`],
        idea: ['엑스항은 왼쪽으로, 숫자는 오른쪽으로 모으자.'],
        calc: [
          `오른쪽 숫자에서 왼쪽 숫자를 빼면 ${ya(moved)}.`,
          `엑스 계수는 ${sayNumber(a)} 빼기 ${sayNumber(c)}라서 ${ya(coef)}.`,
          `${sayNumber(moved)} 나누기 ${sayNumber(coef)}는 ${ya(answer)}.`,
        ],
        answer: `엑스 값은 ${ya(answer)}.`,
        tip: '오른쪽으로 넘기면 부호가 바뀌어.',
        calcMarks: [String(Math.abs(moved)), String(Math.abs(coef))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `두 수의 합이 ${sum}이고 한 수가 ${one}일 때 다른 수는?`,
    explain: `${sum}에서 ${one}을 빼면 ${sum - one}이다.`,
    speak(answer) {
      return {
        setup: [`두 수의 합이 ${ya(sum)}, 한 수는 ${ya(one)}.`],
        idea: ['합에서 알고 있는 수를 빼면 나머지가 나와.'],
        calc: [`${sayNumber(sum)} 빼기 ${sayNumber(one)}는 ${ya(answer)}.`],
        answer: `다른 수는 ${ya(answer)}.`,
        tip: '두 수를 다시 더해서 합과 같은지 확인해.',
        calcMarks: [String(sum)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `y = ${a}x일 때 x = ${x}이면 y의 값은?`,
    explain: `${a} 곱하기 ${x}는 ${a * x}이다.`,
    speak(answer) {
      return {
        setup: [`와이는 ${coefX(a)} 곱하기 엑스이고, 엑스는 ${ya(x)}.`],
        idea: ['정비례에서는 비례상수를 엑스에 곱하면 와이가 나와.'],
        calc: [`${sayNumber(a)} 곱하기 ${sayNumber(x)}는 ${ya(answer)}.`],
        answer: `와이는 ${ya(answer)}.`,
        tip: '정비례 그래프는 원점을 지나는 직선이야.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `xy = ${k}이고 x = ${d}일 때 y의 값은?`,
    explain: `${k} 나누기 ${d}는 ${k / d}이다.`,
    speak(answer) {
      return {
        setup: [`엑스 곱하기 와이는 ${ya(k)}, 엑스는 ${ya(d)}.`],
        idea: ['곱이 정해져 있으면 한 수로 나누면 다른 수가 나와.'],
        calc: [`${sayNumber(k)} 나누기 ${sayNumber(d)}는 ${ya(answer)}.`],
        answer: `와이는 ${ya(answer)}.`,
        tip: '한 수가 커지면 다른 수는 작아져.',
        calcMarks: [String(Math.abs(k))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `정비례 y = ax의 그래프가 점 (${x}, ${y})를 지날 때 a의 값은?`,
    explain: `${y} 나누기 ${x}는 ${y / x}이다.`,
    speak(answer) {
      return {
        setup: [`정비례 그래프가 엑스 ${sayNumber(x)}, 와이 ${sayNumber(y)}를 지나.`],
        idea: ['비례상수는 와이좌표를 엑스좌표로 나눈 값이야.'],
        calc: [`${sayNumber(y)} 나누기 ${sayNumber(x)}는 ${ya(answer)}.`],
        answer: `비례상수는 ${ya(answer)}.`,
        tip: '원점이 아닌 점 하나면 비례상수가 정해져.',
        calcMarks: [String(Math.abs(y))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function angleComp(rng, level, ctx) {
  const a = span(rng, level, [15, 60], [10, 80], [5, 85])
  return pose(ctx, {
    typeId: 'm1-angle-comp',
    typeName: '여각',
    formula: `(90)-(${a})`,
    params: { a },
    prompt: `한 각이 ${a}도일 때 그 여각은 몇 도인가?`,
    explain: `90에서 ${a}를 빼면 ${90 - a}이다.`,
    speak(answer) {
      return {
        setup: [`한 각이 ${ya(a)}, 그 여각을 구하자.`],
        idea: ['여각은 90도에서 그 각을 뺀 각이야.'],
        calc: [`90 빼기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `여각은 ${ya(answer)}.`,
        tip: '두 여각을 더하면 90도가 돼.',
        calcMarks: ['90'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function angleSupp(rng, level, ctx) {
  const a = span(rng, level, [20, 140], [10, 160], [5, 175])
  return pose(ctx, {
    typeId: 'm1-angle-supp',
    typeName: '보각',
    formula: `(180)-(${a})`,
    params: { a },
    prompt: `한 각이 ${a}도일 때 그 보각은 몇 도인가?`,
    explain: `180에서 ${a}를 빼면 ${180 - a}이다.`,
    speak(answer) {
      return {
        setup: [`한 각이 ${ya(a)}, 그 보각을 구하자.`],
        idea: ['보각은 180도에서 그 각을 뺀 각이야.'],
        calc: [`180 빼기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `보각은 ${ya(answer)}.`,
        tip: '두 보각을 더하면 180도가 돼.',
        calcMarks: ['180'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function angleParallel(rng, level, ctx) {
  const a = span(rng, level, [30, 120], [20, 150], [15, 165])
  return pose(ctx, {
    typeId: 'm1-angle-parallel',
    typeName: '평행선의 동측내각',
    formula: `(180)-(${a})`,
    params: { a },
    prompt: `두 평행선을 한 직선이 자를 때 한 동측내각이 ${a}도이면 다른 동측내각은 몇 도인가?`,
    explain: `180에서 ${a}를 빼면 ${180 - a}이다.`,
    speak(answer) {
      return {
        setup: [`평행선에서 같은 쪽 안쪽 각이 ${ya(a)}.`],
        idea: ['동측내각의 합은 180도야.'],
        calc: [`180 빼기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `다른 동측내각은 ${ya(answer)}.`,
        tip: '엇각이랑 동위각은 크기가 같아.',
        calcMarks: ['180'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `합동인 삼각형의 세 변이 ${a}, ${b}, ${c}일 때 둘레는?`,
    explain: `${a}, ${b}, ${c}를 더하면 ${a + b + c}이다.`,
    speak(answer) {
      const pair = a + b
      return {
        setup: [`합동인 삼각형의 세 변이 ${a}, ${b}, ${c}야.`],
        idea: ['둘레는 세 변을 모두 더한 값이야.'],
        calc: [`${sayNumber(a)} 더하기 ${sayNumber(b)}는 ${ya(pair)}.`, `거기에 ${eul(c)} 더하면 ${ya(answer)}.`],
        answer: `둘레는 ${ya(answer)}.`,
        tip: '합동이면 대응변 길이는 다시 재지 않아도 돼.',
        calcMarks: [String(pair)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `삼각형의 두 각이 ${a}도, ${b}도일 때 나머지 한 각은 몇 도인가?`,
    explain: `180에서 ${a}와 ${b}를 빼면 ${180 - a - b}이다.`,
    speak(answer) {
      const left = 180 - a
      return {
        setup: [`삼각형의 두 각이 ${a}도와 ${b}도야.`],
        idea: ['세 각의 합은 180도니까, 아는 두 각을 빼면 돼.'],
        calc: [`180 빼기 ${sayNumber(a)}는 ${ya(left)}.`, `거기서 ${eul(b)} 빼면 ${ya(answer)}.`],
        answer: `나머지 각은 ${ya(answer)}.`,
        tip: '합동인 삼각형은 대응각도 같아.',
        calcMarks: [String(left)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `합동인 두 삼각형에서 대응하는 두 변이 ${a}, ${b}일 때 그 합은?`,
    explain: `${a}와 ${b}를 더하면 ${a + b}이다.`,
    speak(answer) {
      return {
        setup: [`대응변 두 개가 ${a}와 ${b}야.`],
        idea: ['대응변은 길이가 같으니 두 수를 더하면 돼.'],
        calc: [`${sayNumber(a)} 더하기 ${sayNumber(b)}는 ${ya(answer)}.`],
        answer: `두 변의 합은 ${ya(answer)}.`,
        tip: '대응 꼭짓점 순서를 맞추면 어느 변인지 보여.',
        calcMarks: [String(a)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function polySum(rng, level, ctx) {
  const n = span(rng, level, [3, 6], [4, 10], [5, 12])
  return pose(ctx, {
    typeId: 'm1-poly-sum',
    typeName: '내각의 합',
    formula: `((${n})-2)*180`,
    params: { n },
    prompt: `${n}각형의 내각의 합은 몇 도인가?`,
    explain: `${n - 2}개에 180을 곱하면 ${(n - 2) * 180}이다.`,
    speak(answer) {
      const count = n - 2
      return {
        setup: [`${n}각형의 내각의 합을 구하자.`],
        idea: ['한 꼭짓점에서 대각선을 그으면 삼각형으로 나뉘어.'],
        calc: [`삼각형은 ${ya(count)}.`, `${sayNumber(count)} 곱하기 180은 ${ya(answer)}.`],
        answer: `내각의 합은 ${ya(answer)}.`,
        tip: '삼각형 하나의 내각 합은 180도야.',
        calcMarks: [String(count)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function polyDiag(rng, level, ctx) {
  const n = span(rng, level, [4, 8], [5, 12], [6, 16])
  return pose(ctx, {
    typeId: 'm1-poly-diag',
    typeName: '대각선의 개수',
    formula: `((${n})*((${n})-3))/2`,
    params: { n },
    prompt: `${n}각형의 대각선은 모두 몇 개인가?`,
    explain: `${n} 곱하기 ${n - 3}을 2로 나누면 ${(n * (n - 3)) / 2}이다.`,
    speak(answer) {
      const raw = n * (n - 3)
      return {
        setup: [`${n}각형의 대각선 개수를 세자.`],
        idea: ['한 꼭짓점에서 이웃을 뺀 만큼 나가고, 양 끝에서 두 번 세니까 2로 나눠.'],
        calc: [`${sayNumber(n)} 곱하기 ${sayNumber(n - 3)}는 ${ya(raw)}.`, `${sayNumber(raw)} 나누기 2는 ${ya(answer)}.`],
        answer: `대각선은 ${ya(answer)}.`,
        tip: '대각선은 이웃하지 않은 꼭짓점을 이어.',
        calcMarks: [String(raw)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `정${n}각형의 한 외각은 몇 도인가?`,
    explain: `360 나누기 ${n}은 ${360 / n}이다.`,
    speak(answer) {
      return {
        setup: [`정${n}각형의 외각 하나를 구하자.`],
        idea: ['외각의 합은 360도이고, 정다각형은 외각이 모두 같아.'],
        calc: [`360 나누기 ${sayNumber(n)}는 ${ya(answer)}.`],
        answer: `한 외각은 ${ya(answer)}.`,
        tip: '변이 많아질수록 외각 하나는 작아져.',
        calcMarks: ['360'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `가로 ${a}, 세로 ${b}, 높이 ${c}인 직육면체의 부피는?`,
    explain: `${a} 곱하기 ${b} 곱하기 ${c}는 ${a * b * c}이다.`,
    speak(answer) {
      const base = a * b
      return {
        setup: [`가로 ${a}, 세로 ${b}, 높이 ${c}인 직육면체야.`],
        idea: ['부피는 가로, 세로, 높이를 차례로 곱하면 돼.'],
        calc: [`밑넓이는 ${sayNumber(a)} 곱하기 ${sayNumber(b)}라서 ${ya(base)}.`, `높이를 곱하면 ${ya(answer)}.`],
        answer: `부피는 ${ya(answer)}.`,
        tip: '세 모서리를 곱하면 부피가 나와.',
        calcMarks: [String(base)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `가로 ${a}, 세로 ${b}, 높이 ${c}인 직육면체의 겉넓이는?`,
    explain: `세 면 ${a * b}, ${b * c}, ${c * a}를 더해 2배 하면 ${2 * (a * b + b * c + c * a)}이다.`,
    speak(answer) {
      const faces = a * b + b * c + c * a
      return {
        setup: [`가로 ${a}, 세로 ${b}, 높이 ${c}인 직육면체의 겉넓이를 구하자.`],
        idea: ['서로 다른 세 면을 구한 뒤, 마주 보는 면이 두 장씩이니까 2를 곱해.'],
        calc: [
          `세 면은 ${a * b}, ${b * c}, ${c * a}이고 합은 ${ya(faces)}.`,
          `2를 곱하면 ${ya(answer)}.`,
        ],
        answer: `겉넓이는 ${ya(answer)}.`,
        tip: '정육면체이면 한 면의 6배야.',
        calcMarks: [String(faces)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function cubeVol(rng, level, ctx) {
  const a = span(rng, level, [2, 6], [3, 9], [5, 12])
  return pose(ctx, {
    typeId: 'm1-cube-vol',
    typeName: '정육면체의 부피',
    formula: `(${a})*(${a})*(${a})`,
    params: { a },
    prompt: `한 모서리가 ${a}인 정육면체의 부피는?`,
    explain: `${a}를 세 번 곱하면 ${a * a * a}이다.`,
    speak(answer) {
      const face = a * a
      return {
        setup: [`한 모서리가 ${sayNumber(a)}인 정육면체야.`],
        idea: ['세 모서리가 같으니 같은 수를 세 번 곱하면 돼.'],
        calc: [`한 면의 넓이는 ${sayNumber(a)} 곱하기 ${sayNumber(a)}라서 ${ya(face)}.`, `한 번 더 곱하면 ${ya(answer)}.`],
        answer: `부피는 ${ya(answer)}.`,
        tip: '겉넓이는 그 한 면에 6을 곱하면 돼.',
        calcMarks: [String(face)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `자료 ${a}, ${b}, ${c}, ${d}의 평균은?`,
    explain: `네 수의 합 ${a + b + c + d}를 4로 나누면 ${m}이다.`,
    speak(answer) {
      const total = a + b + c + d
      const half = a + b
      return {
        setup: [`자료 ${sayNumber(a)}, ${sayNumber(b)}, ${sayNumber(c)}, ${sayNumber(d)}의 평균을 구하자.`],
        idea: ['모두 더한 뒤 개수 4로 나누면 돼.'],
        calc: [`${sayNumber(a)} 더하기 ${sayNumber(b)}는 ${ya(half)}.`, `네 수의 합 ${sayNumber(total)} 나누기 4는 ${ya(answer)}.`],
        answer: `평균은 ${ya(answer)}.`,
        tip: '평균은 자료를 고르게 나눈 값이야.',
        calcMarks: [String(Math.abs(half))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `자료 ${values.join(', ')}의 중앙값은?`,
    explain: `작은 순서로 놓으면 세 번째가 ${mid}이다.`,
    speak(answer) {
      const sorted = [...values].sort((left, right) => left - right)
      return {
        setup: [`다섯 수 ${values.map((value) => sayNumber(value)).join(', ')}의 중앙값을 찾자.`],
        idea: ['작은 순서로 늘어놓고 한가운데를 읽으면 돼.'],
        calc: [`작은 순서는 ${sorted.map((value) => sayNumber(value)).join(', ')}야.`],
        answer: `한가운데인 세 번째는 ${ya(answer)}.`,
        tip: '중앙값은 평균이랑 다를 수 있어.',
        calcMarks: [String(Math.abs(answer))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `자료 ${lo}, ${extra}, ${hi}의 범위는?`,
    explain: `${hi}에서 ${lo}를 빼면 ${hi - lo}이다.`,
    speak(answer) {
      return {
        setup: [`자료 ${sayNumber(lo)}, ${sayNumber(extra)}, ${sayNumber(hi)}에서 범위를 구하자.`],
        idea: ['최댓값에서 최솟값을 빼면 돼.'],
        calc: [`최댓값은 ${ya(hi)}, 최솟값은 ${ya(lo)}.`, `${sayNumber(hi)} 빼기 ${sayNumber(lo)}는 ${ya(answer)}.`],
        answer: `범위는 ${ya(answer)}.`,
        tip: '범위가 크면 자료가 더 넓게 퍼져 있어.',
        calcMarks: [String(Math.abs(hi))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${radicand}의 양의 제곱근은?`,
    explain: `${n}의 제곱은 ${radicand}이다.`,
    speak(answer) {
      return {
        setup: [`루트${radicand}의 양의 값을 구하자.`],
        idea: ['같은 수를 두 번 곱해 이 값이 되는 양수를 찾으면 돼.'],
        calc: [`${sayNumber(n)}의제곱은 ${ya(radicand)}.`, `그래서 양의 제곱근은 ${ya(answer)}.`],
        answer: `양의 제곱근은 ${ya(answer)}.`,
        tip: '음수 제곱근은 부호만 반대야.',
        calcMarks: [String(radicand)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function sqrtSquare(rng, level, ctx) {
  const n = span(rng, level, [2, 10], [5, 18], [8, 30])
  return pose(ctx, {
    typeId: 'm3-sqrt-square',
    typeName: '제곱',
    formula: `(${n})*(${n})`,
    params: { n },
    prompt: `${n}의 제곱은?`,
    explain: `${n} 곱하기 ${n}은 ${n * n}이다.`,
    speak(answer) {
      return {
        setup: [`${sayNumber(n)}의제곱을 구하자.`],
        idea: ['제곱은 그 수를 한 번 더 곱한 값이야.'],
        calc: [`${sayNumber(n)} 곱하기 ${sayNumber(n)}는 ${ya(answer)}.`],
        answer: `제곱은 ${ya(answer)}.`,
        tip: '제곱근을 다시 제곱하면 원래 수가 돌아와.',
        calcMarks: [String(Math.abs(n))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function sqrtBetween(rng, level, ctx) {
  const n = span(rng, level, [2, 8], [3, 14], [6, 20])
  return pose(ctx, {
    typeId: 'm3-sqrt-int',
    typeName: '제곱하여 만들기',
    formula: `(${n})+0`,
    params: { n, radicand: n * n },
    prompt: `어떤 양의 정수를 제곱하면 ${n * n}이다. 그 정수는?`,
    explain: `${n}의 제곱이 ${n * n}이므로 그 정수는 ${n}이다.`,
    speak(answer) {
      return {
        setup: [`제곱이 ${sayNumber(n * n)}인 양의 정수를 찾자.`],
        idea: ['일의 자리부터 어떤 수의 제곱인지 보면 돼.'],
        calc: [`${sayNumber(n)}의제곱은 ${ya(n * n)}.`],
        answer: `그 정수는 ${ya(answer)}.`,
        tip: '완전제곱수는 제곱근이 정수인 수야.',
        calcMarks: [String(n * n)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `√${p * p} × √${q * q}의 값은?`,
    explain: `${p} 곱하기 ${q}는 ${p * q}이다.`,
    speak(answer) {
      return {
        setup: [`루트${p * p} 곱하기 루트${q * q}를 계산하자.`],
        idea: ['각각의 제곱근을 먼저 구한 뒤 곱하면 돼.'],
        calc: [`루트${p * p}는 ${ya(p)}.`, `${sayNumber(p)} 곱하기 ${sayNumber(q)}는 ${ya(answer)}.`],
        answer: `곱은 ${ya(answer)}.`,
        tip: '근호 안을 먼저 곱한 뒤 제곱근을 구해도 같아.',
        calcMarks: [String(p)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${c1}√3 + ${c2}√3에서 √3의 계수는?`,
    explain: `${c1}과 ${c2}를 더하면 ${c1 + c2}이다.`,
    speak(answer) {
      return {
        setup: [`${c1} 루트3 더하기 ${c2} 루트3의 계수를 구하자.`],
        idea: ['루트3이 같으니 앞의 수만 더하면 돼.'],
        calc: [`${sayNumber(c1)} 더하기 ${sayNumber(c2)}는 ${ya(answer)}.`],
        answer: `루트3의 계수는 ${ya(answer)}.`,
        tip: '근호 안이 다르면 그냥 더하지 마.',
        calcMarks: [String(c1)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${inside}을 ${b}로 나눈 수의 양의 제곱근은?`,
    explain: `${inside} 나누기 ${b}는 ${k * k}이고, 제곱근은 ${k}이다.`,
    speak(answer) {
      const insideSq = k * k
      return {
        setup: [`루트 안에 ${inside} 나누기 ${b}가 있어.`],
        idea: ['근호 안을 먼저 나눈 뒤 제곱근을 구하면 돼.'],
        calc: [`${sayNumber(inside)} 나누기 ${sayNumber(b)}는 ${ya(insideSq)}.`, `루트${insideSq}는 ${ya(answer)}.`],
        answer: `값은 ${ya(answer)}.`,
        tip: '나눈 결과가 완전제곱수이면 루트가 사라져.',
        calcMarks: [String(insideSq)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(a)})(${showXPlus(b)})를 전개했을 때 x의 계수는?`,
    explain: `x의 계수는 ${a}와 ${b}의 합 ${a + b}이다.`,
    speak(answer) {
      return {
        setup: [`엑스 ${a < 0 ? '빼기' : '더하기'} ${Math.abs(a)}, 엑스 ${b < 0 ? '빼기' : '더하기'} ${Math.abs(b)}를 곱하자.`],
        idea: ['엑스 계수는 두 상수항을 더한 값이야.'],
        calc: [`${sayNumber(a)} 더하기 ${sayNumber(b)}는 ${ya(answer)}.`],
        answer: `엑스 계수는 ${ya(answer)}.`,
        tip: '상수항은 두 수를 곱한 값이야.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(a)})(${showXPlus(b)})의 상수항은?`,
    explain: `상수항은 ${a} 곱하기 ${b}인 ${a * b}이다.`,
    speak(answer) {
      return {
        setup: [`엑스 ${a < 0 ? '빼기' : '더하기'} ${Math.abs(a)}와 엑스 ${b < 0 ? '빼기' : '더하기'} ${Math.abs(b)}의 상수항을 구하자.`],
        idea: ['상수항은 두 상수끼리 곱한 값이야.'],
        calc: [`${sayNumber(a)} 곱하기 ${sayNumber(b)}는 ${ya(answer)}.`],
        answer: `상수항은 ${ya(answer)}.`,
        tip: '인수분해할 때는 합이랑 곱을 같이 봐.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${a}의 제곱에서 ${b}의 제곱을 뺀 값은?`,
    explain: `${a * a}에서 ${b * b}를 빼면 ${a * a - b * b}이다.`,
    speak(answer) {
      const first = a * a
      const second = b * b
      return {
        setup: [`${sayNumber(a)}의제곱에서 ${sayNumber(b)}의제곱을 빼자.`],
        idea: ['각 제곱을 구한 뒤 빼면 돼. 합과 차의 곱으로도 같아.'],
        calc: [`${sayNumber(a)}의제곱은 ${ya(first)}.`, `${sayNumber(first)} 빼기 ${sayNumber(second)}는 ${ya(answer)}.`],
        answer: `차는 ${ya(answer)}.`,
        tip: '제곱의 차는 합과 차의 곱이야.',
        calcMarks: [String(first)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(-p)})(${showXPlus(-q)}) = 0의 두 근의 합은?`,
    explain: `두 근 ${p}와 ${q}의 합은 ${p + q}이다.`,
    speak(answer) {
      return {
        setup: [`${speakRoot(p)}와 ${speakRoot(q)}의 곱이 0이야.`],
        idea: ['곱이 0이면 각 인수가 0이 되는 값이 근이야.'],
        calc: [`한 근은 ${ya(p)}.`, `${sayNumber(p)} 더하기 ${sayNumber(q)}는 ${ya(answer)}.`],
        answer: `두 근의 합은 ${ya(answer)}.`,
        tip: '엑스제곱의 계수가 1이면 합은 엑스 계수에 마이너스를 붙인 값이야.',
        calcMarks: [String(Math.abs(p))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(-p)})(${showXPlus(-q)}) = 0의 두 근의 곱은?`,
    explain: `${p} 곱하기 ${q}는 ${p * q}이다.`,
    speak(answer) {
      return {
        setup: [`두 근은 ${sayNumber(p)}이랑 ${sayNumber(q)}야.`],
        idea: ['각 인수를 0으로 만드는 수가 근이야.'],
        calc: [`${sayNumber(p)} 곱하기 ${sayNumber(q)}는 ${ya(answer)}.`],
        answer: `두 근의 곱은 ${ya(answer)}.`,
        tip: '엑스제곱의 계수가 1이면 곱은 상수항이야.',
        calcMarks: [String(Math.abs(p))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function quadRoot(rng, level, ctx) {
  const n = span(rng, level, [2, 8], [3, 14], [6, 20])
  return pose(ctx, {
    typeId: 'm3-quad-root',
    typeName: '제곱이 같은 방정식',
    formula: `(${n})+0`,
    params: { n, radicand: n * n },
    prompt: `x의 제곱 = ${n * n}일 때 양의 근은?`,
    explain: `${n}의 제곱이 ${n * n}이므로 양의 근은 ${n}이다.`,
    speak(answer) {
      return {
        setup: [`엑스제곱은 ${ya(n * n)}.`],
        idea: ['양변의 양의 제곱근을 구하면 돼.'],
        calc: [`${sayNumber(n)}의제곱은 ${ya(n * n)}.`],
        answer: `양의 근은 ${ya(answer)}.`,
        tip: '음수 근은 부호만 반대야.',
        calcMarks: [String(n * n)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `y = ${showQuad(a, b, c)}에서 x = ${t}일 때 y의 값은?`,
    explain: `${a} 곱하기 ${t}의 제곱에 ${b} 곱하기 ${t}와 ${c}를 더하면 ${a * t * t + b * t + c}이다.`,
    speak(answer) {
      const square = t * t
      const first = a * square
      const second = b * t
      return {
        setup: [`이차함수에 엑스 ${eul(t)} 넣자.`],
        idea: ['제곱을 먼저 구하고, 일차항이랑 상수항을 더하면 돼.'],
        calc: [
          `${sayNumber(t)}의제곱은 ${ya(square)}.`,
          ...(Math.abs(a) === 1 ? [] : [`${coefX(a)} 곱하기 그 제곱은 ${ya(first)}.`]),
          `${sayNumber(second)} 더하기 ${sayNumber(c)}는 ${ya(second + c)}.`,
        ],
        answer: `${sayNumber(first)} 더하기 ${sayNumber(second + c)}는 ${ya(answer)}.`,
        tip: '엑스가 0이면 와이는 상수항만 남아.',
        calcMarks: [String(Math.abs(square)), String(Math.abs(first))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `y = ${showQuad(coef, b, 0)}의 축은 x = □이다. □에 들어갈 수는?`,
    explain: `x 계수 ${b}를 ${2 * coef}로 나눈 뒤 부호를 바꾸면 ${h}이다.`,
    speak(answer) {
      const denom = 2 * coef
      const divided = b / denom
      const calc = [`2 곱하기 ${sayNumber(coef)}는 ${ya(denom)}.`]
      if (b !== 0) calc.push(`${sayNumber(b)} 나누기 ${sayNumber(denom)}는 ${ya(divided)}.`)
      return {
        setup: [
          b === 0
            ? `${coefX(coef)}의 제곱만 있는 이차함수야.`
            : `${coefX(coef)}의 제곱에 ${coefX(b)}가 더해진 이차함수야.`,
        ],
        idea: ['축은 엑스 계수를 엑스제곱 계수의 2배로 나눈 뒤, 그 부호를 바꾼 곳이야.'],
        calc,
        answer: b === 0 ? `엑스 계수가 0이라서 축의 엑스는 ${ya(answer)}.` : `부호를 바꾸면 축의 엑스는 ${ya(answer)}.`,
        tip: '괄호 제곱으로 고치면 축이 괄호 안에 보여.',
        calcMarks: [String(Math.abs(denom))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showQuad(a, b, c)} = 0의 판별식 값은?`,
    explain: `${b}의 제곱 ${b * b}에서 4 곱하기 ${a} 곱하기 ${c}를 빼면 ${b * b - 4 * a * c}이다.`,
    speak(answer) {
      const square = b * b
      const product = 4 * a * c
      return {
        setup: [`${coefX(a)}제곱, 엑스 계수 ${sayNumber(b)}, 상수 ${sayNumber(c)}인 이차방정식이야.`],
        idea: ['판별식은 엑스 계수의 제곱에서 4에이씨를 뺀 값이야.'],
        calc: [`${sayNumber(b)}의제곱은 ${ya(square)}.`, `4 곱하기 ${sayNumber(a)} 곱하기 ${sayNumber(c)}는 ${ya(product)}.`, `${sayNumber(square)} 빼기 ${sayNumber(product)}는 ${ya(answer)}.`],
        answer: `판별식은 ${ya(answer)}.`,
        tip: '판별식이 양수이면 서로 다른 두 실근이야.',
        calcMarks: [String(Math.abs(square)), String(Math.abs(product))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `빗변이 ${hyp}이고 한 예각이 30도인 직각삼각형에서 30도 맞은편 변의 길이는?`,
    explain: `${hyp}의 절반은 ${hyp / 2}이다.`,
    speak(answer) {
      return {
        setup: ['한 예각이 30도인 직각삼각형이야.'],
        idea: ['사인 30도는 2분의 1이라서, 맞은편 변은 빗변의 절반이야.'],
        calc: [`빗변은 ${ya(hyp)}.`],
        answer: `${sayNumber(hyp)} 나누기 2는 ${ya(answer)}.`,
        tip: '30도, 60도, 90도 삼각형의 변의 비는 1대 루트3대 2야.',
        calcMarks: [String(hyp)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function trigTan(rng, level, ctx) {
  const adj = span(rng, level, [3, 12], [4, 20], [6, 30])
  return pose(ctx, {
    typeId: 'm3-trig-tan',
    typeName: '탄젠트 45도',
    formula: `(${adj})+0`,
    params: { adj },
    prompt: `한 예각이 45도인 직각삼각형에서 그 각의 이웃변이 ${adj}일 때 맞은편 변의 길이는?`,
    explain: `탄젠트 45도는 1이므로 맞은편 변도 ${adj}이다.`,
    speak(answer) {
      return {
        setup: [`45도의 이웃변은 ${ya(adj)}.`],
        idea: ['탄젠트 45도는 1이라서 맞은편 변이랑 이웃변이 같아.'],
        calc: ['탄젠트 45도는 1이야.'],
        answer: `그래서 맞은편 변도 ${ya(answer)}.`,
        tip: '45도면 직각이등변삼각형이야.',
        calcMarks: ['1'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `직각을 낀 두 변이 ${legA}, ${legB}일 때 빗변의 제곱은?`,
    explain: `${legA * legA}과 ${legB * legB}를 더하면 ${legA * legA + legB * legB}이다.`,
    speak(answer) {
      const first = legA * legA
      const second = legB * legB
      return {
        setup: [`직각을 낀 두 변은 ${sayNumber(legA)}이랑 ${sayNumber(legB)}야.`],
        idea: ['직각삼각형에서는 두 변의 제곱을 더하면 빗변의 제곱이야.'],
        calc: [`${sayNumber(legA)}의제곱은 ${ya(first)}.`, `${sayNumber(legB)}의제곱은 ${ya(second)}.`],
        answer: `${sayNumber(first)} 더하기 ${sayNumber(second)}는 ${ya(answer)}.`,
        tip: '3, 4, 5에 같은 수를 곱해도 직각삼각형이야.',
        calcMarks: [String(first)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `같은 호에 대한 중심각이 ${central}도일 때 원주각은 몇 도인가?`,
    explain: `${central}의 절반은 ${central / 2}이다.`,
    speak(answer) {
      return {
        setup: [`같은 호를 보는 중심각이 ${ya(central)}.`],
        idea: ['원주각은 중심각의 절반이야.'],
        calc: [`${sayNumber(central)} 나누기 2는 ${ya(answer)}.`],
        answer: `원주각은 ${ya(answer)}.`,
        tip: '같은 호의 원주각끼리는 크기가 같아.',
        calcMarks: [String(central)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function circleSemi(rng, level, ctx) {
  const a = span(rng, level, [20, 60], [15, 70], [10, 80])
  return pose(ctx, {
    typeId: 'm3-circle-semi',
    typeName: '반원의 각',
    formula: `(90)-(${a})`,
    params: { a },
    prompt: `반원 위의 각이 90도인 삼각형에서 한 예각이 ${a}도일 때 다른 예각은 몇 도인가?`,
    explain: `90에서 ${a}를 빼면 ${90 - a}이다.`,
    speak(answer) {
      return {
        setup: [`지름을 한 변으로 해서 원주각이 90도이고, 한 예각이 ${ya(a)}.`],
        idea: ['직각삼각형의 두 예각을 더하면 90도야.'],
        calc: [`90 빼기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `다른 예각은 ${ya(answer)}.`,
        tip: '원주각이 직각이면 그 호는 반원이야.',
        calcMarks: ['90'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function circleTangent(rng, level, ctx) {
  const a = span(rng, level, [20, 60], [15, 70], [10, 75])
  return pose(ctx, {
    typeId: 'm3-circle-tan',
    typeName: '접선과 반지름',
    formula: `(90)-(${a})`,
    params: { a },
    prompt: `접선과 반지름이 수직이고, 그 삼각형의 한 각이 ${a}도일 때 나머지 예각은 몇 도인가?`,
    explain: `90에서 ${a}를 빼면 ${90 - a}이다.`,
    speak(answer) {
      return {
        setup: [`접선과 반지름이 90도를 이루고, 다른 한 각이 ${ya(a)}.`],
        idea: ['직각을 빼면 남은 두 예각의 합이 90도야.'],
        calc: [`90 빼기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `나머지 예각은 ${ya(answer)}.`,
        tip: '한 점에서 그은 두 접선의 길이는 서로 같아.',
        calcMarks: ['90'],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `자료 ${a}, ${b}, ${c}의 평균은?`,
    explain: `합 ${a + b + c}를 3으로 나누면 ${m}이다.`,
    speak(answer) {
      const total = a + b + c
      return {
        setup: [`자료 ${sayNumber(a)}, ${sayNumber(b)}, ${sayNumber(c)}의 평균을 구하자.`],
        idea: ['세 수를 더한 뒤 3으로 나누면 돼.'],
        calc: [`${sayNumber(a)} 더하기 ${sayNumber(b)} 더하기 ${sayNumber(c)}는 ${ya(total)}.`, `${sayNumber(total)} 나누기 3은 ${ya(answer)}.`],
        answer: `평균은 ${ya(answer)}.`,
        tip: '아주 크거나 작은 값 하나가 평균을 끌어당겨.',
        calcMarks: [String(Math.abs(total))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `자료의 최댓값이 ${hi}이고 최솟값이 ${lo}일 때 범위는?`,
    explain: `${hi}에서 ${lo}를 빼면 ${hi - lo}이다.`,
    speak(answer) {
      return {
        setup: [`최댓값이 ${ya(hi)}, 최솟값이 ${ya(lo)}.`],
        idea: ['범위는 최댓값에서 최솟값을 뺀 값이야.'],
        calc: [`${sayNumber(hi)} 빼기 ${sayNumber(lo)}는 ${ya(answer)}.`],
        answer: `범위는 ${ya(answer)}.`,
        tip: '범위만 보면 가운데가 어떻게 모였는지는 몰라.',
        calcMarks: [String(Math.abs(hi))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `평균이 ${m}인 자료에서 한 값이 ${m + d}일 때, 그 편차의 제곱은?`,
    explain: `편차 ${d}의 제곱은 ${d * d}이다.`,
    speak(answer) {
      return {
        setup: [`평균이 ${sayNumber(m)}이고, 한 값이 ${sayNumber(m + d)}야.`],
        idea: ['편차는 자료 값에서 평균을 뺀 수야. 그 제곱을 구하자.'],
        calc: [`${sayNumber(m + d)} 빼기 ${sayNumber(m)}는 ${ya(d)}.`, `${sayNumber(d)}의제곱은 ${ya(answer)}.`],
        answer: `편차의 제곱은 ${ya(answer)}.`,
        tip: '편차를 그냥 더하면 0이 되니까 제곱해서 봐.',
        calcMarks: [String(d)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showLin(a, b)}) + (${showLin(c, d)})에서 x의 계수는?`,
    explain: `x의 계수는 ${a} 더하기 ${c}인 ${a + c}이다.`,
    speak(answer) {
      return {
        setup: [`${speakAxB(a, b)}에 ${speakAxB(c, d)}를 더하자.`],
        idea: ['차수가 같은 항의 계수만 더하면 돼.'],
        calc: [`엑스 계수 ${sayNumber(a)} 더하기 ${sayNumber(c)}는 ${ya(answer)}.`],
        answer: `엑스 계수는 ${ya(answer)}.`,
        tip: '상수항도 따로 더해.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(a)})(${showXPlus(b)})의 상수항은?`,
    explain: `${a} 곱하기 ${b}는 ${a * b}이다.`,
    speak(answer) {
      return {
        setup: [`엑스 ${a < 0 ? '빼기' : '더하기'} ${Math.abs(a)}와 엑스 ${b < 0 ? '빼기' : '더하기'} ${Math.abs(b)}를 곱하자.`],
        idea: ['상수항은 두 상수끼리 곱한 값이야.'],
        calc: [`${sayNumber(a)} 곱하기 ${sayNumber(b)}는 ${ya(answer)}.`],
        answer: `상수항은 ${ya(answer)}.`,
        tip: '엑스 계수는 두 상수를 더한 값이야.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${d1}차식과 ${d2}차식을 곱하면 차수는?`,
    explain: `${d1}과 ${d2}를 더하면 ${d1 + d2}이다.`,
    speak(answer) {
      return {
        setup: [`${d1}차식이랑 ${d2}차식을 곱하자.`],
        idea: ['최고차항끼리 곱하면 차수는 더한 값이 돼.'],
        calc: [`${sayNumber(d1)} 더하기 ${sayNumber(d2)}는 ${ya(answer)}.`],
        answer: `곱의 차수는 ${ya(answer)}.`,
        tip: '영다항식은 차수를 정하지 않아.',
        calcMarks: [String(d1)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `f(x) = ${showLin(a, b)}를 ${showXPlus(-c)}로 나눈 나머지는?`,
    explain: `${a} 곱하기 ${c}에 ${b}를 더하면 ${a * c + b}이다.`,
    speak(answer) {
      const prod = a * c
      return {
        setup: [`${speakAxB(a, b)}를 ${speakDivisor(c)} 나눈 나머지를 구하자.`],
        idea: ['나눈 식의 근을 넣으면 그 함숫값이 나머지가 돼.'],
        calc: [`${coefX(a)} 곱하기 ${sayNumber(c)}는 ${ya(prod)}.`, `거기에 ${sayNumber(b)}를 더하면 ${ya(answer)}.`],
        answer: `나머지는 ${ya(answer)}.`,
        tip: '조립제법은 왼쪽에서 오른쪽으로 내려 써.',
        calcMarks: [String(Math.abs(prod))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `f(x) = ${showQuad(1, b, c)}를 ${showXPlus(-t)}로 나눈 나머지는?`,
    explain: `${t}의 제곱에 ${b} 곱하기 ${t}와 ${c}를 더하면 ${t * t + b * t + c}이다.`,
    speak(answer) {
      const square = t * t
      const linear = b * t
      return {
        setup: [`${speakQuad(1, b, c)}를 ${speakDivisor(t)} 나눈 나머지를 구하자.`],
        idea: ['일차식으로 나눈 나머지는, 그 수를 식에 넣은 값이야.'],
        calc: [
          `${sayNumber(t)}의제곱은 ${ya(square)}.`,
          `${sayNumber(b)} 곱하기 ${sayNumber(t)}는 ${ya(linear)}.`,
        ],
        answer: `${sayNumber(square)} 더하기 ${sayNumber(linear)} 더하기 ${sayNumber(c)}는 ${ya(answer)}.`,
        tip: '조립제법을 써도 마지막 수가 나머지가 돼.',
        calcMarks: [String(Math.abs(square))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `f(x) = x의 제곱 ${p < 0 ? '-' : '+'} ${Math.abs(p)}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}일 때 f(1) + f(-1)의 값은?`,
    explain: `1의 제곱이 두 번이고 상수 ${c}가 두 번이라 합은 ${2 + 2 * c}이다.`,
    speak(answer) {
      const atOne = 1 + p + c
      const atNeg = 1 - p + c
      return {
        setup: [`엑스제곱 ${p < 0 ? '빼기' : '더하기'} ${Math.abs(p)}엑스 ${c < 0 ? '빼기' : '더하기'} ${Math.abs(c)}에 1이랑 마이너스 1을 넣자.`],
        idea: ['일차항은 부호가 반대라 사라지고, 상수항이 두 번 남아.'],
        calc: [
          `1을 넣으면 ${ya(atOne)}.`,
          `마이너스 1을 넣으면 ${ya(atNeg)}.`,
          `둘을 더하면 ${ya(answer)}.`,
        ],
        answer: `합은 ${ya(answer)}.`,
        tip: '짝수 차항만 더해지고 홀수 차항은 사라져.',
        calcMarks: [String(Math.abs(atOne)), String(Math.abs(atNeg))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `x의 제곱 ${a + b < 0 ? '-' : '+'} ${Math.abs(a + b)}x ${a * b < 0 ? '-' : '+'} ${Math.abs(a * b)}를 인수분해할 때 두 인수의 상수항의 합은?`,
    explain: `두 수 ${a}와 ${b}의 합은 ${a + b}이다.`,
    speak(answer) {
      return {
        setup: [`엑스 계수는 ${sayNumber(a + b)}이고, 상수항은 ${ya(a * b)}.`],
        idea: ['곱이 상수항이고 합이 엑스 계수인 두 수를 찾으면 돼.'],
        calc: [`한 수는 ${ya(a)}.`, `${sayNumber(a)} 더하기 ${sayNumber(b)}는 ${ya(answer)}.`],
        answer: `두 인수의 합은 ${ya(answer)}.`,
        tip: '부호까지 포함해서 합이랑 곱을 맞춰.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: b < 0 ? `(${a} - ${Math.abs(b)})의 제곱을 전개한 값은?` : `(${a} + ${b})의 제곱을 전개한 값은?`,
    explain: `${a * a}, ${2 * a * b}, ${b * b}를 더하면 ${a * a + 2 * a * b + b * b}이다.`,
    speak(answer) {
      const first = a * a
      const mid = 2 * a * b
      const last = b * b
      return {
        setup: [`${sayNumber(a)} ${b < 0 ? '빼기' : '더하기'} ${Math.abs(b)}, 그 전체를 제곱하자.`],
        idea: ['앞 제곱, 두 수의 곱의 두 배, 뒤 제곱을 차례로 더하면 돼.'],
        calc: [
          `${sayNumber(a)}의제곱은 ${ya(first)}.`,
          `2 곱하기 ${sayNumber(a)} 곱하기 ${sayNumber(Math.abs(b))}는 ${ya(Math.abs(mid))}.`,
        ],
        answer: b < 0
          ? `${sayNumber(first)}에서 ${eul(Math.abs(mid))} 빼고 ${sayNumber(last)}를 더하면 ${ya(answer)}.`
          : `${sayNumber(first)} 더하기 ${sayNumber(mid)} 더하기 ${sayNumber(last)}는 ${ya(answer)}.`,
        tip: '가운데가 곱의 두 배이면 완전제곱식이야.',
        calcMarks: [String(Math.abs(first)), String(Math.abs(mid))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${a}의 제곱에서 ${b}의 제곱을 뺀 값은?`,
    explain: `${a * a}에서 ${b * b}를 빼면 ${a * a - b * b}이다.`,
    speak(answer) {
      const first = a * a
      const second = b * b
      return {
        setup: [`${sayNumber(a)}의제곱에서 ${sayNumber(b)}의제곱을 빼자.`],
        idea: ['각 제곱을 구한 뒤 빼. 합과 차의 곱이랑도 같아.'],
        calc: [`${sayNumber(a)}의제곱은 ${ya(first)}.`, `${sayNumber(first)} 빼기 ${sayNumber(second)}는 ${ya(answer)}.`],
        answer: `차는 ${ya(answer)}.`,
        tip: '공통인수가 있으면 먼저 꺼내.',
        calcMarks: [String(first)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showComplex(a, b)}) + (${showComplex(c, d)})의 실수부는?`,
    explain: `실수부 ${a}와 ${c}를 더하면 ${a + c}이다.`,
    speak(answer) {
      return {
        setup: [`${speakComplex(a, b)}에 ${speakComplex(c, d)}를 더하자.`],
        idea: ['실수부끼리, 아이 계수끼리 따로 더하면 돼.'],
        calc: [`실수부 ${sayNumber(a)} 더하기 ${sayNumber(c)}는 ${ya(answer)}.`],
        answer: `실수부는 ${ya(answer)}.`,
        tip: '아이는 실수랑 같은 항이 아니야.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showComplex(a, b)}) + (${showComplex(c, d)})의 허수부는?`,
    explain: `아이 계수 ${b}와 ${d}를 더하면 ${b + d}이다.`,
    speak(answer) {
      return {
        setup: [`${speakComplex(a, b)}에 ${speakComplex(c, d)}를 더하자.`],
        idea: ['허수부는 아이 앞의 계수만 더한 값이야.'],
        calc: [`아이 계수 ${sayNumber(b)} 더하기 ${sayNumber(d)}는 ${ya(answer)}.`],
        answer: `허수부는 ${ya(answer)}.`,
        tip: '아이제곱은 마이너스 1이야.',
        calcMarks: [String(Math.abs(b))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${a} + ${b}i)(${a} - ${b}i)의 값은?`,
    explain: `${a * a}과 ${b * b}를 더하면 ${a * a + b * b}이다.`,
    speak(answer) {
      const first = a * a
      const second = b * b
      return {
        setup: [`${a}더하기${b}아이와 ${a}빼기${b}아이를 곱해 보자.`],
        idea: ['아이제곱은 마이너스 1이라서, 두 제곱을 더하면 실수만 남아.'],
        calc: [`${a}의제곱은 ${first}, ${b}의제곱은 ${second}이야.`, `더하면 ${ya(answer)}.`],
        answer: `곱은 ${ya(answer)}.`,
        tip: '이렇게 곱하면 크기의 제곱이 돼.',
        calcMarks: [String(first), String(second)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showQuad(a, b, c)} = 0의 판별식은?`,
    explain: `${b * b}에서 4 곱하기 ${a} 곱하기 ${c}를 빼면 ${b * b - 4 * a * c}이다.`,
    speak(answer) {
      const square = b * b
      const cut = 4 * a * c
      return {
        setup: [`${coefX(a)}제곱, 엑스 계수 ${sayNumber(b)}, 상수 ${sayNumber(c)}인 이차식이야.`],
        idea: ['판별식이 0보다 큰지 보면 엑스축과 만나는 점의 개수를 알 수 있어.'],
        calc: [`${sayNumber(b)}의제곱은 ${ya(square)}.`, `4 곱하기 ${sayNumber(a)} 곱하기 ${sayNumber(c)}는 ${ya(cut)}.`, `${sayNumber(square)} 빼기 ${sayNumber(cut)}는 ${ya(answer)}.`],
        answer: `판별식은 ${ya(answer)}.`,
        tip: '판별식이 0이면 엑스축과 한 점에서 만나.',
        calcMarks: [String(Math.abs(square))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showQuad(a, b, c)} = 0의 두 근의 합은?`,
    explain: `x 계수 ${b}를 ${a}로 나누고 부호를 바꾸면 ${-b / a}이다.`,
    speak(answer) {
      return {
        setup: [`${coefX(a)}제곱, 엑스 계수 ${sayNumber(b)}, 상수 ${sayNumber(c)}야.`],
        idea: ['두 근의 합은 엑스 계수를 최고차항 계수로 나눈 뒤 부호를 바꾼 값이야.'],
        calc: b / a === answer
          ? [`${sayNumber(b)}를 ${euro(a)} 나눌 차례야.`]
          : [`${sayNumber(b)} 나누기 ${sayNumber(a)}는 ${ya(b / a)}.`,],
        answer: b / a === answer
          ? `${sayNumber(b)} 나누기 ${sayNumber(a)}하면 합은 ${ya(answer)}.`
          : `부호를 바꾸면 합은 ${ya(answer)}.`,
        tip: '합은 부호를 바꾸고, 곱은 부호를 그대로 둬.',
        calcMarks: [String(Math.abs(b / a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${showQuad(a, b, c)} = 0의 두 근의 곱은?`,
    explain: `상수 ${c}를 ${a}로 나누면 ${c / a}이다.`,
    speak(answer) {
      return {
        setup: [`최고차항 계수는 ${ya(a)}, 상수는 ${ya(c)}.`],
        idea: ['두 근의 곱은 상수를 최고차항 계수로 나눈 값이야.'],
        calc: [`${sayNumber(c)} 나누기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `두 근의 곱은 ${ya(answer)}.`,
        tip: '합을 구할 때만 부호를 바꿔.',
        calcMarks: [String(Math.abs(c))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: a < 0 ? `|x + ${Math.abs(a)}| = ${b}의 두 해의 합은?` : `|x - ${a}| = ${b}의 두 해의 합은?`,
    explain: `두 해의 합은 중심 ${a}의 두 배인 ${2 * a}이다.`,
    speak(answer) {
      const one = a + b
      return {
        setup: [`${a < 0 ? `엑스 더하기 ${Math.abs(a)}` : a > 0 ? `엑스 빼기 ${a}` : '엑스'}의 절댓값이 ${ya(b)}.`],
        idea: ['두 해는 중심에서 같은 거리만큼 떨어져서, 합은 중심의 두 배야.'],
        calc: [`큰 해는 ${sayNumber(a)} 더하기 ${sayNumber(b)}라서 ${ya(one)}.`, `작은 해는 ${ya(a - b)}.`,],
        answer: `두 해를 더하면 ${ya(answer)}.`,
        tip: '절댓값이 음수가 되는 경우는 없어.',
        calcMarks: [String(Math.abs(one))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(-p)})(${showXPlus(-q)})(${showXPlus(-r)}) = 0의 세 근의 합은?`,
    explain: `${p}, ${q}, ${r}를 더하면 ${p + q + r}이다.`,
    speak(answer) {
      const pair = p + q
      return {
        setup: [`세 근은 ${sayNumber(p)}, ${sayNumber(q)}, ${sayNumber(r)}야.`],
        idea: ['곱이 0이면 각 인수가 0이 되는 값이 근이야.'],
        calc: [`${sayNumber(p)} 더하기 ${sayNumber(q)}는 ${ya(pair)}.`, `거기에 ${eul(r)} 더하면 ${ya(answer)}.`],
        answer: `세 근의 합은 ${ya(answer)}.`,
        tip: '같은 근이 두 번이면 그 수를 두 번 더해.',
        calcMarks: [String(Math.abs(pair))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${a}보다 크고 ${b}보다 작은 정수는 몇 개인가?`,
    explain: `${b}에서 ${a}를 빼고 1을 더 빼면 ${b - a - 1}이다.`,
    speak(answer) {
      const gap = b - a
      return {
        setup: [`${sayNumber(a)}보다 크고 ${sayNumber(b)}보다 작은 정수를 세자.`],
        idea: ['두 수의 차에서 양 끝은 빠지니까 1을 더 빼.'],
        calc: [`${sayNumber(b)} 빼기 ${sayNumber(a)}는 ${ya(gap)}.`, `1을 빼면 ${ya(answer)}.`],
        answer: `개수는 ${ya(answer)}.`,
        tip: '이상이나 이하가 아니면 양 끝은 넣지 마.',
        calcMarks: [String(Math.abs(gap))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function countPerm(rng, level, ctx) {
  const n = span(rng, level, [3, 6], [4, 8], [5, 10])
  return pose(ctx, {
    typeId: 'h1-perm',
    typeName: '순열',
    formula: `(${n})*((${n})-1)`,
    params: { n },
    prompt: `${n}개에서 2개를 뽑아 일렬로 세우는 경우의 수는?`,
    explain: `${n} 곱하기 ${n - 1}은 ${n * (n - 1)}이다.`,
    speak(answer) {
      return {
        setup: [`${n}개에서 2개를 뽑아 줄을 세우자.`],
        idea: ['첫 자리와 둘째 자리는 남은 개수가 달라.'],
        calc: [`첫 자리는 ${ya(n)}.`, `${sayNumber(n)} 곱하기 ${sayNumber(n - 1)}는 ${ya(answer)}.`],
        answer: `경우의 수는 ${ya(answer)}.`,
        tip: '순서를 바꾸면 다른 경우야.',
        calcMarks: [String(n)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function countComb(rng, level, ctx) {
  const n = span(rng, level, [3, 8], [4, 12], [6, 16])
  return pose(ctx, {
    typeId: 'h1-comb',
    typeName: '조합',
    formula: `((${n})*((${n})-1))/2`,
    params: { n },
    prompt: `${n}개에서 2개를 순서 없이 고르는 경우의 수는?`,
    explain: `${n} 곱하기 ${n - 1}을 2로 나누면 ${(n * (n - 1)) / 2}이다.`,
    speak(answer) {
      const ordered = n * (n - 1)
      return {
        setup: [`${n}개에서 2개를 순서 없이 고르자.`],
        idea: ['줄을 세운 수에서 둘의 순서를 2로 나누면 돼.'],
        calc: [`순서까지 세면 ${ya(ordered)}.`, `${sayNumber(ordered)} 나누기 2는 ${ya(answer)}.`],
        answer: `경우의 수는 ${ya(answer)}.`,
        tip: '순서만 다른 경우는 하나로 봐.',
        calcMarks: [String(ordered)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `${n}!의 값은?`,
    explain: `1부터 ${n}까지 곱하면 ${partial * n}이다.`,
    speak(answer) {
      return {
        setup: [`1부터 ${n}까지 모두 곱하자.`],
        idea: ['바로 앞까지의 곱에 그 수를 한 번 더 곱하면 돼.'],
        calc: [`1부터 ${n - 1}까지의 곱은 ${ya(partial)}.`, `${sayNumber(partial)} 곱하기 ${sayNumber(n)}는 ${ya(answer)}.`],
        answer: `${n}의 계승은 ${ya(answer)}.`,
        tip: '그 수는 바로 앞 계승에 자신을 곱한 값이야.',
        calcMarks: [String(partial)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `두 행렬의 같은 자리 성분이 ${a}, ${c}일 때 더한 행렬의 그 성분은?`,
    explain: `${a}와 ${c}를 더하면 ${a + c}이다.`,
    speak(answer) {
      return {
        setup: [`같은 자리의 두 성분은 ${sayNumber(a)}이랑 ${sayNumber(c)}야.`],
        idea: ['행렬은 행과 열이 같은 자리끼리만 더할 수 있어.'],
        calc: [`${sayNumber(a)} 더하기 ${sayNumber(c)}는 ${ya(answer)}.`],
        answer: `더한 성분은 ${ya(answer)}.`,
        tip: '크기가 다르면 더하지 마.',
        calcMarks: [String(Math.abs(a))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `왼쪽 행렬의 첫 행이 ${a}, ${b}이고 오른쪽 행렬의 첫 열이 ${e}, ${g}일 때 곱의 첫째 행 첫째 열 성분은?`,
    explain: `${a} 곱하기 ${e}와 ${b} 곱하기 ${g}를 더하면 ${a * e + b * g}이다.`,
    speak(answer) {
      const first = a * e
      const second = b * g
      return {
        setup: [`첫 행은 ${sayNumber(a)}, ${sayNumber(b)}이고 첫 열은 ${sayNumber(e)}, ${sayNumber(g)}야.`],
        idea: ['같은 순서끼리 곱한 뒤 더하면 그 성분이 나와.'],
        calc: (() => {
          const left = `${sayNumber(a)} 곱하기 ${sayNumber(e)}는 ${ya(first)}.`
          const right = `${sayNumber(b)} 곱하기 ${sayNumber(g)}는 ${ya(second)}.`
          if (left === right) return answer === 0 ? [left] : [left, `같은 곱이 한 번 더 있고, 그 곱은 ${ya(second)}.`]
          return second === answer ? [right, left] : [left, right]
        })(),
        answer: `${sayNumber(first)} 더하기 ${sayNumber(second)}는 ${ya(answer)}.`,
        tip: '행렬은 곱하는 순서를 바꾸면 달라질 수 있어.',
        calcMarks: [String(Math.abs(first))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `첫 행이 ${a}, ${b}이고 둘째 행이 ${c}, ${d}인 행렬의 행렬식은?`,
    explain: `${a} 곱하기 ${d}에서 ${b} 곱하기 ${c}를 빼면 ${a * d - b * c}이다.`,
    speak(answer) {
      const main = a * d
      const other = b * c
      return {
        setup: [`두 행이 ${sayNumber(a)}, ${sayNumber(b)}와 ${sayNumber(c)}, ${sayNumber(d)}야.`],
        idea: ['한 대각선의 곱에서 다른 대각선의 곱을 빼면 돼.'],
        calc: (() => {
          const across = `${sayNumber(b)} 곱하기 ${sayNumber(c)}는 ${ya(other)}.`
          const down = `${sayNumber(a)} 곱하기 ${sayNumber(d)}는 ${ya(main)}.`
          if (across === down) return [down]
          return main === answer ? [down, across] : [across, down]
        })(),
        answer: `${sayNumber(main)} 빼기 ${sayNumber(other)}는 ${ya(answer)}.`,
        tip: '행렬식이 0이면 역행렬이 없어.',
        calcMarks: [String(Math.abs(main))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `두 점의 x좌표 차가 ${dx}, y좌표 차가 ${dy}일 때 거리의 제곱은?`,
    explain: `${dx * dx}과 ${dy * dy}를 더하면 ${dx * dx + dy * dy}이다.`,
    speak(answer) {
      const first = dx * dx
      const second = dy * dy
      return {
        setup: [`가로로 ${sayNumber(dx)}, 세로로 ${sayNumber(dy)}만큼 떨어져 있어.`],
        idea: ['가로 차의 제곱이랑 세로 차의 제곱을 더하면 거리의 제곱이야.'],
        calc: first === second
          ? [`${sayNumber(dx)}의제곱은 ${ya(first)}.`, `세로 ${sayNumber(dy)}도 제곱이 ${ya(second)}.`]
          : [`${sayNumber(dx)}의제곱은 ${ya(first)}.`, `${sayNumber(dy)}의제곱은 ${ya(second)}.`],
        answer: `${sayNumber(first)} 더하기 ${sayNumber(second)}는 ${ya(answer)}.`,
        tip: '거리 자체는 그 제곱근이야.',
        calcMarks: [String(first)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `두 점 (${x1}, ${y1}), (${x2}, ${y2})를 지나는 직선의 기울기는?`,
    explain: `y의 증가량 ${y2 - y1}을 x의 증가량 ${x2 - x1}로 나누면 ${m}이다.`,
    speak(answer) {
      const rise = y2 - y1
      const run = x2 - x1
      return {
        setup: [`두 점의 엑스는 ${sayNumber(x1)}, ${sayNumber(x2)}이고 와이는 ${sayNumber(y1)}, ${sayNumber(y2)}야.`],
        idea: ['기울기는 와이 증가량을 엑스 증가량으로 나눈 값이야.'],
        calc: (() => {
          const riseLine = y1 === y2
            ? `와이 좌표가 같아서 증가량은 ${ya(rise)}.`
            : `와이 ${sayNumber(y2)} 빼기 ${sayNumber(y1)}는 ${ya(rise)}.`
          if (run === answer) return [riseLine]
          const runLine = x1 === x2
            ? `엑스 좌표가 같아서 증가량은 ${ya(run)}.`
            : `엑스 ${sayNumber(x2)} 빼기 ${sayNumber(x1)}는 ${ya(run)}.`
          return [riseLine, runLine]
        })(),
        answer: `${sayNumber(rise)} 나누기 ${sayNumber(run)}는 ${ya(answer)}.`,
        tip: '엑스좌표가 같으면 기울기를 정할 수 없어.',
        calcMarks: [String(Math.abs(rise))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `중심이 (${a}, ${b})이고 반지름이 ${r}인 원의 방정식에서 우변은?`,
    explain: `반지름 ${r}의 제곱은 ${r * r}이다.`,
    speak(answer) {
      return {
        setup: [`중심이 엑스 ${sayNumber(a)}, 와이 ${sayNumber(b)}이고 반지름이 ${ya(r)}.`],
        idea: ['원 방정식의 오른쪽은 반지름의 제곱이야.'],
        calc: [`${sayNumber(r)}의제곱은 ${ya(answer)}.`],
        answer: `우변은 ${ya(answer)}.`,
        tip: '중심은 식 안에서 부호를 바꾼 점이야.',
        calcMarks: [String(r)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `점 (${x}, ${y})를 x축 방향으로 ${p}만큼 평행이동한 점의 x좌표는?`,
    explain: `${x}에 ${p}를 더하면 ${x + p}이다.`,
    speak(answer) {
      return {
        setup: [`점의 엑스는 ${sayNumber(x)}, 와이는 ${sayNumber(y)}야. 가로로 ${eul(p)} 옮기자.`],
        idea: ['가로로 옮기면 엑스좌표만 그 수만큼 더하면 돼.'],
        calc: [`${sayNumber(x)} 더하기 ${sayNumber(p)}는 ${ya(answer)}.`],
        answer: `새 엑스좌표는 ${ya(answer)}.`,
        tip: '세로로 옮기면 와이좌표만 바뀌어.',
        calcMarks: [String(Math.abs(x))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `집합 A의 원소가 ${na}개, B가 ${nb}개, 공통이 ${both}개일 때 합친 원소는 몇 개인가?`,
    explain: `${na} 더하기 ${nb}에서 ${both}를 빼면 ${na + nb - both}이다.`,
    speak(answer) {
      const total = na + nb
      return {
        setup: [`에이 원소는 ${ya(na)}, 비 원소는 ${ya(nb)}, 겹친 원소는 ${ya(both)}.`],
        idea: ['그냥 더하면 겹친 원소를 두 번 세니까, 교집합을 한 번 빼.'],
        calc: [`${sayNumber(na)} 더하기 ${sayNumber(nb)}는 ${ya(total)}.`, `${sayNumber(total)} 빼기 ${sayNumber(both)}는 ${ya(answer)}.`],
        answer: `합친 원소는 ${ya(answer)}.` ,
        tip: '겹친 걸 안 빼면 두 번 세게 돼.',
        calcMarks: [String(Math.abs(total))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
  })
}

function setPower(rng, level, ctx) {
  const n = span(rng, level, [2, 4], [3, 6], [4, 8])
  return pose(ctx, {
    typeId: 'h1-set-power',
    typeName: '부분집합의 개수',
    formula: repeatMul(2, n),
    params: { n },
    prompt: `원소가 ${n}개인 집합의 부분집합은 몇 개인가?`,
    explain: `2를 ${n}번 곱하면 ${2 ** n}이다.`,
    speak(answer) {
      const half = 2 ** (n - 1)
      return {
        setup: [`원소가 ${sayNumber(n)}개인 집합의 부분집합을 세자.`],
        idea: ['원소마다 넣거나 빼는 두 가지라서, 2를 원소 개수만큼 곱해.'],
        calc: [`2를 ${n - 1}번 곱하면 ${ya(half)}.`, `한 번 더 2를 곱하면 ${ya(answer)}.`],
        answer: `부분집합은 ${ya(answer)}.` ,
        tip: '빈 집합이랑 자기 자신도 포함이야.',
        calcMarks: [String(half)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `전체 집합의 원소가 ${u}개이고 집합 A의 원소가 ${a}개일 때 여집합의 원소는 몇 개인가?`,
    explain: `${u}에서 ${a}를 빼면 ${u - a}이다.`,
    speak(answer) {
      return {
        setup: [`전체는 ${ya(u)}, 그 집합은 ${ya(a)}.`],
        idea: ['여집합은 전체에서 그 집합을 뺀 거야.'],
        calc: [`${sayNumber(u)} 빼기 ${sayNumber(a)}는 ${ya(answer)}.`],
        answer: `여집합의 원소는 ${ya(answer)}.` ,
        tip: '여집합이랑 그 집합을 합하면 전체가 돼.',
        calcMarks: [String(u)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `f(x) = ${showLin(a, b)}, g(x) = ${showLin(c, d)}일 때 f(g(${k}))의 값은?`,
    explain: `안쪽에 ${k}를 넣으면 ${c * k + d}이고, 바깥에 넣으면 ${a * (c * k + d) + b}이다.`,
    speak(answer) {
      const inner = c * k + d
      return {
        setup: [`안쪽은 ${speakAxB(c, d)}, 바깥은 ${speakAxB(a, b)}야. ${eul(k)} 넣자.`],
        idea: ['합성은 안쪽 함수부터 계산해.'],
        calc: [`${sayNumber(c)} 곱하기 ${sayNumber(k)} 더하기 ${sayNumber(d)}는 ${ya(inner)}.`],
        answer: `${sayNumber(a)} 곱하기 ${sayNumber(inner)} 더하기 ${sayNumber(b)}는 ${ya(answer)}.`,
        tip: '안과 밖을 바꾸면 값이 달라질 수 있어.',
        calcMarks: [String(Math.abs(inner))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `f(x) = ${showLin(coef, b)}일 때 f⁻¹(${k})의 값은?`,
    explain: `식을 풀어 나온 수는 ${(k - b) / coef}이다.`,
    speak(answer) {
      const head = coef === 1 ? '케이' : coef === -1 ? '마이너스 케이' : `${Math.abs(coef)} 곱하기 케이`
      const signed = coef < 0 && coef !== -1 ? `마이너스 ${head}` : head
      const equation = b === 0 ? signed : b > 0 ? `${signed} 더하기 ${b}` : `${signed} 빼기 ${Math.abs(b)}`
      const moved = k - b
      const calc = []
      if (coef === 1 && b === 0) {
        calc.push(`빼는 수는 0이고 넣는 수는 ${ya(k)}.`)
      } else {
        calc.push(`${equation}는 ${ya(k)}.`)
        if (coef !== 1 && b !== 0) {
          calc.push(
            b > 0
              ? `양변에서 ${eul(b)} 빼면 ${signed}는 ${ya(moved)}.`
              : `양변에 ${eul(Math.abs(b))} 더하면 ${signed}는 ${ya(moved)}.`,
          )
        }
      }
      const solved = coef === 1 && b !== 0
        ? `케이는 ${ya(answer)}.`
        : `${sayNumber(moved)} 나누기 ${sayNumber(coef)}하면 케이는 ${ya(answer)}.`
      return {
        setup: [`${speakAxB(coef, b)}의 역함수에 ${eul(k)} 넣는 값을 케이라고 하자.`],
        idea: ['역함수에 그 수를 넣었다는 말은, 원래 함수에 케이를 넣으면 그 수가 나온다는 뜻이야.'],
        calc,
        answer: solved,
        tip: '구한 케이를 원래 함수에 다시 넣어 보면 확인해.',
        calcMarks: [String(Math.abs(k))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `f(x) = ${showLin(a, b)}일 때 f(${p}) + f(${q})의 값은?`,
    explain: `${a * p + b}와 ${a * q + b}를 더하면 ${a * p + b + a * q + b}이다.`,
    speak(answer) {
      const first = a * p + b
      const second = a * q + b
      return {
        setup: [`${speakAxB(a, b)}에 ${eul(p)} 넣은 값과 ${eul(q)} 넣은 값을 더하자.`],
        idea: ['같은 일차식을 두 번 계산해서 더하면 돼.'],
        calc: p === q
          ? [`${eul(p)} 넣으면 ${ya(first)}.`]
          : [`${eul(p)} 넣으면 ${ya(first)}.`, `${eul(q)} 넣으면 ${ya(second)}.`],
        answer: p === q
          ? `${eul(first)} 두 번 더하면 ${ya(answer)}.`
          : `${sayNumber(first)} 더하기 ${sayNumber(second)}는 ${ya(answer)}.`,
        tip: '일차식 두 개를 더하면 상수항이 두 번 들어가.',
        calcMarks: [String(Math.abs(first))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: `(${showXPlus(a)}) / (${showXPlus(b)})에 x = ${t}를 대입한 값은?`,
    explain: `분자는 ${num}, 분모는 ${d}이므로 값은 ${num / d}이다.`,
    speak(answer) {
      return {
        setup: [`분자 엑스 ${a < 0 ? '빼기' : '더하기'} ${Math.abs(a)}, 분모 엑스 ${b < 0 ? '빼기' : '더하기'} ${Math.abs(b)}에 ${eul(t)} 넣자.`],
        idea: ['분자와 분모를 따로 구한 뒤 나누면 돼.'],
        calc: [`분자는 ${ya(num)}.`, `${sayNumber(num)} 나누기 ${sayNumber(d)}는 ${ya(answer)}.`],
        answer: `함숫값은 ${ya(answer)}.` ,
        tip: '분모가 0이 되는 엑스에는 값을 넣지 마.',
        calcMarks: [String(Math.abs(num))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: shown < 0 ? `y = 1 / (x + ${Math.abs(shown)})의 수직점근선은 x = □이다. □에 들어갈 수는?` : `y = 1 / (x - ${shown})의 수직점근선은 x = □이다. □에 들어갈 수는?`,
    explain: `분모가 0이 되는 x는 ${shown}이다.`,
    speak(answer) {
      return {
        setup: [`분모가 ${shown < 0 ? `엑스 더하기 ${Math.abs(shown)}` : `엑스 빼기 ${shown}`}인 유리함수야.`],
        idea: ['분모가 0이 되는 엑스가 수직점근선이야.'],
        calc: [shown < 0 ? `더하는 수는 ${ya(Math.abs(shown))}.` : `빼는 수는 ${ya(shown)}.`],
        answer: shown < 0
          ? `엑스 더하기 ${Math.abs(shown)}이 0이 되려면 엑스는 ${ya(answer)}.`
          : `엑스 빼기 ${shown}이 0이 되려면 엑스는 ${ya(answer)}.`,
        tip: '그 엑스에는 함숫값이 없어.',
        calcMarks: [String(Math.abs(shown))],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
    prompt: shift === 0 ? `f(x) = √x일 때 f(${x})의 값은?` : `f(x) = √(x + ${shift})일 때 f(${x})의 값은?`,
    explain: `${x} 더하기 ${shift}는 ${n * n}이고 제곱근은 ${n}이다.`,
    speak(answer) {
      const inside = n * n
      return {
        setup: [
          shift === 0
            ? `루트 엑스에 ${eul(x)} 넣자.`
            : `루트 안이 엑스 더하기 ${shift}야. 엑스에 ${eul(x)} 넣자.`,
        ],
        idea: ['근호 안을 먼저 계산하고, 양의 제곱근을 구하면 돼.'],
        calc: shift === 0
          ? [`넣는 수는 ${ya(x)}.`]
          : [`${sayNumber(x)} 더하기 ${sayNumber(shift)}는 ${ya(inside)}.`],
        answer: `루트${inside}는 ${ya(answer)}.`,
        tip: '루트 안은 0 이상이어야 해.',
        calcMarks: [String(inside)],
        answerMarks: [String(Math.abs(answer))],
      }
    },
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
