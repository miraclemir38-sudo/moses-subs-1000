export const LOGO_URL = 'https://i.ibb.co/FkKHd5BJ/logo.png'

export const GRADES = [
  { id: 'm1', name: '중1', code: 'M1', priorName: '초등 핵심' },
  { id: 'm2', name: '중2', code: 'M2', priorName: '중1 핵심' },
  { id: 'm3', name: '중3', code: 'M3', priorName: '중2 핵심' },
  { id: 'h1', name: '고1', code: 'H1', priorName: '중3 핵심' },
]

export const TERMS = [
  { id: 'early', name: '학기 초', code: 'E', hint: '1학기 초반에 보통 나가는 단원' },
  { id: 'mid', name: '학기 중간', code: 'M', hint: '1학기 내용까지 포함한 단원' },
  { id: 'late', name: '학기 말', code: 'L', hint: '2학기까지 포함한 단원' },
]

export const LEVELS = [
  { id: 'low', name: '하' },
  { id: 'mid', name: '중' },
  { id: 'high', name: '상' },
]

export const ERROR_TYPES = [
  { id: 'slip', name: '계산 실수' },
  { id: 'concept', name: '개념 부족' },
  { id: 'reading', name: '문제 해석' },
  { id: 'time', name: '시간 부족' },
]

export const VERDICTS = [
  { id: 'right', name: '맞음' },
  { id: 'wrong', name: '틀림' },
  { id: 'partial', name: '부분' },
  { id: 'blank', name: '무응답' },
]

export const UNITS = [
  { id: 'e-frac', grade: 'm1', role: 'prior', name: '분수의 계산', order: 1 },
  { id: 'e-dec', grade: 'm1', role: 'prior', name: '소수의 계산', order: 2 },
  { id: 'e-ratio', grade: 'm1', role: 'prior', name: '비와 비율', order: 3 },
  { id: 'm1-factor', grade: 'm1', role: 'current', name: '소인수분해', order: 1, terms: ['early', 'mid', 'late'] },
  { id: 'm1-int', grade: 'm1', role: 'current', name: '정수와 유리수', order: 2, terms: ['early', 'mid', 'late'] },
  { id: 'm1-expr', grade: 'm1', role: 'current', name: '문자의 사용과 식', order: 3, terms: ['mid', 'late'] },
  { id: 'm1-eq', grade: 'm1', role: 'current', name: '일차방정식', order: 4, terms: ['mid', 'late'] },
  { id: 'm1-graph', grade: 'm1', role: 'current', name: '좌표평면과 그래프', order: 5, terms: ['mid', 'late'] },
  { id: 'm1-geo', grade: 'm1', role: 'current', name: '평면도형과 입체도형', order: 6, terms: ['late'] },
  { id: 'm1-stat', grade: 'm1', role: 'current', name: '대푯값', order: 7, terms: ['late'] },

  { id: 'p2-int', grade: 'm2', role: 'prior', name: '정수와 유리수', order: 1 },
  { id: 'p2-expr', grade: 'm2', role: 'prior', name: '문자와 식', order: 2 },
  { id: 'p2-eq', grade: 'm2', role: 'prior', name: '일차방정식', order: 3 },
  { id: 'p2-graph', grade: 'm2', role: 'prior', name: '좌표와 그래프', order: 4 },
  { id: 'p2-geo', grade: 'm2', role: 'prior', name: '도형', order: 5 },
  { id: 'm2-rep', grade: 'm2', role: 'current', name: '유리수와 순환소수', order: 1, terms: ['early', 'mid', 'late'] },
  { id: 'm2-poly', grade: 'm2', role: 'current', name: '식의 계산', order: 2, terms: ['early', 'mid', 'late'] },
  { id: 'm2-ineq', grade: 'm2', role: 'current', name: '일차부등식', order: 3, terms: ['mid', 'late'] },
  { id: 'm2-sys', grade: 'm2', role: 'current', name: '연립일차방정식', order: 4, terms: ['mid', 'late'] },
  { id: 'm2-fn', grade: 'm2', role: 'current', name: '일차함수', order: 5, terms: ['mid', 'late'] },
  { id: 'm2-sim', grade: 'm2', role: 'current', name: '도형의 닮음', order: 6, terms: ['late'] },
  { id: 'm2-prob', grade: 'm2', role: 'current', name: '경우의 수와 확률', order: 7, terms: ['late'] },

  { id: 'p3-poly', grade: 'm3', role: 'prior', name: '식의 계산', order: 1 },
  { id: 'p3-ineq', grade: 'm3', role: 'prior', name: '일차부등식', order: 2 },
  { id: 'p3-sys', grade: 'm3', role: 'prior', name: '연립일차방정식', order: 3 },
  { id: 'p3-fn', grade: 'm3', role: 'prior', name: '일차함수', order: 4 },
  { id: 'p3-sim', grade: 'm3', role: 'prior', name: '도형의 닮음', order: 5 },
  { id: 'm3-root', grade: 'm3', role: 'current', name: '제곱근과 실수', order: 1, terms: ['early', 'mid', 'late'] },
  { id: 'm3-exp', grade: 'm3', role: 'current', name: '다항식의 곱셈', order: 2, terms: ['early', 'mid', 'late'] },
  { id: 'm3-fac', grade: 'm3', role: 'current', name: '인수분해', order: 3, terms: ['mid', 'late'] },
  { id: 'm3-quad', grade: 'm3', role: 'current', name: '이차방정식', order: 4, terms: ['mid', 'late'] },
  { id: 'm3-qfn', grade: 'm3', role: 'current', name: '이차함수', order: 5, terms: ['mid', 'late'] },
  { id: 'm3-pyth', grade: 'm3', role: 'current', name: '피타고라스 정리', order: 6, terms: ['late'] },
  { id: 'm3-tri', grade: 'm3', role: 'current', name: '삼각비', order: 7, terms: ['late'] },
  { id: 'm3-circ', grade: 'm3', role: 'current', name: '원의 성질', order: 8, terms: ['late'] },

  { id: 'ph-root', grade: 'h1', role: 'prior', name: '제곱근', order: 1 },
  { id: 'ph-fac', grade: 'h1', role: 'prior', name: '인수분해', order: 2 },
  { id: 'ph-quad', grade: 'h1', role: 'prior', name: '이차방정식', order: 3 },
  { id: 'ph-qfn', grade: 'h1', role: 'prior', name: '이차함수', order: 4 },
  { id: 'ph-pyth', grade: 'h1', role: 'prior', name: '피타고라스 정리', order: 5 },
  { id: 'h1-poly', grade: 'h1', role: 'current', name: '다항식의 연산', order: 1, terms: ['early', 'mid', 'late'] },
  { id: 'h1-rem', grade: 'h1', role: 'current', name: '나머지정리', order: 2, terms: ['early', 'mid', 'late'] },
  { id: 'h1-fac', grade: 'h1', role: 'current', name: '인수분해', order: 3, terms: ['mid', 'late'] },
  { id: 'h1-cpx', grade: 'h1', role: 'current', name: '복소수와 이차방정식', order: 4, terms: ['mid', 'late'] },
  { id: 'h1-rel', grade: 'h1', role: 'current', name: '근과 계수·이차함수', order: 5, terms: ['mid', 'late'] },
  { id: 'h1-ineq', grade: 'h1', role: 'current', name: '여러 가지 방정식과 부등식', order: 6, terms: ['late'] },
  { id: 'h1-count', grade: 'h1', role: 'current', name: '경우의 수·순열·조합', order: 7, terms: ['late'] },
  { id: 'h1-mat', grade: 'h1', role: 'current', name: '행렬', order: 8, terms: ['late'] },
]

const gradeById = Object.fromEntries(GRADES.map((grade) => [grade.id, grade]))
const termById = Object.fromEntries(TERMS.map((term) => [term.id, term]))
const unitById = Object.fromEntries(UNITS.map((unit) => [unit.id, unit]))

export function gradeBy(id) {
  const grade = gradeById[id]
  if (!grade) throw new Error(`없는 학년 ${id}`)
  return grade
}

export function termBy(id) {
  const term = termById[id]
  if (!term) throw new Error(`없는 시기 ${id}`)
  return term
}

export function unitBy(id) {
  const unit = unitById[id]
  if (!unit) throw new Error(`없는 단원 ${id}`)
  return unit
}

export function unitsFor(grade, term) {
  return UNITS.filter((unit) => unit.grade === grade && (unit.role === 'prior' || unit.terms.includes(term)))
}

export function sheetCode(grade, term, track) {
  return `${gradeBy(grade).code}-${termBy(term).code}-${track}`
}

export function parseSheetCode(code) {
  const match = /^((?:M1|M2|M3|H1))-([EML])-([AB])$/.exec(code || '')
  if (!match) return null
  const grade = GRADES.find((item) => item.code === match[1])
  const term = TERMS.find((item) => item.code === match[2])
  return { grade: grade.id, term: term.id, track: match[3], custom: false }
}

export const TERM_MAP = { E: 'early', M: 'mid', L: 'late', early: 'early', mid: 'mid', late: 'late' }
