import { formatCount, formatMonthDay } from './format.js'

export function subscriberChartSvg(history) {
  const points = [...history]
    .filter((item) => item.subs != null)
    .sort((a, b) => a.date.localeCompare(b.date))
  if (!points.length) return ''

  const width = 320
  const height = 176
  const padL = 46
  const padR = 14
  const padT = 18
  const padB = 36
  const subs = points.map((item) => item.subs)
  let min = Math.min(...subs)
  let max = Math.max(...subs)
  if (min === max) {
    min -= 1
    max += 1
  }
  const showGoal = max < 1000 && max - min >= 5 && 1000 - max <= (max - min) * 1.5
  if (showGoal) max = 1000

  const innerW = width - padL - padR
  const innerH = height - padT - padB
  const t0 = Date.parse(points[0].date)
  const t1 = Date.parse(points[points.length - 1].date)
  const span = Math.max(t1 - t0, 1)
  const xOf = (point, index) => {
    if (points.length === 1) return padL + innerW / 2
    return padL + ((Date.parse(point.date) - t0) / span) * innerW
  }
  const yOf = (value) => padT + (1 - (value - min) / (max - min)) * innerH
  const coords = points.map((point, index) => [xOf(point, index), yOf(point.subs)])
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area =
    points.length > 1
      ? `M ${coords[0][0].toFixed(1)} ${(height - padB).toFixed(1)} ` +
        coords.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1][0].toFixed(1)} ${(height - padB).toFixed(1)} Z`
      : ''
  const goalY = yOf(1000)
  const last = coords[coords.length - 1]
  const dots = coords
    .map(([x, y], index) => {
      const color = index === coords.length - 1 ? '#4ECDC4' : '#E6C27A'
      const radius = index === coords.length - 1 ? 4.5 : 3
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius}" fill="${color}"></circle>`
    })
    .join('')

  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="구독자 수 변화">
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${height - padB}" stroke="rgba(160,178,192,0.35)"></line>
    <line x1="${padL}" y1="${height - padB}" x2="${width - padR}" y2="${height - padB}" stroke="rgba(160,178,192,0.35)"></line>
    ${
      showGoal
        ? `<line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${width - padR}" y2="${goalY.toFixed(1)}" stroke="#E6C27A" stroke-dasharray="4 4" stroke-width="1"></line>
           <text x="${width - padR}" y="${(goalY - 4).toFixed(1)}" text-anchor="end" fill="#E6C27A" font-size="10">1,000</text>`
        : ''
    }
    ${area ? `<path d="${area}" fill="rgba(230,194,122,0.16)"></path>` : ''}
    ${points.length > 1 ? `<polyline points="${line}" fill="none" stroke="#E6C27A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></polyline>` : ''}
    ${dots}
    ${
      Math.max(...subs) === Math.min(...subs)
        ? `<text x="${padL - 6}" y="${(yOf(subs[0]) + 4).toFixed(1)}" text-anchor="end" fill="#A0B2C0" font-size="10">${formatCount(subs[0])}</text>`
        : `<text x="${padL - 8}" y="${(yOf(Math.max(...subs)) + 8).toFixed(1)}" text-anchor="end" fill="#A0B2C0" font-size="10">${formatCount(Math.max(...subs))}</text>
    <text x="${padL - 8}" y="${(yOf(Math.min(...subs)) - 4).toFixed(1)}" text-anchor="end" fill="#A0B2C0" font-size="10">${formatCount(Math.min(...subs))}</text>`
    }
    <text x="${coords[0][0].toFixed(1)}" y="${height - 8}" text-anchor="start" fill="#A0B2C0" font-size="10">${formatMonthDay(points[0].date)}</text>
    ${
      points.length > 1
        ? `<text x="${last[0].toFixed(1)}" y="${height - 8}" text-anchor="end" fill="#A0B2C0" font-size="10">${formatMonthDay(points[points.length - 1].date)}</text>`
        : ''
    }
  </svg>`
}
