import { formatMonthDay, statusLabel } from './dates.js'
import { scopeDisplay } from './shorts.js'

export const LOGO_URL = 'https://i.ibb.co/FkKHd5BJ/logo.png'

const FONT = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'

let logoPromise

function loadImage(src, crossOrigin) {
  return new Promise((resolve) => {
    const image = new Image()
    if (crossOrigin) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

export function loadLogo(fallbackUrl = '') {
  if (!logoPromise) {
    logoPromise = loadImage(LOGO_URL, true).then((image) => image || (fallbackUrl ? loadImage(fallbackUrl, false) : null))
  }
  return logoPromise
}

export function cardLines(school, status) {
  const lines = [school.name, school.examName, statusLabel(status)]
  lines.push(`${formatMonthDay(school.start)} – ${formatMonthDay(school.end)}`)
  for (const day of school.days) {
    if (day.subjects.trim()) lines.push(`${formatMonthDay(day.date)} ${day.subjects.trim()}`)
  }
  if (school.mathScope.trim()) lines.push(scopeDisplay(school.mathScope))
  if (school.note.trim()) lines.push(school.note.trim())
  return lines
}

function wrap(ctx, text, maxWidth) {
  const source = String(text || '').split('\n')
  const lines = []
  for (const paragraph of source) {
    let line = ''
    for (const char of paragraph) {
      const next = line + char
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line)
        line = char
      } else {
        line = next
      }
    }
    lines.push(line || ' ')
  }
  return lines
}

function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxY) {
  for (const line of wrap(ctx, text, maxWidth)) {
    if (y > maxY) return y
    ctx.fillText(line, x, y)
    y += lineHeight
  }
  return y
}

export function drawCard(ctx, { width, height, school, status, showBrand, example, logo }) {
  ctx.fillStyle = '#0b2a3f'
  ctx.fillRect(0, 0, width, height)
  const glow = ctx.createRadialGradient(width / 2, 0, 20, width / 2, 0, width * 0.9)
  glow.addColorStop(0, 'rgba(78, 205, 196, 0.22)')
  glow.addColorStop(1, 'rgba(78, 205, 196, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height * 0.48)

  const pad = 72
  const maxText = width - pad * 2
  const footerTop = showBrand ? height - 210 : height - 72
  let y = 96

  if (example) {
    ctx.fillStyle = '#e6c27a'
    roundRect(ctx, pad, y, 132, 52, 26)
    ctx.fill()
    ctx.fillStyle = '#0b2a3f'
    ctx.font = `800 28px ${FONT}`
    ctx.fillText('예시', pad + 34, y + 36)
    y += 76
  }

  ctx.fillStyle = '#e6c27a'
  ctx.fillRect(pad, y, 88, 8)
  y += 56
  ctx.fillStyle = '#f7f4ec'
  ctx.font = `800 52px ${FONT}`
  y = drawWrapped(ctx, school.name, pad, y, maxText, 64, footerTop)
  ctx.fillStyle = '#4ecdc4'
  ctx.font = `700 36px ${FONT}`
  y = drawWrapped(ctx, school.examName, pad, y + 8, maxText, 48, footerTop)

  y += height > width ? 72 : 28
  ctx.fillStyle = '#e6c27a'
  if (status.kind === 'upcoming') {
    ctx.fillStyle = '#4ecdc4'
    ctx.font = `800 72px ${FONT}`
    ctx.fillText('D-', pad, y + 116)
    const prefix = ctx.measureText('D-').width
    ctx.fillStyle = '#e6c27a'
    ctx.font = `800 148px ${FONT}`
    ctx.fillText(String(status.days), pad + prefix, y + 132)
    y += 168
  } else {
    ctx.font = `800 72px ${FONT}`
    ctx.fillText(statusLabel(status), pad, y + 72)
    y += 104
  }

  ctx.fillStyle = '#9fb4c2'
  ctx.font = `600 28px ${FONT}`
  y = drawWrapped(
    ctx,
    `${formatMonthDay(school.start)} – ${formatMonthDay(school.end)}`,
    pad,
    y,
    maxText,
    40,
    footerTop,
  )
  y += 12
  ctx.fillStyle = '#f7f4ec'
  ctx.font = `600 32px ${FONT}`
  for (const day of school.days) {
    if (!day.subjects.trim() || y > footerTop) continue
    y = drawWrapped(ctx, `${formatMonthDay(day.date)}  ${day.subjects.trim()}`, pad, y, maxText, 44, footerTop)
  }
  if (school.mathScope.trim() && y < footerTop - 40) {
    y += 8
    ctx.fillStyle = '#4ecdc4'
    ctx.font = `700 26px ${FONT}`
    y = drawWrapped(ctx, '수학 범위', pad, y, maxText, 36, footerTop)
    ctx.fillStyle = '#f7f4ec'
    ctx.font = `600 30px ${FONT}`
    y = drawWrapped(ctx, scopeDisplay(school.mathScope), pad, y, maxText, 42, footerTop)
  }

  if (showBrand) {
    let textX = pad
    if (logo) {
      const maxH = 84
      const maxW = 200
      const scale = Math.min(maxW / logo.width, maxH / logo.height)
      const w = logo.width * scale
      const h = logo.height * scale
      ctx.drawImage(logo, pad, height - 128, w, h)
      textX = pad + w + 24
    }
    ctx.fillStyle = '#e6c27a'
    ctx.font = `800 32px ${FONT}`
    ctx.fillText('모세수학학원 · 청주', textX, height - 78)
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function renderCardBlob(school, status, { ratio = '9:16', showBrand = false, example = false, logoFallback = '' } = {}) {
  const width = 1080
  const height = ratio === '1:1' ? 1080 : 1920
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  const logo = showBrand ? await loadLogo(logoFallback) : null
  drawCard(ctx, { width, height, school, status, showBrand, example, logo })
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('png')
  return blob
}
