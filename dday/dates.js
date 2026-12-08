export function seoulDate(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function addDays(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day + days))
  return utc.toISOString().slice(0, 10)
}

export function daysBetween(earlier, later) {
  const [ay, am, ad] = earlier.split('-').map(Number)
  const [by, bm, bd] = later.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000)
}

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day
}

export function eachDate(start, end) {
  if (!isIsoDate(start) || !isIsoDate(end)) return []
  const span = daysBetween(start, end)
  if (span < 0) return []
  const dates = []
  for (let index = 0; index <= span; index += 1) dates.push(addDays(start, index))
  return dates
}

export function formatMonthDay(dateStr) {
  const [, month, day] = dateStr.split('-').map(Number)
  const weekday = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    weekday: 'short',
  }).format(new Date(Date.UTC(Number(dateStr.slice(0, 4)), month - 1, day)))
  return `${month}월 ${day}일 (${weekday})`
}

export function examState(school, today) {
  const untilStart = daysBetween(today, school.start)
  const untilEnd = daysBetween(today, school.end)
  if (untilStart > 0) return { kind: 'upcoming', days: untilStart }
  if (untilEnd >= 0) return { kind: 'today', days: 0 }
  return { kind: 'done', days: untilEnd }
}

export function statusLabel(status) {
  if (status.kind === 'today') return '오늘 시험!'
  if (status.kind === 'done') return '시험 끝'
  return `D-${status.days}`
}

export function sortSchools(schools, today) {
  const rank = { today: 0, upcoming: 1, done: 2 }
  return [...schools].sort((left, right) => {
    const a = examState(left, today)
    const b = examState(right, today)
    const byKind = rank[a.kind] - rank[b.kind]
    if (byKind) return byKind
    if (a.kind === 'upcoming') return a.days - b.days
    if (a.kind === 'done') return daysBetween(right.end, left.end)
    return daysBetween(left.end, right.end)
  })
}
