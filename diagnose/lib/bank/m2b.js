import { defineItems, terms } from '../items.js'

const E = terms('E')
const M = terms('M')
const EM = terms('EM')
const ML = terms('ML')
const EML = terms('EML')
const L = terms('L')
const right = (value, tex) => [value, tex, '', '']
const wrong = (value, tex, kind, why) => [value, tex, kind, why]

export const m2b = defineItems('m2', 'B', [
  {
    id: 'm2b-p1',
    unit: 'p2-int',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '유리수의 곱셈과 덧셈',
    prompt: '$\\left(-\\dfrac{2}{5}\\right)\\times 10+1$ 을 계산하시오.',
    answer: '-3',
    check: 'F(-2,5).mul(10).add(1).toString()',
    solution: ['$\\left(-\\dfrac{2}{5}\\right)\\times 10=-4$.', '$-4+1=-3$.'],
    choices: [
      right('-3', '-3'),
      wrong('3', '3', 'slip', '곱의 부호를 반대로 적었습니다.'),
      wrong('-5', '-5', 'slip', '마지막에 $1$을 빼 버렸습니다.'),
      wrong('-4', '-4', 'slip', '곱셈만 하고 덧셈을 하지 않았습니다.'),
      wrong('5', '5', 'concept', '분수의 부호를 무시하고 더했습니다.'),
    ],
  },
  {
    id: 'm2b-p2',
    unit: 'p2-expr',
    level: 'mid',
    terms: EML,
    kind: 'short',
    concept: '일차식을 간단히 한 뒤의 값',
    prompt: '$5(x-2)-(3x+1)$ 을 간단히 한 뒤 $x=4$일 때의 값을 구하시오.',
    answer: '-3',
    accept: ['-3'],
    check: `(() => {
      const f = (x) => 5 * (x - 2) - (3 * x + 1)
      const g = (x) => 2 * x - 11
      if (f(0) !== g(0) || f(1) !== g(1)) throw new Error('simp')
      return String(f(4))
    })()`,
    solution: ['$5x-10-3x-1=2x-11$.', '$x=4$이면 $8-11=-3$입니다.'],
  },
  {
    id: 'm2b-p3',
    unit: 'p2-eq',
    level: 'mid',
    terms: EML,
    kind: 'choice',
    concept: '괄호가 있는 일차방정식',
    prompt: '방정식 $4(x-1)=2x+8$ 의 해를 구하시오.',
    answer: '6',
    check: `(() => { const x = 6; if (4 * (x - 1) !== 2 * x + 8) throw new Error('eq'); return '6' })()`,
    solution: ['$4x-4=2x+8$.', '$2x=12$이므로 $x=6$입니다.'],
    choices: [
      right('6', '6'),
      wrong('4', '4', 'slip', '상수항만 이항하고 계수를 나누지 않았습니다.'),
      wrong('2', '2', 'concept', '좌변의 $4$를 분배하지 않았습니다.'),
      wrong('-6', '-6', 'slip', '이항 부호를 반대로 적었습니다.'),
      wrong('12', '12', 'slip', '$2x=12$에서 $x$로 정리하지 않았습니다.'),
    ],
  },
  {
    id: 'm2b-p4',
    unit: 'p2-graph',
    level: 'high',
    terms: EML,
    kind: 'short',
    concept: '정비례와 반비례의 교점',
    prompt: '정비례 $y=3x$와 반비례 $y=\\dfrac{12}{x}$의 그래프가 만납니다. 만나는 점의 $x$좌표 중 양수를 구하시오.',
    answer: '2',
    accept: ['2'],
    check: `(() => { const x = 2; if (3 * x !== 12 / x || x <= 0) throw new Error('cross'); return '2' })()`,
    solution: ['$3x=\\dfrac{12}{x}$에서 $3x^{2}=12$.', '$x^{2}=4$이므로 양수인 $x$는 $2$입니다.'],
  },
  {
    id: 'm2b-p5',
    unit: 'p2-geo',
    level: 'high',
    terms: EML,
    kind: 'choice',
    concept: '정다각형의 한 내각',
    prompt: '정십이각형의 한 내각의 크기를 구하시오.',
    answer: '150',
    check: 'String(((12 - 2) * 180) / 12)',
    solution: ['한 외각은 $360^{\\circ}\\div 12=30^{\\circ}$입니다.', '한 내각은 $180^{\\circ}-30^{\\circ}=150^{\\circ}$입니다.'],
    choices: [
      right('150', '150'),
      wrong('1800', '1800', 'concept', '내각의 합을 한 내각으로 적었습니다.'),
      wrong('30', '30', 'concept', '외각을 내각으로 적었습니다.'),
      wrong('135', '135', 'slip', '정팔각형의 한 내각을 구했습니다.'),
      wrong('120', '120', 'slip', '정육각형의 한 내각을 구했습니다.'),
    ],
  },
  {
    id: 'm2b-r1',
    unit: 'm2-rep',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '순환소수를 분수로',
    prompt: '$0.\\dot{8}$ 을 기약분수로 나타낸 것은?',
    answer: '8/9',
    check: 'F(8,9).toString()',
    solution: ['$0.\\dot{8}=\\dfrac{8}{9}$.', '더 이상 약분되지 않습니다.'],
    choices: [
      right('8/9', '\\dfrac{8}{9}'),
      wrong('4/5', '\\dfrac{4}{5}', 'concept', '순환소수를 유한소수 $0.8$로 보았습니다.'),
      wrong('8/10', '\\dfrac{8}{10}', 'concept', '소수 한 자리를 분모 $10$으로 고쳤습니다.'),
      wrong('1/8', '\\dfrac{1}{8}', 'slip', '분자와 분모를 뒤집었습니다.'),
      wrong('8/99', '\\dfrac{8}{99}', 'slip', '한 자리 순환인데 분모를 $99$로 두었습니다.'),
    ],
  },
  {
    id: 'm2b-r2',
    unit: 'm2-rep',
    level: 'low',
    terms: E,
    kind: 'short',
    concept: '한 자리 순환소수',
    prompt: '$0.\\dot{5}$ 를 기약분수로 나타내시오.',
    answer: '5/9',
    accept: ['5/9'],
    check: 'F(5,9).toString()',
    solution: ['한 자리 순환소수는 분모가 $9$입니다.', '$0.\\dot{5}=\\dfrac{5}{9}$.'],
  },
  {
    id: 'm2b-r3',
    unit: 'm2-rep',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '두 자리 순환소수',
    prompt: '$0.\\dot{2}\\dot{7}$ 을 기약분수로 나타낸 것은?',
    answer: '3/11',
    check: 'F(27,99).toString()',
    solution: ['$0.\\dot{2}\\dot{7}=\\dfrac{27}{99}$.', '약분하면 $\\dfrac{3}{11}$입니다.'],
    choices: [
      right('3/11', '\\dfrac{3}{11}'),
      wrong('27/100', '\\dfrac{27}{100}', 'concept', '순환소수를 유한소수로 보았습니다.'),
      wrong('27/90', '\\dfrac{27}{90}', 'concept', '한 자리 순환소수처럼 분모를 $9$만 사용했습니다.'),
      wrong('9/11', '\\dfrac{9}{11}', 'slip', '$27$을 $9$로만 약분하고 분모는 $33$이 아니라 $11$로 줄였습니다.'),
      wrong('1/27', '\\dfrac{1}{27}', 'slip', '분자와 분모를 뒤집었습니다.'),
    ],
  },
  {
    id: 'm2b-r4',
    unit: 'm2-rep',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '순환소수의 덧셈',
    prompt: '$0.\\dot{3}+0.\\dot{6}$ 을 기약분수로 나타내시오.',
    answer: '1',
    accept: ['1', '1/1'],
    check: 'F(3,9).add(F(6,9)).toString()',
    solution: ['$\\dfrac{1}{3}+\\dfrac{2}{3}=1$.', '기약분수로 쓰면 $1$입니다.'],
  },
  {
    id: 'm2b-e1',
    unit: 'm2-poly',
    level: 'low',
    terms: EML,
    kind: 'choice',
    concept: '지수법칙',
    prompt: '$3^{2}\\times 3^{3}$ 을 지수 형태로 간단히 한 것은?',
    answer: '3^5',
    check: `(() => { if (3 ** 2 * 3 ** 3 !== 3 ** 5) throw new Error('pow'); return '3^5' })()`,
    solution: ['밑이 같으면 지수를 더합니다.', '$3^{2+3}=3^{5}$.'],
    choices: [
      right('3^5', '3^{5}'),
      wrong('3^6', '3^{6}', 'concept', '지수를 곱했습니다.'),
      wrong('9^5', '9^{5}', 'concept', '밑까지 더했습니다.'),
      wrong('3^1', '3^{1}', 'slip', '지수를 뺐습니다.'),
      wrong('9^6', '9^{6}', 'concept', '밑을 더하고 지수를 곱했습니다.'),
    ],
  },
  {
    id: 'm2b-e2',
    unit: 'm2-poly',
    level: 'mid',
    terms: EM,
    kind: 'choice',
    concept: '단항식의 나눗셈',
    prompt: '$12x^{4}y^{2}\\div 3x^{2}y$ 를 간단히 한 것은?',
    answer: '4x^2y',
    check: `(() => {
      const f = (x, y) => (12 * x ** 4 * y * y) / (3 * x * x * y)
      const g = (x, y) => 4 * x * x * y
      if (f(2, 3) !== g(2, 3)) throw new Error(String(f(2, 3)))
      return '4x^2y'
    })()`,
    solution: ['계수는 $12\\div 3=4$입니다.', '$x$의 지수는 $2$, $y$의 지수는 $1$이므로 $4x^{2}y$입니다.'],
    choices: [
      right('4x^2y', '4x^{2}y'),
      wrong('4x^4y^2', '4x^{4}y^{2}', 'concept', '지수를 빼지 않았습니다.'),
      wrong('9x^2y', '9x^{2}y', 'slip', '계수를 빼기로 계산했습니다.'),
      wrong('4x^6y^3', '4x^{6}y^{3}', 'concept', '지수를 더했습니다.'),
      wrong('4xy', '4xy', 'slip', '문자의 지수를 모두 $1$로 만들었습니다.'),
    ],
  },
  {
    id: 'm2b-e3',
    unit: 'm2-poly',
    level: 'mid',
    terms: E,
    kind: 'short',
    concept: '단항식과 다항식의 곱',
    prompt: '$2x(x+3y)-x(x-y)$ 를 전개하여 간단히 하시오.',
    answer: 'x^2+7xy',
    accept: ['x^2+7xy'],
    check: `(() => {
      const f = (x, y) => 2 * x * (x + 3 * y) - x * (x - y)
      const g = (x, y) => x * x + 7 * x * y
      if (f(2, 1) !== g(2, 1) || f(3, -1) !== g(3, -1)) throw new Error('poly')
      return 'x^2+7xy'
    })()`,
    solution: ['$2x^{2}+6xy-x^{2}+xy$.', '동류항을 모으면 $x^{2}+7xy$입니다.'],
  },
  {
    id: 'm2b-e4',
    unit: 'm2-poly',
    level: 'mid',
    terms: E,
    kind: 'choice',
    concept: '거듭제곱과 나눗셈',
    prompt: '$(3x^{2})^{2}\\div 9x$ 를 간단히 한 것은?',
    answer: 'x^3',
    check: `(() => {
      const f = (x) => (3 * x * x) ** 2 / (9 * x)
      if (f(2) !== 8) throw new Error(String(f(2)))
      return 'x^3'
    })()`,
    solution: ['$(3x^{2})^{2}=9x^{4}$.', '$9x^{4}\\div 9x=x^{3}$.'],
    choices: [
      right('x^3', 'x^{3}'),
      wrong('9x^3', '9x^{3}', 'slip', '계수를 나누지 않았습니다.'),
      wrong('x^4', 'x^{4}', 'slip', '$x$의 지수를 빼지 않았습니다.'),
      wrong('3x^3', '3x^{3}', 'slip', '계수 $3$을 그대로 남겼습니다.'),
      wrong('x^2', 'x^{2}', 'concept', '제곱을 지수에 곱하지 않았습니다.'),
    ],
  },
  {
    id: 'm2b-e5',
    unit: 'm2-poly',
    level: 'high',
    terms: EM,
    kind: 'choice',
    concept: '거듭제곱 뒤의 나눗셈과 곱셈',
    prompt: '$(6a^{2}b)^{2}\\div(3ab)\\times 2b$ 를 간단히 한 것은?',
    answer: '24a^3b^2',
    check: `(() => {
      const f = (a, b) => (((6 * a * a * b) ** 2) / (3 * a * b)) * (2 * b)
      const g = (a, b) => 24 * a ** 3 * b ** 2
      if (f(2, 1) !== g(2, 1)) throw new Error(String(f(2, 1)))
      return '24a^3b^2'
    })()`,
    solution: ['$(6a^{2}b)^{2}=36a^{4}b^{2}$이고 $3ab$로 나누면 $12a^{3}b$입니다.', '$2b$를 곱하면 $24a^{3}b^{2}$입니다.'],
    choices: [
      right('24a^3b^2', '24a^{3}b^{2}'),
      wrong('12a^3b^2', '12a^{3}b^{2}', 'slip', '마지막 $2b$의 계수를 곱하지 않았습니다.'),
      wrong('24a^4b^3', '24a^{4}b^{3}', 'concept', '나눗셈에서도 지수를 더했습니다.'),
      wrong('4a^3b^2', '4a^{3}b^{2}', 'slip', '제곱의 계수 $36$을 $6$으로 계산했습니다.'),
      wrong('24a^2b^2', '24a^{2}b^{2}', 'slip', '$a$의 지수를 하나 덜 남겼습니다.'),
    ],
  },
  {
    id: 'm2b-e6',
    unit: 'm2-poly',
    level: 'high',
    terms: E,
    kind: 'short',
    concept: '거듭제곱, 나눗셈, 동류항',
    prompt: '$(2x^{2}y)^{3}\\div(4xy^{2})-x^{3}y$ 를 간단히 하시오.',
    answer: '2x^5y-x^3y',
    accept: ['2x^5y-x^3y'],
    check: `(() => {
      const f = (x, y) => (2 * x * x * y) ** 3 / (4 * x * y * y) - x ** 3 * y
      const g = (x, y) => 2 * x ** 5 * y - x ** 3 * y
      if (f(2, 1) !== g(2, 1)) throw new Error(String(f(2, 1)))
      return '2x^5y-x^3y'
    })()`,
    solution: ['$(2x^{2}y)^{3}\\div(4xy^{2})=2x^{5}y$.', '따라서 $2x^{5}y-x^{3}y$입니다.'],
  },
  {
    id: 'm2b-q1',
    unit: 'm2-ineq',
    level: 'low',
    terms: ML,
    kind: 'choice',
    concept: '일차부등식',
    prompt: '부등식 $3x+2>8$ 의 해를 구하시오.',
    answer: 'x>2',
    check: `(() => { if (!(3 * 3 + 2 > 8) || 3 * 2 + 2 > 8) throw new Error('bound'); return 'x>2' })()`,
    solution: ['$3x>6$.', '$x>2$입니다.'],
    choices: [
      right('x>2', 'x>2'),
      wrong('x<2', 'x<2', 'concept', '부등식의 방향을 반대로 적었습니다.'),
      wrong('x>6', 'x>6', 'slip', '$3$으로 나누지 않았습니다.'),
      wrong('x>10/3', 'x>\\dfrac{10}{3}', 'slip', '상수 $2$를 빼지 않고 $3$으로 나눴습니다.'),
      wrong('x>=2', 'x\\geq 2', 'slip', '등호가 없는 부등식에 등호를 넣었습니다.'),
    ],
  },
  {
    id: 'm2b-q2',
    unit: 'm2-ineq',
    level: 'mid',
    terms: ML,
    kind: 'short',
    concept: '음수를 나눌 때 부등식의 방향',
    prompt: '부등식 $-2x-4\\leq 6$ 의 해를 구하시오.',
    answer: 'x>=-5',
    accept: ['x>=-5', 'x≥-5'],
    check: `(() => {
      if (-2 * -5 - 4 !== 6) throw new Error('edge')
      if (!(-2 * -4 - 4 <= 6) || -2 * -6 - 4 <= 6) throw new Error('side')
      return 'x>=-5'
    })()`,
    solution: ['$-2x\\leq 10$.', '음수로 나누므로 $x\\geq -5$입니다.'],
  },
  {
    id: 'm2b-s1',
    unit: 'm2-sys',
    level: 'mid',
    terms: ML,
    kind: 'short',
    concept: '연립일차방정식',
    prompt: '연립방정식 $2x+y=9$, $x+y=5$ 의 해를 $x$, $y$의 순서로 구하시오.',
    answer: 'x=4, y=1',
    accept: ['x=4, y=1', '4, 1'],
    check: `(() => { const x = 4, y = 1; if (2 * x + y !== 9 || x + y !== 5) throw new Error('sys'); return 'x=4, y=1' })()`,
    solution: ['두 식을 빼면 $x=4$.', '$y=1$입니다.'],
  },
  {
    id: 'm2b-s2',
    unit: 'm2-sys',
    level: 'high',
    terms: ML,
    kind: 'short',
    concept: '나이 관계와 연립방정식',
    prompt: '아버지와 아들의 현재 나이의 합은 $50$살입니다. $5$년 뒤에는 아버지의 나이가 아들의 나이의 $2$배가 됩니다. 아들의 현재 나이를 구하시오.',
    answer: '15',
    accept: ['15'],
    check: `(() => {
      const son = 15
      const father = 50 - son
      if (father + 5 !== 2 * (son + 5)) throw new Error('age')
      return '15'
    })()`,
    solution: ['아들 $x$살, 아버지 $50-x$살로 두면 $50-x+5=2(x+5)$.', '$x=15$이고, $5$년 뒤에는 $40$살과 $20$살입니다.'],
  },
  {
    id: 'm2b-f1',
    unit: 'm2-fn',
    level: 'mid',
    terms: ML,
    kind: 'choice',
    concept: '두 점으로 $y$절편 구하기',
    prompt: '두 점 $(1,1)$, $(4,7)$을 지나는 일차함수의 $y$절편을 구하시오.',
    answer: '-1',
    check: `(() => {
      const slope = (7 - 1) / (4 - 1)
      const intercept = 1 - slope * 1
      if (slope !== 2 || intercept !== -1) throw new Error(String(intercept))
      return '-1'
    })()`,
    solution: ['기울기는 $\\dfrac{7-1}{4-1}=2$이므로 $y=2x+b$.', '$1=2+b$에서 $b=-1$입니다.'],
    choices: [
      right('-1', '-1'),
      wrong('2', '2', 'reading', '기울기를 절편으로 적었습니다.'),
      wrong('1', '1', 'reading', '첫째 점의 $y$좌표를 절편으로 적었습니다.'),
      wrong('3', '3', 'slip', '$1=2+b$에서 $b=3$으로 이항했습니다.'),
      wrong('7', '7', 'slip', '둘째 점의 $y$좌표를 그대로 적었습니다.'),
    ],
  },
  {
    id: 'm2b-f2',
    unit: 'm2-fn',
    level: 'mid',
    terms: M,
    kind: 'short',
    concept: '두 일차함수의 교점',
    prompt: '두 일차함수 $y=3x-4$, $y=-x+8$의 그래프가 만나는 점의 $x$좌표를 구하시오.',
    answer: '3',
    accept: ['3'],
    check: `(() => { const x = 3; if (3 * x - 4 !== -x + 8) throw new Error('cross'); return '3' })()`,
    solution: ['$3x-4=-x+8$에서 $4x=12$.', '$x=3$입니다.'],
  },
  {
    id: 'm2b-m1',
    unit: 'm2-sim',
    level: 'mid',
    terms: L,
    kind: 'choice',
    concept: '닮음비로 길이 구하기',
    prompt: '두 삼각형의 닮음비가 $3:4$입니다. 작은 삼각형의 한 변이 $9\\,\\mathrm{cm}$일 때, 대응하는 큰 삼각형의 변은 몇 $\\mathrm{cm}$인지 구하시오.',
    answer: '12',
    check: 'F(9).mul(F(4,3)).toString()',
    solution: ['$9\\times\\dfrac{4}{3}$.', '$12\\,\\mathrm{cm}$입니다.'],
    choices: [
      right('12', '12'),
      wrong('27/4', '\\dfrac{27}{4}', 'concept', '닮음비를 뒤집었습니다.'),
      wrong('6', '6', 'slip', '비의 차를 빼 버렸습니다.'),
      wrong('36', '36', 'concept', '비의 뒷수만 곱했습니다.'),
      wrong('7', '7', 'slip', '변의 길이에 비를 더하고 뺐습니다.'),
    ],
  },
  {
    id: 'm2b-m2',
    unit: 'm2-sim',
    level: 'high',
    terms: L,
    kind: 'short',
    concept: '닮음비와 대응변의 차',
    prompt: '두 삼각형의 닮음비가 $2:3$이고, 서로 대응하는 두 변의 차가 $6\\,\\mathrm{cm}$입니다. 두 변의 길이의 합은 몇 $\\mathrm{cm}$인지 구하시오.',
    answer: '30',
    accept: ['30'],
    check: `(() => {
      const part = 6 / (3 - 2)
      const small = 2 * part
      const large = 3 * part
      if (large - small !== 6) throw new Error('diff')
      return String(small + large)
    })()`,
    solution: ['한 몫이 $6\\,\\mathrm{cm}$이므로 두 변은 $12\\,\\mathrm{cm}$, $18\\,\\mathrm{cm}$입니다.', '합은 $30\\,\\mathrm{cm}$입니다.'],
  },
  {
    id: 'm2b-b1',
    unit: 'm2-prob',
    level: 'mid',
    terms: L,
    kind: 'short',
    concept: '경우의 수로 확률',
    prompt: '서로 다른 주사위 두 개를 동시에 던질 때, 나온 눈의 합이 $9$일 확률을 기약분수로 구하시오.',
    answer: '1/9',
    accept: ['1/9'],
    check: `(() => {
      let ok = 0
      for (let i = 1; i <= 6; i += 1) for (let j = 1; j <= 6; j += 1) if (i + j === 9) ok += 1
      if (ok !== 4) throw new Error(String(ok))
      return F(ok, 36).toString()
    })()`,
    solution: ['전체는 $36$가지이고, $(3,6)$, $(4,5)$, $(5,4)$, $(6,3)$의 $4$가지입니다.', '확률은 $\\dfrac{4}{36}=\\dfrac{1}{9}$입니다.'],
  },
])
