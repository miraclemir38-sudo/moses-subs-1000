export function normalizeAnswer(value) {
  let text = String(value ?? '').trim()
  text = text.replace(/\$/g, '')
  text = text.replace(/\\left|\\right/g, '')
  text = text.replace(/\\dfrac|\\tfrac|\\frac/g, '')
  text = text.replace(/\\sqrt/g, '√')
  text = text.replace(/[{}]/g, '')
  text = text.replace(/\\times|×|\\cdot|·/g, '*')
  text = text.replace(/\\div|÷/g, '/')
  text = text.replace(/\\geq|≥|⩾/g, '>=')
  text = text.replace(/\\leq|≤|⩽/g, '<=')
  text = text.replace(/\\gt|>/g, (token) => (token === '\\gt' ? '>' : token))
  text = text.replace(/\\lt/g, '<')
  text = text.replace(/\\,/g, '')
  text = text.replace(/\s+/g, '')
  text = text.replace(/[−–—]/g, '-')
  text = text.replace(/√\(([^)]+)\)/g, '√$1')
  text = text.replace(/sqrt\(([^)]+)\)/gi, '√$1')
  text = text.replace(/sqrt/gi, '√')
  text = text.replace(/\*\*/g, '^')
  text = text.replace(/([0-9])\(/g, '$1*(')
  text = text.toLowerCase()
  text = text.replace(/^\+/, '')
  if (/^-?\d+\/-?\d+$/.test(text)) {
    const [n, d] = text.split('/').map(Number)
    if (d < 0) text = `${-n}/${-d}`
  }
  return text
}

export function answersMatch(left, right) {
  return normalizeAnswer(left) === normalizeAnswer(right)
}
