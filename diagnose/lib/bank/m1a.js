import { defineItems, terms } from '../items.js'

const E = terms('E')
const M = terms('M')
const L = terms('L')
const EM = terms('EM')
const ML = terms('ML')
const EML = terms('EML')

const right = (value, tex) => [value, tex, '', '']
const wrong = (value, tex, kind, why) => [value, tex, kind, why]

export const m1a = defineItems('m1', 'A', [
  {
    id: 'm1a-p1',
    unit: 'e-frac',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '분모가 다른 분수의 덧셈',
    prompt: '$\\dfrac{2}{3}+\\dfrac{1}{6}$ 을 계산하시오.',
    answer: '5/6',
    check: 'F(2,3).add(F(1,6)).toString()',
    solution: ['$\\dfrac{2}{3}=\\dfrac{4}{6}$ 로 통분합니다.', '$\\dfrac{4}{6}+\\dfrac{1}{6}=\\dfrac{5}{6}$.'],
    choices: [
      right('5/6', '\\dfrac{5}{6}'),
      wrong('3/9', '\\dfrac{3}{9}', 'concept', '분자끼리, 분모끼리 더했습니다.'),
      wrong('1/2', '\\dfrac{1}{2}', 'concept', '통분하지 않고 분자만 더했습니다.'),
      wrong('4/6', '\\dfrac{4}{6}', 'slip', '통분만 하고 덧셈을 하지 않았습니다.'),
      wrong('1/9', '\\dfrac{1}{9}', 'slip', '분자는 곱하고 분모도 곱한 뒤 약분했습니다.'),
    ],
  },
  {
    id: 'm1a-p2',
    unit: 'e-dec',
    level: 'mid',
    terms: EML,
    kind: 'short',
    concept: '소수의 나눗셈과 뺄셈',
    prompt: '$3.6\\div 0.12-6$ 을 계산하시오.',
    answer: '24',
    accept: ['24'],
    check: 'F(36,10).div(F(12,100)).sub(6).toString()',
    solution: ['$3.6\\div 0.12=30$.', '$30-6=24$.'],
  },
  {
    id: 'm1a-p3',
    unit: 'e-ratio',
    level: 'mid',
    terms: EML,
    kind: 'choice',
    concept: '비로 전체에서 부분 구하기',
    prompt: '남학생과 여학생의 비가 $3:5$이고 전체가 $32$명일 때, 여학생은 몇 명인지 구하시오.',
    answer: '20',
    check: 'String(32 / (3 + 5) * 5)',
    solution: ['$3+5=8$이므로 한 몫은 $32\\div 8=4$명입니다.', '여학생은 $4\\times 5=20$명입니다.'],
    choices: [
      right('20', '20'),
      wrong('12', '12', 'reading', '남학생 수를 구했습니다.'),
      wrong('15', '15', 'slip', '비의 앞수와 뒷수를 곱했습니다.'),
      wrong('24', '24', 'concept', '전체에서 비의 합을 뺐습니다.'),
      wrong('8', '8', 'concept', '한 몫의 수만 답으로 적었습니다.'),
    ],
  },
  {
    id: 'm1a-p4',
    unit: 'e-ratio',
    level: 'high',
    terms: EML,
    kind: 'short',
    concept: '분수의 차와 비',
    prompt: '주스가 $\\dfrac{2}{5}\\,\\mathrm{L}$ 들어 있는 병에 물을 더해 전체를 $\\dfrac{3}{4}\\,\\mathrm{L}$로 만들었습니다. 넣은 물의 양과 주스의 양을 가장 간단한 자연수의 비(물:주스)로 나타내시오.',
    answer: '7:8',
    accept: ['7:8'],
    check: `(() => {
      const water = F(3,4).sub(F(2,5))
      const juice = F(2,5)
      if (water.toString() !== '7/20' || juice.toString() !== '2/5') throw new Error(water.toString())
      if (!juice.mul(20).eq(F(8)) || !water.mul(20).eq(F(7))) throw new Error('ratio')
      return '7:8'
    })()`,
    solution: ['물은 $\\dfrac{3}{4}-\\dfrac{2}{5}=\\dfrac{7}{20}\\,\\mathrm{L}$입니다.', '주스는 $\\dfrac{2}{5}=\\dfrac{8}{20}\\,\\mathrm{L}$이므로 물:주스 $=7:8$입니다.'],
  },
  {
    id: 'm1a-p5',
    unit: 'e-frac',
    level: 'high',
    terms: EML,
    kind: 'choice',
    concept: '분수의 곱과 단위 변환',
    prompt: '길이 $\\dfrac{3}{2}\\,\\mathrm{m}$인 리본의 $\\dfrac{2}{5}$를 쓰고 남은 길이는 몇 $\\mathrm{cm}$인지 구하시오.',
    answer: '90',
    check: `(() => {
      const left = F(3,2).sub(F(3,2).mul(F(2,5)))
      if (left.toString() !== '9/10') throw new Error(left.toString())
      return String((left.n * 100) / left.d)
    })()`,
    solution: ['쓴 길이는 $\\dfrac{3}{2}\\times\\dfrac{2}{5}=\\dfrac{3}{5}\\,\\mathrm{m}$입니다.', '남은 길이는 $\\dfrac{3}{2}-\\dfrac{3}{5}=\\dfrac{9}{10}\\,\\mathrm{m}=90\\,\\mathrm{cm}$입니다.'],
    choices: [
      right('90', '90'),
      wrong('60', '60', 'reading', '쓰고 남은 길이가 아니라 쓴 길이를 $\\mathrm{cm}$로 고쳤습니다.'),
      wrong('9/10', '\\dfrac{9}{10}', 'slip', '$\\mathrm{m}$를 $\\mathrm{cm}$로 바꾸지 않았습니다.'),
      wrong('110', '110', 'concept', '$\\dfrac{2}{5}$를 $40\\,\\mathrm{cm}$로 두고 전체에서 뺐습니다.'),
      wrong('75', '75', 'slip', '전체의 절반만 남았다고 계산했습니다.'),
    ],
  },
  {
    id: 'm1a-f1',
    unit: 'm1-factor',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '소인수분해',
    prompt: '$36$을 소인수분해하시오.',
    answer: '2^2*3^2',
    check: `(() => { if (2 ** 2 * 3 ** 2 !== 36) throw new Error('factor'); return '2^2*3^2' })()`,
    solution: ['$36=2\\times 18=2\\times 2\\times 9=2\\times 2\\times 3\\times 3$.', '$36=2^{2}\\times 3^{2}$.'],
    choices: [
      right('2^2*3^2', '2^{2}\\times 3^{2}'),
      wrong('2*18', '2\\times 18', 'concept', '곱으로만 나누고 소인수까지 나누지 않았습니다.'),
      wrong('4*9', '4\\times 9', 'concept', '합성수를 그대로 두었습니다.'),
      wrong('2^2*9', '2^{2}\\times 9', 'slip', '$9$를 소인수분해하지 않았습니다.'),
      wrong('6^2', '6^{2}', 'concept', '$6$은 소수가 아닙니다.'),
    ],
  },
  {
    id: 'm1a-f2',
    unit: 'm1-factor',
    level: 'low',
    terms: E,
    kind: 'short',
    concept: '최대공약수',
    prompt: '$24$와 $36$의 최대공약수를 구하시오.',
    answer: '12',
    accept: ['12'],
    check: `(() => { const gcd = (a, b) => (b ? gcd(b, a % b) : a); return String(gcd(24, 36)) })()`,
    solution: ['$24=2^{3}\\times 3$, $36=2^{2}\\times 3^{2}$.', '공통인 $2^{2}\\times 3=12$가 최대공약수입니다.'],
  },
  {
    id: 'm1a-f3',
    unit: 'm1-factor',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '세 수의 최소공배수',
    prompt: '$12$, $18$, $24$의 최소공배수를 구하시오.',
    answer: '72',
    check: `(() => {
      const gcd = (a, b) => (b ? gcd(b, a % b) : a)
      const lcm = (a, b) => (a / gcd(a, b)) * b
      return String(lcm(lcm(12, 18), 24))
    })()`,
    solution: ['$12=2^{2}\\times 3$, $18=2\\times 3^{2}$, $24=2^{3}\\times 3$.', '지수가 가장 큰 것만 모아 $2^{3}\\times 3^{2}=72$입니다.'],
    choices: [
      right('72', '72'),
      wrong('6', '6', 'concept', '최소공배수가 아니라 최대공약수를 구했습니다.'),
      wrong('36', '36', 'slip', '$12$와 $18$의 최소공배수에서 멈췄습니다.'),
      wrong('216', '216', 'concept', '세 수를 모두 곱하는 쪽으로 계산했습니다.'),
      wrong('48', '48', 'slip', '$16$과 $24$의 최소공배수를 구했습니다.'),
    ],
  },
  {
    id: 'm1a-f4',
    unit: 'm1-factor',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '소인수분해로 최소공배수',
    prompt: '$2^{3}\\times 3^{2}\\times 5$와 $2^{2}\\times 3\\times 7$의 최소공배수를 구하시오.',
    answer: '2520',
    accept: ['2520', '2^3*3^2*5*7'],
    check: `(() => {
      const a = 2 ** 3 * 3 ** 2 * 5
      const b = 2 ** 2 * 3 * 7
      const gcd = (x, y) => (y ? gcd(y, x % y) : x)
      return String((a / gcd(a, b)) * b)
    })()`,
    solution: ['공통이 아닌 소수 $7$까지 모두 넣습니다.', '$2^{3}\\times 3^{2}\\times 5\\times 7=2520$.'],
  },
  {
    id: 'm1a-r1',
    unit: 'm1-int',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '정수의 덧셈과 뺄셈',
    prompt: '$(-15)+8-(-4)$ 를 계산하시오.',
    answer: '-3',
    check: 'String(-15 + 8 - -4)',
    solution: ['빼기 음수는 더하기입니다. $(-15)+8+4$.', '$-15+12=-3$.'],
    choices: [
      right('-3', '-3'),
      wrong('3', '3', 'slip', '결과의 부호를 반대로 적었습니다.'),
      wrong('-27', '-27', 'concept', '음수 빼기를 모두 빼기로 계산했습니다.'),
      wrong('-7', '-7', 'slip', '마지막 $+4$를 더하지 않았습니다.'),
      wrong('11', '11', 'concept', '$-15$의 부호를 빼고 $15-8+4$로 계산했습니다.'),
    ],
  },
  {
    id: 'm1a-r2',
    unit: 'm1-int',
    level: 'mid',
    terms: EM,
    kind: 'choice',
    concept: '유리수의 곱셈과 덧셈',
    prompt: '$\\left(-\\dfrac{2}{3}\\right)\\times\\left(-\\dfrac{9}{4}\\right)+\\left(-\\dfrac{1}{2}\\right)$ 을 계산하시오.',
    answer: '1',
    check: 'F(-2,3).mul(F(-9,4)).add(F(-1,2)).toString()',
    solution: ['곱은 양수 $\\dfrac{3}{2}$입니다.', '$\\dfrac{3}{2}-\\dfrac{1}{2}=1$.'],
    choices: [
      right('1', '1'),
      wrong('-1', '-1', 'concept', '음수 곱하기 음수를 음수로 두었습니다.'),
      wrong('3/2', '\\dfrac{3}{2}', 'slip', '곱셈만 하고 마지막 항을 더하지 않았습니다.'),
      wrong('-2', '-2', 'concept', '곱의 부호와 마지막 항을 함께 잘못 처리했습니다.'),
      wrong('2', '2', 'slip', '마지막에 $\\dfrac{1}{2}$을 빼지 않고 더했습니다.'),
    ],
  },
  {
    id: 'm1a-r3',
    unit: 'm1-int',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '유리수의 나눗셈과 뺄셈',
    prompt: '$(-12)\\div\\left(-\\dfrac{3}{4}\\right)-7$ 을 계산하시오.',
    answer: '9',
    accept: ['9'],
    check: 'F(-12).div(F(-3,4)).sub(7).toString()',
    solution: ['$(-12)\\times\\left(-\\dfrac{4}{3}\\right)=16$.', '$16-7=9$.'],
  },
  {
    id: 'm1a-r4',
    unit: 'm1-int',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '절댓값의 합과 차',
    prompt: '$\\left|-\\dfrac{7}{2}\\right|+|3|-\\left|-\\dfrac{1}{2}\\right|$ 을 계산하시오.',
    answer: '6',
    check: 'F(-7,2).abs().add(3).sub(F(-1,2).abs()).toString()',
    solution: ['$\\dfrac{7}{2}+3-\\dfrac{1}{2}$.', '$3+3=6$.'],
    choices: [
      right('6', '6'),
      wrong('3', '3', 'slip', '가운데 $|3|$을 더하지 않았습니다.'),
      wrong('4', '4', 'concept', '$\\dfrac{7}{2}$을 $3$으로 어림해 계산했습니다.'),
      wrong('5', '5', 'slip', '$\\dfrac{1}{2}$을 $1.5$처럼 빼는 계산을 했습니다.'),
      wrong('7', '7', 'concept', '마지막 뺄셈까지 절댓값을 더했습니다.'),
    ],
  },
  {
    id: 'm1a-r5',
    unit: 'm1-int',
    level: 'high',
    terms: EM,
    kind: 'choice',
    concept: '분수 사칙의 계산 순서와 부호',
    prompt: '$-2\\times\\left(\\dfrac{1}{4}-\\dfrac{3}{2}\\right)\\div\\left(-\\dfrac{1}{5}\\right)$ 을 계산하시오.',
    answer: '-25/2',
    check: 'F(-2).mul(F(1,4).sub(F(3,2))).div(F(-1,5)).toString()',
    solution: ['괄호 안은 $\\dfrac{1}{4}-\\dfrac{6}{4}=-\\dfrac{5}{4}$입니다.', '$-2\\times\\left(-\\dfrac{5}{4}\\right)=\\dfrac{5}{2}$이고, $\\dfrac{5}{2}\\div\\left(-\\dfrac{1}{5}\\right)=-\\dfrac{25}{2}$입니다.'],
    choices: [
      right('-25/2', '-\\dfrac{25}{2}'),
      wrong('25/2', '\\dfrac{25}{2}', 'slip', '마지막 나눗셈의 음수를 빠뜨렸습니다.'),
      wrong('5/2', '\\dfrac{5}{2}', 'slip', '나눗셈 직전의 값에서 멈췄습니다.'),
      wrong('-5/2', '-\\dfrac{5}{2}', 'concept', '역수를 곱하지 않고 $-5$로 나누었습니다.'),
      wrong('-5/4', '-\\dfrac{5}{4}', 'concept', '괄호만 계산하고 앞의 곱과 나눗셈을 하지 않았습니다.'),
    ],
  },
  {
    id: 'm1a-r6',
    unit: 'm1-int',
    level: 'high',
    terms: E,
    kind: 'short',
    concept: '절댓값 방정식',
    prompt: '어떤 수에 $-\\dfrac{3}{4}$를 더했더니 절댓값이 $\\dfrac{1}{2}$이 되었습니다. 가능한 수를 모두 구하고, 작은 수부터 쉼표로 구분하여 기약분수로 쓰시오.',
    answer: '1/4, 5/4',
    accept: ['1/4, 5/4'],
    check: `(() => {
      const small = F(-1,2).add(F(3,4))
      const large = F(1,2).add(F(3,4))
      if (small.toString() !== '1/4' || large.toString() !== '5/4') throw new Error(small + ' ' + large)
      return '1/4, 5/4'
    })()`,
    solution: ['$x-\\dfrac{3}{4}=\\dfrac{1}{2}$ 또는 $x-\\dfrac{3}{4}=-\\dfrac{1}{2}$입니다.', '$x=\\dfrac{5}{4}$ 또는 $x=\\dfrac{1}{4}$입니다.'],
  },
  {
    id: 'm1a-e1',
    unit: 'm1-expr',
    level: 'low',
    terms: ML,
    kind: 'choice',
    concept: '일차식의 값',
    prompt: '$x=-2$일 때 $3x+5$의 값을 구하시오.',
    answer: '-1',
    check: 'String(3 * -2 + 5)',
    solution: ['$3\\times(-2)=-6$.', '$-6+5=-1$.'],
    choices: [
      right('-1', '-1'),
      wrong('11', '11', 'concept', '$x$의 부호를 양수로 두고 대입했습니다.'),
      wrong('1', '1', 'slip', '$6-5$로 부호를 바꿔 계산했습니다.'),
      wrong('-11', '-11', 'slip', '상수항까지 뺐습니다.'),
      wrong('7', '7', 'concept', '문자에 숫자를 더하기만 했습니다.'),
    ],
  },
  {
    id: 'm1a-e2',
    unit: 'm1-expr',
    level: 'mid',
    terms: ML,
    kind: 'choice',
    concept: '일차식의 덧셈과 뺄셈',
    prompt: '$2(x-3)-3(x+1)$ 을 간단히 하시오.',
    answer: '-x-9',
    check: `(() => {
      const f = (x) => 2 * (x - 3) - 3 * (x + 1)
      const g = (x) => -x - 9
      if (f(0) !== g(0) || f(1) !== g(1) || f(-4) !== g(-4)) throw new Error('expr')
      return '-x-9'
    })()`,
    solution: ['$2x-6-3x-3$.', '동류항을 모으면 $-x-9$입니다.'],
    choices: [
      right('-x-9', '-x-9'),
      wrong('-x-3', '-x-3', 'concept', '괄호 앞의 음수를 상수항에는 곱하지 않았습니다.'),
      wrong('5x-3', '5x-3', 'concept', '빼는 괄호를 더하는 괄호로 풀었습니다.'),
      wrong('-x+3', '-x+3', 'slip', '상수항의 부호를 반대로 모았습니다.'),
      wrong('x-9', 'x-9', 'slip', '$2x-3x$를 $x$로 계산했습니다.'),
    ],
  },
  {
    id: 'm1a-l1',
    unit: 'm1-eq',
    level: 'mid',
    terms: ML,
    kind: 'short',
    concept: '괄호가 있는 일차방정식',
    prompt: '방정식 $3(x-2)=2x+5$ 의 해를 구하시오.',
    answer: '11',
    accept: ['11', 'x=11'],
    check: `(() => { const x = 11; if (3 * (x - 2) !== 2 * x + 5) throw new Error('eq'); return '11' })()`,
    solution: ['$3x-6=2x+5$.', '$x=11$. $3(9)=27$, $22+5=27$로 맞습니다.'],
  },
  {
    id: 'm1a-l2',
    unit: 'm1-eq',
    level: 'high',
    terms: ML,
    kind: 'short',
    concept: '연속하는 홀수와 일차방정식',
    prompt: '연속하는 세 홀수 중 가장 큰 수가, 가장 작은 수의 $2$배보다 $3$만큼 작습니다. 가운데 수를 구하시오.',
    answer: '9',
    accept: ['9'],
    check: `(() => {
      const n = 4 + 3
      if (n + 4 !== 2 * n - 3 || n % 2 === 0) throw new Error('odds')
      return String(n + 2)
    })()`,
    solution: ['가장 작은 수를 $n$이라 하면 세 수는 $n$, $n+2$, $n+4$입니다.', '$n+4=2n-3$에서 $n=7$이므로 가운데 수는 $9$입니다. $7,9,11$이고 $2\\times 7-3=11$입니다.'],
  },
  {
    id: 'm1a-c1',
    unit: 'm1-graph',
    level: 'mid',
    terms: ML,
    kind: 'choice',
    concept: '정비례 식과 함숫값',
    prompt: '정비례 $y=ax$의 그래프가 점 $(2,-6)$을 지날 때, $x=-1$에서의 $y$ 값을 구하시오.',
    answer: '3',
    check: 'String((-6 / 2) * -1)',
    solution: ['$a=-6\\div 2=-3$이므로 $y=-3x$입니다.', '$x=-1$이면 $y=3$입니다.'],
    choices: [
      right('3', '3'),
      wrong('-3', '-3', 'reading', '기울기 $a$를 답으로 적었습니다.'),
      wrong('6', '6', 'slip', '부호를 반대로 계산했습니다.'),
      wrong('-6', '-6', 'reading', '주어진 점의 $y$좌표를 그대로 적었습니다.'),
      wrong('-1/3', '-\\dfrac{1}{3}', 'concept', '$y/x$가 아니라 $x/y$를 기울기로 두었습니다.'),
    ],
  },
  {
    id: 'm1a-c2',
    unit: 'm1-graph',
    level: 'mid',
    terms: M,
    kind: 'short',
    concept: '반비례 식과 함숫값',
    prompt: '반비례 $y=\\dfrac{a}{x}$의 그래프가 점 $(-3,4)$를 지날 때, $x=6$에서의 $y$ 값을 구하시오.',
    answer: '-2',
    accept: ['-2'],
    check: `(() => { const a = -3 * 4; if (a !== -12) throw new Error('a'); return String(a / 6) })()`,
    solution: ['$a=(-3)\\times 4=-12$이므로 $y=-\\dfrac{12}{x}$입니다.', '$x=6$이면 $y=-2$입니다.'],
  },
  {
    id: 'm1a-s1',
    unit: 'm1-geo',
    level: 'mid',
    terms: L,
    kind: 'choice',
    concept: '다각형의 내각의 합',
    prompt: '육각형의 내각의 합은 몇 도인지 구하시오.',
    answer: '720',
    check: 'String((6 - 2) * 180)',
    solution: ['$n$각형의 내각의 합은 $(n-2)\\times 180^{\\circ}$입니다.', '$(6-2)\\times 180=720$.'],
    choices: [
      right('720', '720'),
      wrong('1080', '1080', 'concept', '변의 수에 $180^{\\circ}$를 그대로 곱했습니다.'),
      wrong('540', '540', 'slip', '오각형의 내각의 합을 구했습니다.'),
      wrong('360', '360', 'concept', '외각의 합과 내각의 합을 바꾸었습니다.'),
      wrong('900', '900', 'slip', '한 내각을 $150^{\\circ}$로 두고 여섯 배를 했습니다.'),
    ],
  },
  {
    id: 'm1a-s2',
    unit: 'm1-geo',
    level: 'high',
    terms: L,
    kind: 'short',
    concept: '정다각형의 외각과 내각',
    prompt: '한 외각의 크기가 $24^{\\circ}$인 정다각형의 한 내각의 크기를 구하시오.',
    answer: '156',
    accept: ['156'],
    check: `(() => {
      const n = 360 / 24
      const interior = ((n - 2) * 180) / n
      if (n !== 15 || interior !== 180 - 24) throw new Error(String(interior))
      return String(interior)
    })()`,
    solution: ['변의 개수는 $360\\div 24=15$입니다.', '한 내각은 $180^{\\circ}-24^{\\circ}=156^{\\circ}$입니다.'],
  },
  {
    id: 'm1a-t1',
    unit: 'm1-stat',
    level: 'mid',
    terms: L,
    kind: 'short',
    concept: '평균과 중앙값',
    prompt: '자료 $4,6,6,9,11$에서 평균과 중앙값의 차를 기약분수로 구하시오.',
    answer: '6/5',
    accept: ['6/5'],
    check: 'F(4 + 6 + 6 + 9 + 11, 5).sub(6).toString()',
    solution: ['평균은 $\\dfrac{36}{5}$, 중앙값은 $6$입니다.', '차는 $\\dfrac{36}{5}-6=\\dfrac{6}{5}$입니다.'],
  },
])
