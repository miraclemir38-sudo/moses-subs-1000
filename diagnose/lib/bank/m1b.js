import { defineItems, terms } from '../items.js'

const E = terms('E')
const M = terms('M')
const L = terms('L')
const EM = terms('EM')
const ML = terms('ML')
const EML = terms('EML')
const right = (value, tex) => [value, tex, '', '']
const wrong = (value, tex, kind, why) => [value, tex, kind, why]

export const m1b = defineItems('m1', 'B', [
  {
    id: 'm1b-p1',
    unit: 'e-frac',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '분모가 다른 분수의 뺄셈',
    prompt: '$\\dfrac{3}{4}-\\dfrac{1}{6}$ 을 계산하시오.',
    answer: '7/12',
    check: 'F(3,4).sub(F(1,6)).toString()',
    solution: ['$\\dfrac{3}{4}=\\dfrac{9}{12}$, $\\dfrac{1}{6}=\\dfrac{2}{12}$.', '$\\dfrac{9}{12}-\\dfrac{2}{12}=\\dfrac{7}{12}$.'],
    choices: [
      right('7/12', '\\dfrac{7}{12}'),
      wrong('1', '1', 'concept', '분자끼리, 분모끼리 뺐습니다.'),
      wrong('1/2', '\\dfrac{1}{2}', 'concept', '$\\dfrac{1}{6}$을 $\\dfrac{1}{4}$로 보고 뺐습니다.'),
      wrong('11/12', '\\dfrac{11}{12}', 'slip', '뺄셈을 덧셈으로 계산했습니다.'),
      wrong('5/12', '\\dfrac{5}{12}', 'slip', '$\\dfrac{1}{6}$을 $\\dfrac{4}{12}$로 잘못 통분했습니다.'),
    ],
  },
  {
    id: 'm1b-p2',
    unit: 'e-dec',
    level: 'mid',
    terms: EML,
    kind: 'short',
    concept: '소수의 나눗셈과 뺄셈',
    prompt: '$4.8\\div 0.16-10$ 을 계산하시오.',
    answer: '20',
    accept: ['20'],
    check: 'F(48,10).div(F(16,100)).sub(10).toString()',
    solution: ['$4.8\\div 0.16=30$.', '$30-10=20$.'],
  },
  {
    id: 'm1b-p3',
    unit: 'e-ratio',
    level: 'mid',
    terms: EML,
    kind: 'choice',
    concept: '비로 전체에서 부분 구하기',
    prompt: '형과 동생이 구슬을 $2:3$으로 나누어 가졌고 구슬은 모두 $35$개입니다. 형이 가진 구슬은 몇 개인지 구하시오.',
    answer: '14',
    check: 'String(35 / (2 + 3) * 2)',
    solution: ['한 몫은 $35\\div 5=7$개입니다.', '형은 $7\\times 2=14$개입니다.'],
    choices: [
      right('14', '14'),
      wrong('21', '21', 'reading', '동생이 가진 개수를 구했습니다.'),
      wrong('10', '10', 'slip', '비의 두 수를 곱했습니다.'),
      wrong('28', '28', 'concept', '전체에서 비의 합을 뺐습니다.'),
      wrong('7', '7', 'concept', '한 몫만 답으로 적었습니다.'),
    ],
  },
  {
    id: 'm1b-p4',
    unit: 'e-ratio',
    level: 'high',
    terms: EML,
    kind: 'short',
    concept: '분수의 합과 비',
    prompt: '페인트를 쓰고 통에 $\\dfrac{5}{6}\\,\\mathrm{L}$가 남았습니다. 쓴 양은 $\\dfrac{3}{8}\\,\\mathrm{L}$입니다. 남은 양과 쓴 양을 가장 간단한 자연수의 비(남은 양:쓴 양)로 나타내시오.',
    answer: '20:9',
    accept: ['20:9'],
    check: `(() => {
      const left = F(5,6)
      const used = F(3,8)
      const total = left.add(used)
      if (total.toString() !== '29/24') throw new Error(total.toString())
      if (left.mul(24).toString() !== '20' || used.mul(24).toString() !== '9') throw new Error('ratio')
      return '20:9'
    })()`,
    solution: ['두 양을 $24$로 통분하면 $\\dfrac{20}{24}$, $\\dfrac{9}{24}$입니다.', '남은 양:쓴 양 $=20:9$입니다.'],
  },
  {
    id: 'm1b-p5',
    unit: 'e-frac',
    level: 'high',
    terms: EML,
    kind: 'choice',
    concept: '분수의 곱과 단위 변환',
    prompt: '길이 $2.4\\,\\mathrm{m}$인 천의 $\\dfrac{3}{8}$을 쓰고 남은 길이는 몇 $\\mathrm{cm}$인지 구하시오.',
    answer: '150',
    check: `(() => {
      const left = F(24,10).mul(F(1).sub(F(3,8)))
      if (left.toString() !== '3/2') throw new Error(left.toString())
      return String((left.n * 100) / left.d)
    })()`,
    solution: ['남은 비율은 $1-\\dfrac{3}{8}=\\dfrac{5}{8}$입니다.', '$2.4\\times\\dfrac{5}{8}=1.5\\,\\mathrm{m}=150\\,\\mathrm{cm}$입니다.'],
    choices: [
      right('150', '150'),
      wrong('90', '90', 'reading', '남은 길이가 아니라 쓴 길이를 $\\mathrm{cm}$로 고쳤습니다.'),
      wrong('3/2', '\\dfrac{3}{2}', 'slip', '$\\mathrm{m}$를 $\\mathrm{cm}$로 바꾸지 않았습니다.'),
      wrong('240', '240', 'concept', '쓰기 전 전체 길이를 $\\mathrm{cm}$로만 고쳤습니다.'),
      wrong('120', '120', 'slip', '전체의 절반이 남았다고 계산했습니다.'),
    ],
  },
  {
    id: 'm1b-f1',
    unit: 'm1-factor',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '소인수분해',
    prompt: '$48$을 소인수분해하시오.',
    answer: '2^4*3',
    check: `(() => { if (2 ** 4 * 3 !== 48) throw new Error('factor'); return '2^4*3' })()`,
    solution: ['$48=2\\times 24=2^{4}\\times 3$.', '$48=2^{4}\\times 3$.'],
    choices: [
      right('2^4*3', '2^{4}\\times 3'),
      wrong('2^3*6', '2^{3}\\times 6', 'concept', '$6$을 소인수분해하지 않았습니다.'),
      wrong('3*16', '3\\times 16', 'concept', '합성수를 그대로 두었습니다.'),
      wrong('2^4*3^2', '2^{4}\\times 3^{2}', 'slip', '$3$의 지수를 하나 더 올렸습니다.'),
      wrong('2^2*3', '2^{2}\\times 3', 'slip', '$2$의 지수를 덜 세었습니다.'),
    ],
  },
  {
    id: 'm1b-f2',
    unit: 'm1-factor',
    level: 'low',
    terms: E,
    kind: 'short',
    concept: '최대공약수',
    prompt: '$18$과 $45$의 최대공약수를 구하시오.',
    answer: '9',
    accept: ['9'],
    check: `(() => { const gcd = (a, b) => (b ? gcd(b, a % b) : a); return String(gcd(18, 45)) })()`,
    solution: ['$18=2\\times 3^{2}$, $45=3^{2}\\times 5$.', '공통인 $3^{2}=9$가 최대공약수입니다.'],
  },
  {
    id: 'm1b-f3',
    unit: 'm1-factor',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '세 수의 최소공배수',
    prompt: '$9$, $12$, $15$의 최소공배수를 구하시오.',
    answer: '180',
    check: `(() => {
      const gcd = (a, b) => (b ? gcd(b, a % b) : a)
      const lcm = (a, b) => (a / gcd(a, b)) * b
      return String(lcm(lcm(9, 12), 15))
    })()`,
    solution: ['$9=3^{2}$, $12=2^{2}\\times 3$, $15=3\\times 5$.', '$2^{2}\\times 3^{2}\\times 5=180$입니다.'],
    choices: [
      right('180', '180'),
      wrong('3', '3', 'concept', '최소공배수가 아니라 최대공약수를 구했습니다.'),
      wrong('60', '60', 'slip', '$12$와 $15$의 최소공배수에서 멈췄습니다.'),
      wrong('36', '36', 'slip', '$9$와 $12$의 최소공배수에서 멈췄습니다.'),
      wrong('540', '540', 'concept', '세 수를 곱하는 쪽으로 계산했습니다.'),
    ],
  },
  {
    id: 'm1b-f4',
    unit: 'm1-factor',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '소인수분해로 최소공배수',
    prompt: '$2^{2}\\times 3\\times 5^{2}$와 $2\\times 3^{2}\\times 5$의 최소공배수를 구하시오.',
    answer: '900',
    accept: ['900', '2^2*3^2*5^2'],
    check: `(() => {
      const a = 2 ** 2 * 3 * 5 ** 2
      const b = 2 * 3 ** 2 * 5
      const gcd = (x, y) => (y ? gcd(y, x % y) : x)
      return String((a / gcd(a, b)) * b)
    })()`,
    solution: ['지수가 큰 쪽을 모으면 $2^{2}\\times 3^{2}\\times 5^{2}$입니다.', '$4\\times 9\\times 25=900$.'],
  },
  {
    id: 'm1b-r1',
    unit: 'm1-int',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '정수의 덧셈과 뺄셈',
    prompt: '$(-9)+4-(-6)$ 을 계산하시오.',
    answer: '1',
    check: 'String(-9 + 4 - -6)',
    solution: ['$(-9)+4+6$.', '$-9+10=1$.'],
    choices: [
      right('1', '1'),
      wrong('-1', '-1', 'slip', '결과의 부호를 반대로 적었습니다.'),
      wrong('-19', '-19', 'concept', '음수 빼기를 모두 빼기로 계산했습니다.'),
      wrong('-11', '-11', 'slip', '마지막 음수의 부호를 바꾸지 않았습니다.'),
      wrong('11', '11', 'concept', '첫 음수의 부호를 빼고 계산했습니다.'),
    ],
  },
  {
    id: 'm1b-r2',
    unit: 'm1-int',
    level: 'mid',
    terms: EM,
    kind: 'choice',
    concept: '유리수의 곱셈과 덧셈',
    prompt: '$\\dfrac{3}{5}\\times\\left(-\\dfrac{10}{9}\\right)+\\dfrac{1}{3}$ 을 계산하시오.',
    answer: '-1/3',
    check: 'F(3,5).mul(F(-10,9)).add(F(1,3)).toString()',
    solution: ['곱은 $-\\dfrac{2}{3}$입니다.', '$-\\dfrac{2}{3}+\\dfrac{1}{3}=-\\dfrac{1}{3}$.'],
    choices: [
      right('-1/3', '-\\dfrac{1}{3}'),
      wrong('1/3', '\\dfrac{1}{3}', 'slip', '곱의 부호를 양수로 두었습니다.'),
      wrong('-2/3', '-\\dfrac{2}{3}', 'slip', '곱셈만 하고 덧셈을 하지 않았습니다.'),
      wrong('1', '1', 'concept', '곱을 양수로 만든 뒤 $\\dfrac{1}{3}$을 더해 통분하지 않았습니다.'),
      wrong('-1', '-1', 'concept', '분수의 크기를 모두 $1$로 보고 부호만 계산했습니다.'),
    ],
  },
  {
    id: 'm1b-r3',
    unit: 'm1-int',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '유리수의 나눗셈과 덧셈',
    prompt: '$(-18)\\div\\dfrac{2}{3}+5$ 를 계산하시오.',
    answer: '-22',
    accept: ['-22'],
    check: 'F(-18).div(F(2,3)).add(5).toString()',
    solution: ['$(-18)\\times\\dfrac{3}{2}=-27$.', '$-27+5=-22$.'],
  },
  {
    id: 'm1b-r4',
    unit: 'm1-int',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '절댓값의 합과 차',
    prompt: '$\\left|-\\dfrac{5}{2}\\right|-|4|+\\left|-\\dfrac{3}{2}\\right|$ 을 계산하시오.',
    answer: '0',
    check: 'F(-5,2).abs().sub(4).add(F(-3,2).abs()).toString()',
    solution: ['$\\dfrac{5}{2}-4+\\dfrac{3}{2}$.', '$4-4=0$.'],
    choices: [
      right('0', '0'),
      wrong('8', '8', 'concept', '뺄셈까지 절댓값의 합으로 계산했습니다.'),
      wrong('4', '4', 'slip', '두 분수의 합만 구하고 $4$를 빼지 않았습니다.'),
      wrong('-5', '-5', 'concept', '첫 수에 절댓값을 씌우지 않았습니다.'),
      wrong('5', '5', 'slip', '$4$를 빼지 않고 $\\dfrac{8}{2}$로 더했습니다.'),
    ],
  },
  {
    id: 'm1b-r5',
    unit: 'm1-int',
    level: 'high',
    terms: EM,
    kind: 'choice',
    concept: '분수 사칙의 계산 순서와 부호',
    prompt: '$3\\times\\left(\\dfrac{2}{3}-\\dfrac{3}{4}\\right)\\div\\left(-\\dfrac{1}{2}\\right)$ 을 계산하시오.',
    answer: '1/2',
    check: 'F(3).mul(F(2,3).sub(F(3,4))).div(F(-1,2)).toString()',
    solution: ['괄호 안은 $\\dfrac{8}{12}-\\dfrac{9}{12}=-\\dfrac{1}{12}$입니다.', '$3\\times\\left(-\\dfrac{1}{12}\\right)=-\\dfrac{1}{4}$이고, 이것을 $-\\dfrac{1}{2}$로 나누면 $\\dfrac{1}{2}$입니다.'],
    choices: [
      right('1/2', '\\dfrac{1}{2}'),
      wrong('-1/2', '-\\dfrac{1}{2}', 'slip', '마지막 나눗셈의 부호를 반대로 두었습니다.'),
      wrong('-1/4', '-\\dfrac{1}{4}', 'slip', '나눗셈 직전의 값에서 멈췄습니다.'),
      wrong('1/4', '\\dfrac{1}{4}', 'concept', '괄호의 차를 양수로 두고 나눗셈 부호를 놓쳤습니다.'),
      wrong('-3/2', '-\\dfrac{3}{2}', 'concept', '괄호를 계산하지 않고 $3$과 $-\\dfrac{1}{2}$만 계산했습니다.'),
    ],
  },
  {
    id: 'm1b-r6',
    unit: 'm1-int',
    level: 'high',
    terms: E,
    kind: 'short',
    concept: '절댓값 방정식',
    prompt: '어떤 수에서 $\\dfrac{2}{5}$를 뺐더니 절댓값이 $\\dfrac{3}{5}$이 되었습니다. 가능한 수를 모두 구하고, 작은 수부터 쉼표로 구분하여 기약분수로 쓰시오.',
    answer: '-1/5, 1',
    accept: ['-1/5, 1', '-1/5, 1/1'],
    check: `(() => {
      const small = F(-3,5).add(F(2,5))
      const large = F(3,5).add(F(2,5))
      if (small.toString() !== '-1/5' || large.toString() !== '1') throw new Error(small + ' ' + large)
      return '-1/5, 1'
    })()`,
    solution: ['$x-\\dfrac{2}{5}=\\dfrac{3}{5}$ 또는 $x-\\dfrac{2}{5}=-\\dfrac{3}{5}$입니다.', '$x=1$ 또는 $x=-\\dfrac{1}{5}$입니다.'],
  },
  {
    id: 'm1b-e1',
    unit: 'm1-expr',
    level: 'low',
    terms: ML,
    kind: 'choice',
    concept: '일차식의 값',
    prompt: '$x=3$일 때 $-2x+7$의 값을 구하시오.',
    answer: '1',
    check: 'String(-2 * 3 + 7)',
    solution: ['$-2\\times 3=-6$.', '$-6+7=1$.'],
    choices: [
      right('1', '1'),
      wrong('13', '13', 'concept', '앞의 음수를 빼고 $2x+7$을 계산했습니다.'),
      wrong('-1', '-1', 'slip', '$6-7$로 순서를 바꿨습니다.'),
      wrong('-13', '-13', 'slip', '상수항까지 음수로 계산했습니다.'),
      wrong('5', '5', 'concept', '계수를 빼고 $7-2$만 계산했습니다.'),
    ],
  },
  {
    id: 'm1b-e2',
    unit: 'm1-expr',
    level: 'mid',
    terms: ML,
    kind: 'choice',
    concept: '일차식의 덧셈과 뺄셈',
    prompt: '$4(x+2)-2(3x-1)$ 을 간단히 하시오.',
    answer: '-2x+10',
    check: `(() => {
      const f = (x) => 4 * (x + 2) - 2 * (3 * x - 1)
      const g = (x) => -2 * x + 10
      if (f(0) !== g(0) || f(1) !== g(1) || f(3) !== g(3)) throw new Error('expr')
      return '-2x+10'
    })()`,
    solution: ['$4x+8-6x+2$.', '동류항을 모으면 $-2x+10$입니다.'],
    choices: [
      right('-2x+10', '-2x+10'),
      wrong('-2x+6', '-2x+6', 'concept', '괄호 앞의 음수를 뒤 항에 곱할 때 부호를 바꾸지 않았습니다.'),
      wrong('2x+10', '2x+10', 'slip', '$4x-6x$의 부호를 반대로 적었습니다.'),
      wrong('10x+8', '10x+8', 'concept', '괄호를 풀지 않고 계수만 더했습니다.'),
      wrong('-2x+8', '-2x+8', 'slip', '상수 $+2$를 빠뜨렸습니다.'),
    ],
  },
  {
    id: 'm1b-l1',
    unit: 'm1-eq',
    level: 'mid',
    terms: ML,
    kind: 'short',
    concept: '괄호가 있는 일차방정식',
    prompt: '방정식 $5(x+1)=3x+17$ 의 해를 구하시오.',
    answer: '6',
    accept: ['6', 'x=6'],
    check: `(() => { const x = 6; if (5 * (x + 1) !== 3 * x + 17) throw new Error('eq'); return '6' })()`,
    solution: ['$5x+5=3x+17$.', '$2x=12$이므로 $x=6$입니다.'],
  },
  {
    id: 'm1b-l2',
    unit: 'm1-eq',
    level: 'high',
    terms: ML,
    kind: 'short',
    concept: '분수가 든 일차방정식',
    prompt: '방정식 $\\dfrac{2x-1}{3}-\\dfrac{x+4}{6}=1$ 의 해를 구하시오.',
    answer: '4',
    accept: ['4', 'x=4'],
    check: `(() => {
      const x = 4
      const left = F(2 * x - 1, 3).sub(F(x + 4, 6))
      if (left.toString() !== '1') throw new Error(left.toString())
      return '4'
    })()`,
    solution: ['양변에 $6$을 곱하면 $2(2x-1)-(x+4)=6$입니다.', '$3x-6=6$이므로 $x=4$입니다. 대입하면 $\\dfrac{7}{3}-\\dfrac{4}{3}=1$입니다.'],
  },
  {
    id: 'm1b-c1',
    unit: 'm1-graph',
    level: 'mid',
    terms: ML,
    kind: 'choice',
    concept: '정비례 식과 함숫값',
    prompt: '정비례 $y=ax$의 그래프가 점 $(-4,2)$를 지날 때, $x=6$에서의 $y$ 값을 구하시오.',
    answer: '-3',
    check: 'String((2 / -4) * 6)',
    solution: ['$a=2\\div(-4)=-\\dfrac{1}{2}$이므로 $y=-\\dfrac{1}{2}x$입니다.', '$x=6$이면 $y=-3$입니다.'],
    choices: [
      right('-3', '-3'),
      wrong('-1/2', '-\\dfrac{1}{2}', 'reading', '기울기만 답으로 적었습니다.'),
      wrong('3', '3', 'slip', '부호를 반대로 계산했습니다.'),
      wrong('2', '2', 'reading', '주어진 점의 $y$좌표를 그대로 적었습니다.'),
      wrong('-8', '-8', 'concept', '두 좌표를 곱해 기울기처럼 사용했습니다.'),
    ],
  },
  {
    id: 'm1b-c2',
    unit: 'm1-graph',
    level: 'mid',
    terms: M,
    kind: 'short',
    concept: '반비례 식과 함숫값',
    prompt: '반비례 $y=\\dfrac{a}{x}$의 그래프가 점 $(4,-5)$를 지날 때, $x=-2$에서의 $y$ 값을 구하시오.',
    answer: '10',
    accept: ['10'],
    check: `(() => { const a = 4 * -5; if (a !== -20) throw new Error('a'); return String(a / -2) })()`,
    solution: ['$a=4\\times(-5)=-20$이므로 $y=-\\dfrac{20}{x}$입니다.', '$x=-2$이면 $y=10$입니다.'],
  },
  {
    id: 'm1b-s1',
    unit: 'm1-geo',
    level: 'mid',
    terms: L,
    kind: 'choice',
    concept: '다각형의 내각의 합',
    prompt: '오각형의 내각의 합은 몇 도인지 구하시오.',
    answer: '540',
    check: 'String((5 - 2) * 180)',
    solution: ['$(5-2)\\times 180^{\\circ}$.', '$3\\times 180=540$.'],
    choices: [
      right('540', '540'),
      wrong('720', '720', 'slip', '육각형의 내각의 합을 구했습니다.'),
      wrong('900', '900', 'concept', '변의 수에 $180^{\\circ}$를 그대로 곱했습니다.'),
      wrong('360', '360', 'concept', '외각의 합을 내각의 합으로 적었습니다.'),
      wrong('180', '180', 'slip', '삼각형의 내각의 합에서 멈췄습니다.'),
    ],
  },
  {
    id: 'm1b-s2',
    unit: 'm1-geo',
    level: 'high',
    terms: L,
    kind: 'short',
    concept: '정다각형의 외각과 대각선',
    prompt: '한 외각의 크기가 $20^{\\circ}$인 정다각형의 대각선은 몇 개인지 구하시오.',
    answer: '135',
    accept: ['135'],
    check: `(() => {
      const n = 360 / 20
      if (n !== 18) throw new Error('n')
      return String((n * (n - 3)) / 2)
    })()`,
    solution: ['변의 개수는 $360\\div 20=18$입니다.', '대각선은 $\\dfrac{18\\times 15}{2}=135$개입니다.'],
  },
  {
    id: 'm1b-t1',
    unit: 'm1-stat',
    level: 'mid',
    terms: L,
    kind: 'short',
    concept: '평균과 중앙값',
    prompt: '자료 $3,6,6,7,10$에서 평균에서 중앙값을 뺀 값을 기약분수로 구하시오.',
    answer: '2/5',
    accept: ['2/5'],
    check: 'F(3 + 6 + 6 + 7 + 10, 5).sub(6).toString()',
    solution: ['평균은 $\\dfrac{32}{5}$, 중앙값은 $6$입니다.', '차는 $\\dfrac{32}{5}-6=\\dfrac{2}{5}$입니다.'],
  },
])
