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

export function formatCount(value) {
  if (value == null || Number.isNaN(value)) return '—'
  return Number(value).toLocaleString('ko-KR')
}

export function formatPeople(value) {
  if (value == null) return '—'
  return `${formatCount(value)}명`
}

export function formatDelta(value) {
  if (value == null) return '—'
  if (value > 0) return `+${formatCount(value)}명`
  if (value < 0) return `${formatCount(value)}명`
  return '0명'
}

export function formatKoreanDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  return `${year}년 ${month}월 ${day}일`
}

export function formatMonthDay(dateStr) {
  const [, month, day] = dateStr.split('-').map(Number)
  return `${month}월 ${day}일`
}

export function formatSeoulTime(iso) {
  const date = new Date(iso)
  const day = seoulDate(date)
  const time = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
  return `${formatMonthDay(day)} ${time}`
}

export function formatPublished(iso) {
  if (!iso) return ''
  const day = seoulDate(new Date(iso))
  return formatMonthDay(day)
}

export function formatDuration(seconds) {
  if (seconds == null || seconds <= 0) return ''
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(secs)}`
  return `${minutes}:${pad(secs)}`
}

export function formatRate(rate) {
  if (rate == null || !Number.isFinite(rate)) return '—'
  const abs = Math.abs(rate)
  const digits = abs >= 10 ? 0 : 1
  const rounded = Number(rate.toFixed(digits))
  return rounded.toLocaleString('ko-KR')
}

export function formatViewsPerDay(value) {
  if (value == null || !Number.isFinite(value)) return null
  if (value >= 100) return Math.round(value).toLocaleString('ko-KR')
  const rounded = Math.round(value * 10) / 10
  return rounded.toLocaleString('ko-KR')
}

export function formatPercent(subs, goal = 1000) {
  if (subs == null) return null
  const pct = Math.min(100, (subs / goal) * 100)
  const text = pct.toFixed(1).replace(/\.0$/, '')
  return `${text}%`
}

export function remainingText(subs, goal = 1000) {
  if (subs == null) return '구독자 수를 비공개로 두었어요'
  if (subs >= goal) return '1,000명을 넘었어요'
  return `1,000명까지 ${formatCount(goal - subs)}명`
}

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}
