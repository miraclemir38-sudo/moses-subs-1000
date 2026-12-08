import { defineItems, terms } from '../items.js'

const E = terms('E')
const M = terms('M')
const L = terms('L')
const EM = terms('EM')
const ML = terms('ML')
const EML = terms('EML')
const right = (value, tex) => [value, tex, '', '']
const wrong = (value, tex, kind, why) => [value, tex, kind, why]

export const m2a = defineItems('m2', 'A', [
  {
    id: 'm2a-p1',
    unit: 'p2-int',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '유리수의 곱셈과 덧셈',
    prompt: '$\\left(-\\dfrac{3}{4}\\right)\\times 8+2$ 를 계산하시오.',
    answer: '-4',
    check: 'F(-3,4).mul(8).add(2).toString()',
    solution: ['$\\left(-\\dfrac{3}{4}\\right)\\times 8=-6$.', '$-6+2=-4$.'],
    choices: [
      right('-4', '-4'),
      wrong('4', '4', 'slip', '곱의 부호를 반대로 적었습니다.'),
      wrong('-8', '-8', 'slip', '마지막에 $2$를 빼 버렸습니다.'),
      wrong('-6', '-6', 'slip', '곱셈만 하고 덧셈을 하지 않았습니다.'),
      wrong('8', '8', 'concept', '분수의 부호를 무시하고 더했습니다.'),
    ],
  },
  {
    id: 'm2a-p2',
    unit: 'p2-expr',
    level: 'mid',
    terms: EML,
    kind: 'short',
    concept: '일차식을 간단히 한 뒤의 값',
    prompt: '$2(x-4)-(x-3)$ 을 간단히 한 뒤 $x=-1$일 때의 값을 구하시오.',
    answer: '-6',
    accept: ['-6'],
    check: `(() => {
      const f = (x) => 2 * (x - 4) - (x - 3)
      const g = (x) => x - 5
      if (f(0) !== g(0) || f(2) !== g(2)) throw new Error('simp')
      return String(f(-1))
    })()`,
    solution: ['$2x-8-x+3=x-5$.', '$x=-1$이면 $-6$입니다.'],
  },
  {
    id: 'm2a-p3',
    unit: 'p2-eq',
    level: 'mid',
    terms: EML,
    kind: 'choice',
    concept: '분수가 든 일차방정식',
    prompt: '방정식 $\\dfrac{x+3}{2}=x-1$ 의 해를 구하시오.',
    answer: '5',
    check: `(() => { const x = 5; if (F(x + 3, 2).toString() !== String(x - 1)) throw new Error('eq'); return '5' })()`,
    solution: ['양변에 $2$를 곱하면 $x+3=2x-2$.', '$x=5$이고, 좌우 모두 $4$입니다.'],
    choices: [
      right('5', '5'),
      wrong('4', '4', 'concept', '우변의 $-1$에 $2$를 곱하지 않았습니다.'),
      wrong('-7', '-7', 'concept', '좌변에만 $2$를 곱했습니다.'),
      wrong('-5', '-5', 'slip', '이항한 부호를 반대로 적었습니다.'),
      wrong('1', '1', 'slip', '$x=1$을 대입한 좌변만 보고 답을 정했습니다.'),
    ],
  },
  {
    id: 'm2a-p4',
    unit: 'p2-graph',
    level: 'high',
    terms: EML,
    kind: 'short',
    concept: '정비례와 반비례의 함숫값',
    prompt: '반비례 $y=\\dfrac{a}{x}$의 그래프는 점 $(-2,6)$을, 정비례 $y=bx$의 그래프는 점 $(3,-6)$을 지납니다. $x=-4$일 때 두 $y$ 값의 합을 구하시오.',
    answer: '11',
    accept: ['11'],
    check: `(() => {
      const a = -2 * 6
      const b = -6 / 3
      if (a !== -12 || b !== -2) throw new Error('ab')
      return String(a / -4 + b * -4)
    })()`,
    solution: ['$a=-12$, $b=-2$입니다.', '$x=-4$이면 반비례는 $3$, 정비례는 $8$이므로 합은 $11$입니다.'],
  },
  {
    id: 'm2a-p5',
    unit: 'p2-geo',
    level: 'high',
    terms: EML,
    kind: 'choice',
    concept: '정다각형의 한 내각',
    prompt: '정팔각형의 한 내각의 크기를 구하시오.',
    answer: '135',
    check: 'String(((8 - 2) * 180) / 8)',
    solution: ['한 외각은 $360^{\\circ}\\div 8=45^{\\circ}$입니다.', '한 내각은 $180^{\\circ}-45^{\\circ}=135^{\\circ}$입니다.'],
    choices: [
      right('135', '135'),
      wrong('1080', '1080', 'concept', '내각의 합을 한 내각으로 적었습니다.'),
      wrong('45', '45', 'concept', '외각을 내각으로 적었습니다.'),
      wrong('120', '120', 'slip', '정육각형의 한 내각을 구했습니다.'),
      wrong('150', '150', 'slip', '정십이각형의 한 내각을 구했습니다.'),
    ],
  },
  {
    id: 'm2a-r1',
    unit: 'm2-rep',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '순환소수를 분수로',
    prompt: '$0.\\dot{6}$ 을 기약분수로 나타낸 것은?',
    answer: '2/3',
    check: 'F(6,9).toString()',
    solution: ['$0.\\dot{6}=\\dfrac{6}{9}$.', '약분하면 $\\dfrac{2}{3}$입니다.'],
    choices: [
      right('2/3', '\\dfrac{2}{3}'),
      wrong('3/5', '\\dfrac{3}{5}', 'concept', '순환소수를 유한소수 $0.6$으로 보았습니다.'),
      wrong('6/10', '\\dfrac{6}{10}', 'concept', '소수 한 자리를 분모 $10$으로 고쳤습니다.'),
      wrong('1/6', '\\dfrac{1}{6}', 'slip', '분자와 분모를 뒤집었습니다.'),
      wrong('6/100', '\\dfrac{6}{100}', 'slip', '순환마디를 소수 둘째 자리로 보았습니다.'),
    ],
  },
  {
    id: 'm2a-r2',
    unit: 'm2-rep',
    level: 'low',
    terms: E,
    kind: 'short',
    concept: '한 자리 순환소수',
    prompt: '$0.\\dot{1}$ 을 기약분수로 나타내시오.',
    answer: '1/9',
    accept: ['1/9'],
    check: 'F(1,9).toString()',
    solution: ['한 자리 순환소수는 분모가 $9$입니다.', '$0.\\dot{1}=\\dfrac{1}{9}$.'],
  },
  {
    id: 'm2a-r3',
    unit: 'm2-rep',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '두 자리 순환소수',
    prompt: '$0.\\dot{1}\\dot{2}$ 를 기약분수로 나타낸 것은?',
    answer: '4/33',
    check: 'F(12,99).toString()',
    solution: ['$0.\\dot{1}\\dot{2}=\\dfrac{12}{99}$.', '약분하면 $\\dfrac{4}{33}$입니다.'],
    choices: [
      right('4/33', '\\dfrac{4}{33}'),
      wrong('12/100', '\\dfrac{12}{100}', 'concept', '순환소수를 유한소수로 보았습니다.'),
      wrong('12/90', '\\dfrac{12}{90}', 'concept', '한 자리 순환소수처럼 분모를 $9$만 사용했습니다.'),
      wrong('2/15', '\\dfrac{2}{15}', 'slip', '분자를 $12$가 아니라 $6$으로 두고 약분했습니다.'),
      wrong('1/8', '\\dfrac{1}{8}', 'concept', '$0.125$와 순환소수를 바꾸었습니다.'),
    ],
  },
  {
    id: 'm2a-r4',
    unit: 'm2-rep',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '순환소수의 덧셈',
    prompt: '$0.\\dot{2}+0.\\dot{4}$ 를 기약분수로 나타내시오.',
    answer: '2/3',
    accept: ['2/3'],
    check: 'F(2,9).add(F(4,9)).toString()',
    solution: ['$\\dfrac{2}{9}+\\dfrac{4}{9}=\\dfrac{6}{9}$.', '약분하면 $\\dfrac{2}{3}$입니다.'],
  },
  {
    id: 'm2a-e1',
    unit: 'm2-poly',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '지수법칙',
    prompt: '$2^{3}\\times 2^{4}$ 을 지수 형태로 간단히 한 것은?',
    answer: '2^7',
    check: `(() => { if (2 ** 3 * 2 ** 4 !== 2 ** 7) throw new Error('pow'); return '2^7' })()`,
    solution: ['밑이 같으면 곱셈에서 지수를 더합니다.', '$2^{3+4}=2^{7}$.'],
    choices: [
      right('2^7', '2^{7}'),
      wrong('2^12', '2^{12}', 'concept', '지수를 곱했습니다.'),
      wrong('4^7', '4^{7}', 'concept', '밑까지 더했습니다.'),
      wrong('2^1', '2^{1}', 'slip', '지수를 뺐습니다.'),
      wrong('4^12', '4^{12}', 'concept', '밑을 더하고 지수를 곱했습니다.'),
    ],
  },
  {
    id: 'm2a-e2',
    unit: 'm2-poly',
    level: 'mid',
    terms: EM,
    kind: 'choice',
    concept: '단항식의 나눗셈',
    prompt: '$8a^{3}b^{2}\\div 2ab$ 를 간단히 한 것은?',
    answer: '4a^2b',
    check: `(() => {
      if (8 / 2 !== 4 || 3 - 1 !== 2 || 2 - 1 !== 1) throw new Error('monomial')
      return '4a^2b'
    })()`,
    solution: ['계수는 $8\\div 2=4$입니다.', '지수는 $a$는 $2$, $b$는 $1$이므로 $4a^{2}b$입니다.'],
    choices: [
      right('4a^2b', '4a^{2}b'),
      wrong('4a^3b^2', '4a^{3}b^{2}', 'concept', '나눗셈인데 지수를 빼지 않았습니다.'),
      wrong('6a^2b', '6a^{2}b', 'slip', '계수를 빼기로 계산했습니다.'),
      wrong('4a^4b^3', '4a^{4}b^{3}', 'concept', '나눗셈인데 지수를 더했습니다.'),
      wrong('4ab', '4ab', 'slip', '문자의 지수를 모두 $1$로 만들었습니다.'),
    ],
  },
  {
    id: 'm2a-e3',
    unit: 'm2-poly',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '단항식과 다항식의 곱',
    prompt: '$3x(x-2y)-x(2x+y)$ 를 전개하여 간단히 하시오.',
    answer: 'x^2-7xy',
    accept: ['x^2-7xy'],
    check: `(() => {
      const f = (x, y) => 3 * x * (x - 2 * y) - x * (2 * x + y)
      const g = (x, y) => x * x - 7 * x * y
      if (f(2, 1) !== g(2, 1) || f(1, -1) !== g(1, -1)) throw new Error('poly')
      return 'x^2-7xy'
    })()`,
    solution: ['$3x^{2}-6xy-2x^{2}-xy$.', '동류항을 모으면 $x^{2}-7xy$입니다.'],
  },
  {
    id: 'm2a-e4',
    unit: 'm2-poly',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '거듭제곱과 나눗셈',
    prompt: '$(2x^{2})^{3}\\div 4x^{2}$ 을 간단히 한 것은?',
    answer: '2x^4',
    check: `(() => {
      const f = (x) => (2 * x * x) ** 3 / (4 * x * x)
      const g = (x) => 2 * x ** 4
      if (f(2) !== g(2)) throw new Error(f(2))
      return '2x^4'
    })()`,
    solution: ['$(2x^{2})^{3}=8x^{6}$.', '$8x^{6}\\div 4x^{2}=2x^{4}$.'],
    choices: [
      right('2x^4', '2x^{4}'),
      wrong('2x^6', '2x^{6}', 'slip', '나눗셈에서 $x$의 지수를 빼지 않았습니다.'),
      wrong('8x^4', '8x^{4}', 'slip', '계수 $8$을 $4$로 나누지 않았습니다.'),
      wrong('2x^2', '2x^{2}', 'concept', '거듭제곱의 지수를 곱하지 않았습니다.'),
      wrong('4x^4', '4x^{4}', 'slip', '계수를 $2\\times 4$로 계산했습니다.'),
    ],
  },
  {
    id: 'm2a-e5',
    unit: 'm2-poly',
    level: 'high',
    terms: EM,
    kind: 'choice',
    concept: '지수법칙을 왼쪽부터 적용',
    prompt: '$8a^{2}b^{3}\\div 2ab\\times 3a^{2}b\\div 6a$ 를 간단히 한 것은?',
    answer: '2a^2b^3',
    check: `(() => {
      const f = (a, b) => (((8 * a * a * b ** 3) / (2 * a * b)) * (3 * a * a * b)) / (6 * a)
      const g = (a, b) => 2 * a * a * b ** 3
      if (f(2, 1) !== g(2, 1)) throw new Error(String(f(2, 1)))
      return '2a^2b^3'
    })()`,
    solution: ['계수는 $8\\div 2\\times 3\\div 6=2$입니다.', '$a$의 지수는 $2-1+2-1=2$, $b$의 지수는 $3-1+1=3$이므로 $2a^{2}b^{3}$입니다.'],
    choices: [
      right('2a^2b^3', '2a^{2}b^{3}'),
      wrong('4a^2b^3', '4a^{2}b^{3}', 'slip', '마지막 $\\div 6a$의 계수를 나누지 않았습니다.'),
      wrong('2a^3b^2', '2a^{3}b^{2}', 'slip', '$a$와 $b$의 지수를 바꾸었습니다.'),
      wrong('a^2b^3', 'a^{2}b^{3}', 'slip', '계수를 $1$로 만들었습니다.'),
      wrong('2a^4b^4', '2a^{4}b^{4}', 'concept', '나눗셈의 지수도 모두 더했습니다.'),
    ],
  },
  {
    id: 'm2a-e6',
    unit: 'm2-poly',
    level: 'high',
    terms: E,
    kind: 'short',
    concept: '거듭제곱, 나눗셈, 동류항',
    prompt: '$(4x^{2}y)^{2}\\div(2xy)\\times x-6x^{3}y$ 를 간단히 하시오.',
    answer: '8x^4y-6x^3y',
    accept: ['8x^4y-6x^3y'],
    check: `(() => {
      const f = (x, y) => (((4 * x * x * y) ** 2) / (2 * x * y)) * x - 6 * x ** 3 * y
      const g = (x, y) => 8 * x ** 4 * y - 6 * x ** 3 * y
      if (f(2, 3) !== g(2, 3)) throw new Error(String(f(2, 3)))
      return '8x^4y-6x^3y'
    })()`,
    solution: ['$(4x^{2}y)^{2}\\div(2xy)\\times x=8x^{4}y$.', '따라서 $8x^{4}y-6x^{3}y$입니다.'],
  },
  {
    id: 'm2a-q1',
    unit: 'm2-ineq',
    level: 'low',
    terms: ML,
    kind: 'choice',
    concept: '일차부등식',
    prompt: '부등식 $2x-1<5$ 의 해를 구하시오.',
    answer: 'x<3',
    check: `(() => { if (!(2 * 2 - 1 < 5) || 2 * 3 - 1 < 5) throw new Error('bound'); return 'x<3' })()`,
    solution: ['$2x<6$.', '$x<3$. $x=3$은 등식이 되어 해에 들어가지 않습니다.'],
    choices: [
      right('x<3', 'x<3'),
      wrong('x>3', 'x>3', 'concept', '부등식의 방향을 반대로 적었습니다.'),
      wrong('x<4', 'x<4', 'slip', '상수 $1$을 빼지 않고 $2x<8$로 계산했습니다.'),
      wrong('x<2', 'x<2', 'slip', '$5-1$을 $2$로 나눈 뒤 방향을 혼동했습니다.'),
      wrong('x>2', 'x>2', 'concept', '우변만 보고 해의 방향을 정했습니다.'),
    ],
  },
  {
    id: 'm2a-q2',
    unit: 'm2-ineq',
    level: 'mid',
    terms: ML,
    kind: 'short',
    concept: '음수를 나눌 때 부등식의 방향',
    prompt: '부등식 $-3x+2\\geq 11$ 의 해를 구하시오.',
    answer: 'x<=-3',
    accept: ['x<=-3', 'x≤-3'],
    check: `(() => {
      const edge = -3
      if (-3 * edge + 2 !== 11) throw new Error('edge')
      if (!(-3 * -4 + 2 >= 11) || -3 * -2 + 2 >= 11) throw new Error('side')
      return 'x<=-3'
    })()`,
    solution: ['$-3x\\geq 9$.', '음수로 나누므로 방향이 바뀌어 $x\\leq -3$입니다.'],
  },
  {
    id: 'm2a-s1',
    unit: 'm2-sys',
    level: 'mid',
    terms: ML,
    kind: 'short',
    concept: '연립일차방정식',
    prompt: '연립방정식 $x+y=8$, $x-y=2$ 의 해를 $x$, $y$의 순서로 구하시오.',
    answer: 'x=5, y=3',
    accept: ['x=5, y=3', '5, 3'],
    check: `(() => { const x = 5, y = 3; if (x + y !== 8 || x - y !== 2) throw new Error('sys'); return 'x=5, y=3' })()`,
    solution: ['두 식을 더하면 $2x=10$이므로 $x=5$.', '$y=3$이고, 두 식 모두 성립합니다.'],
  },
  {
    id: 'm2a-s2',
    unit: 'm2-sys',
    level: 'high',
    terms: ML,
    kind: 'short',
    concept: '계수를 맞추는 연립방정식',
    prompt: '연립방정식 $3x+2y=8$, $2x+3y=7$ 의 해를 $x$, $y$의 순서로 구하시오.',
    answer: 'x=2, y=1',
    accept: ['x=2, y=1', '2, 1'],
    check: `(() => { const x = 2, y = 1; if (3 * x + 2 * y !== 8 || 2 * x + 3 * y !== 7) throw new Error('sys'); return 'x=2, y=1' })()`,
    solution: ['$y$의 계수를 맞추면 $9x+6y=24$, $4x+6y=14$입니다.', '빼면 $5x=10$이므로 $x=2$, $y=1$입니다.'],
  },
  {
    id: 'm2a-f1',
    unit: 'm2-fn',
    level: 'mid',
    terms: ML,
    kind: 'choice',
    concept: '두 점으로 일차함수의 함숫값',
    prompt: '두 점 $(0,-2)$, $(3,4)$를 지나는 일차함수에서 $x=1$일 때의 $y$ 값을 구하시오.',
    answer: '0',
    check: `(() => { const slope = (4 - -2) / 3; if (slope !== 2) throw new Error('slope'); return String(slope * 1 - 2) })()`,
    solution: ['기울기는 $\\dfrac{4-(-2)}{3}=2$이므로 $y=2x-2$입니다.', '$x=1$이면 $y=0$입니다.'],
    choices: [
      right('0', '0'),
      wrong('2', '2', 'reading', '기울기를 함숫값으로 적었습니다.'),
      wrong('-2', '-2', 'reading', '$y$절편만 적었습니다.'),
      wrong('4', '4', 'slip', '둘째 점의 $y$좌표를 그대로 적었습니다.'),
      wrong('1', '1', 'slip', '묻는 $x$값을 그대로 적었습니다.'),
    ],
  },
  {
    id: 'm2a-f2',
    unit: 'm2-fn',
    level: 'mid',
    terms: M,
    kind: 'short',
    concept: '두 일차함수의 교점',
    prompt: '두 일차함수 $y=-2x+5$, $y=x-1$의 그래프가 만나는 점의 $x$좌표를 구하시오.',
    answer: '2',
    accept: ['2'],
    check: `(() => { const x = 2; if (-2 * x + 5 !== x - 1) throw new Error('cross'); return '2' })()`,
    solution: ['$-2x+5=x-1$에서 $3x=6$.', '$x=2$이고, 그때 $y=1$입니다.'],
  },
  {
    id: 'm2a-m1',
    unit: 'm2-sim',
    level: 'mid',
    terms: L,
    kind: 'choice',
    concept: '닮음비로 길이 구하기',
    prompt: '두 삼각형의 닮음비가 $2:3$입니다. 작은 삼각형의 한 변이 $8\\,\\mathrm{cm}$일 때, 대응하는 큰 삼각형의 변은 몇 $\\mathrm{cm}$인지 구하시오.',
    answer: '12',
    check: 'F(8).mul(F(3,2)).toString()',
    solution: ['작은 쪽이 비의 앞입니다.', '$8\\times\\dfrac{3}{2}=12$.'],
    choices: [
      right('12', '12'),
      wrong('16/3', '\\dfrac{16}{3}', 'concept', '닮음비를 뒤집었습니다.'),
      wrong('10', '10', 'slip', '비의 차를 변의 길이에 더했습니다.'),
      wrong('24', '24', 'concept', '비의 뒷수만 곱했습니다.'),
      wrong('6', '6', 'slip', '$8$에서 $2$를 뺐습니다.'),
    ],
  },
  {
    id: 'm2a-m2',
    unit: 'm2-sim',
    level: 'high',
    terms: L,
    kind: 'short',
    concept: '닮음비와 넓이비',
    prompt: '두 삼각형의 닮음비가 $3:5$이고 작은 삼각형의 넓이가 $18$일 때, 큰 삼각형의 넓이를 구하시오.',
    answer: '50',
    accept: ['50'],
    check: 'F(18).mul(F(5,3)).mul(F(5,3)).toString()',
    solution: ['넓이비는 닮음비의 제곱이므로 $9:25$입니다.', '$18\\times\\dfrac{25}{9}=50$입니다.'],
  },
  {
    id: 'm2a-b1',
    unit: 'm2-prob',
    level: 'mid',
    terms: L,
    kind: 'short',
    concept: '경우의 수로 확률',
    prompt: '$1$부터 $5$까지 적힌 카드가 하나씩 있습니다. 두 장을 동시에 뽑을 때 합이 $6$일 확률을 기약분수로 구하시오.',
    answer: '1/5',
    accept: ['1/5'],
    check: `(() => {
      const pairs = [[1,2],[1,3],[1,4],[1,5],[2,3],[2,4],[2,5],[3,4],[3,5],[4,5]]
      const ok = pairs.filter(([a, b]) => a + b === 6)
      if (pairs.length !== 10 || ok.length !== 2) throw new Error(String(ok.length))
      return F(ok.length, pairs.length).toString()
    })()`,
    solution: ['전체는 $\\dfrac{5\\times 4}{2}=10$가지이고, 합이 $6$인 경우는 $(1,5)$, $(2,4)$의 $2$가지입니다.', '확률은 $\\dfrac{2}{10}=\\dfrac{1}{5}$입니다.'],
  },
])
