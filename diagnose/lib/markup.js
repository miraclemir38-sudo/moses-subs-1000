export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]))
}

export function renderMath(source) {
  const text = String(source ?? '')
  const parts = []
  const pattern = /\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g
  let last = 0
  let match = pattern.exec(text)
  while (match) {
    parts.push(escapeHtml(text.slice(last, match.index)))
    const display = match[1] != null
    const tex = display ? match[1] : match[2]
    const katex = globalThis.katex
    parts.push(katex ? katex.renderToString(tex, { throwOnError: false, displayMode: display }) : escapeHtml(tex))
    last = match.index + match[0].length
    match = pattern.exec(text)
  }
  parts.push(escapeHtml(text.slice(last)))
  return parts.join('')
}

export function formatPercent(value) {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export function seoulStamp(date) {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
