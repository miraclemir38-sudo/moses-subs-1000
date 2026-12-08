import { addDays, seoulDate } from './dates.js'

export function demoFeedback() {
  return {
    version: 1,
    updatedAt: '2026-01-01T00:00:00.000Z',
    units: [
      {
        name: '피타고라스',
        counts: { easy: 8, mid: 11, hard: 31, like: 6 },
        hardRatio: 0.62,
        accuracy: 0.48,
        suggestion: '하',
      },
      {
        name: '이차함수',
        counts: { easy: 14, mid: 6, hard: 5, like: 4 },
        hardRatio: 0.2,
        accuracy: 0.84,
        suggestion: '상',
      },
    ],
    types: [
      {
        name: '서술형',
        counts: { easy: 2, mid: 3, hard: 7, like: 1 },
        hardRatio: 0.58,
        accuracy: 0.41,
        suggestion: '하',
      },
    ],
  }
}

export function buildDemo(now) {
  const today = seoulDate(now)
  const upcomingStart = addDays(today, 12)
  return {
    version: 1,
    showBrand: true,
    schools: [
      {
        id: 'demo-upcoming',
        name: '예시중 2학년',
        examName: '예시 기말',
        start: upcomingStart,
        end: addDays(today, 14),
        days: [
          { date: upcomingStart, subjects: '수학, 국어' },
          { date: addDays(today, 13), subjects: '영어, 과학' },
          { date: addDays(today, 14), subjects: '수학' },
        ],
        mathScope: '피타고라스, 이차함수 $y=ax^{2}+bx+c$',
        note: '예시 메모. 실제 학교 일정이 아니에요.',
      },
      {
        id: 'demo-today',
        name: '예시고 1학년',
        examName: '예시 중간',
        start: addDays(today, -1),
        end: addDays(today, 1),
        days: [{ date: today, subjects: '수학' }],
        mathScope: '이차함수',
        note: '',
      },
      {
        id: 'demo-done',
        name: '예시중 3학년',
        examName: '예시 기말',
        start: addDays(today, -5),
        end: addDays(today, -3),
        days: [{ date: addDays(today, -4), subjects: '수학' }],
        mathScope: '원',
        note: '',
      },
    ],
  }
}
