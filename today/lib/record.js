import { addDays } from './rng.js'

export function emptyRecord() {
  return {
    version: 1,
    studentName: '',
    gradeId: 'm2',
    unitId: 'm2-rational',
    locked: false,
    days: {},
    wrongs: [],
  }
}

export function streak(record, today) {
  let cursor = record.days[today]?.attempts?.length ? today : addDays(today, -1)
  let count = 0
  while (record.days[cursor]?.attempts?.length) {
    count += 1
    cursor = addDays(cursor, -1)
  }
  return count
}

export function totals(record) {
  let attempted = 0
  let correct = 0
  const units = {}
  for (const day of Object.values(record.days)) {
    for (const attempt of day.attempts || []) {
      attempted += 1
      if (attempt.correct) correct += 1
      const key = day.unitId
      if (!units[key]) units[key] = { attempted: 0, correct: 0 }
      units[key].attempted += 1
      if (attempt.correct) units[key].correct += 1
    }
  }
  return { attempted, correct, units }
}

export function calendar(record, today) {
  const days = []
  for (let i = 29; i >= 0; i -= 1) {
    const date = addDays(today, -i)
    const day = record.days[date]
    let mark = 'empty'
    if (day?.attempts?.length) mark = day.attempts.some((item) => item.correct) ? 'ok' : 'miss'
    days.push({ date, mark })
  }
  return days
}

export function parentSummary(record, today) {
  const days = calendar(record, today)
  const inWindow = new Set(days.map((day) => day.date))
  let attempted = 0
  let correct = 0
  for (const [date, day] of Object.entries(record.days)) {
    if (!inWindow.has(date)) continue
    for (const attempt of day.attempts || []) {
      attempted += 1
      if (attempt.correct) correct += 1
    }
  }
  const rate = attempted ? Math.round((correct / attempted) * 100) : 0
  return {
    name: record.studentName || '',
    days,
    attempted,
    correct,
    rate,
    streak: streak(record, today),
    solvedDays: days.filter((day) => day.mark === 'ok').length,
    attended: days.filter((day) => day.mark !== 'empty').length,
  }
}

export function parentText(record, today) {
  const card = parentSummary(record, today)
  const name = card.name ? `${card.name}\n` : ''
  return `${name}모세수학학원 오늘의 한 문제
최근 30일 정답률 ${card.rate}% (${card.correct}/${card.attempted})
출석 ${card.attended}일, 맞힌 날 ${card.solvedDays}일
연속 출석 ${card.streak}일`
}

export function addAttempt(record, { date, unitId, typeId, correct, given, answer, stem }) {
  const day = record.days[date] || { unitId, typeId, attempts: [] }
  const attempts = [...day.attempts, { correct, given, answer, stem }]
  const wrongs = correct
    ? record.wrongs
    : [
        { id: `${date}-${typeId}-${attempts.length}`, date, unitId, typeId, stem, answer, given },
        ...record.wrongs,
      ].slice(0, 40)
  return {
    ...record,
    days: { ...record.days, [date]: { ...day, unitId, typeId, attempts } },
    wrongs,
  }
}
