export function gcd(a, b) {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    const t = x % y
    x = y
    y = t
  }
  return x || 1
}

export function reduce(n, d) {
  if (d < 0) {
    n = -n
    d = -d
  }
  const g = gcd(n, d)
  return { n: n / g, d: d / g }
}

export function formatFrac(n, d) {
  const r = reduce(n, d)
  if (r.d === 1) return String(r.n)
  return `${r.n}/${r.d}`
}

export function texFrac(n, d) {
  const r = reduce(n, d)
  if (r.d === 1) return String(r.n)
  const sign = r.n < 0 ? '-' : ''
  return `${sign}\\dfrac{${Math.abs(r.n)}}{${r.d}}`
}

export function formatPoly(a, b) {
  if (a === 0) return String(b)
  let term
  if (a === 1) term = 'x'
  else if (a === -1) term = '-x'
  else term = `${a}x`
  if (b === 0) return term
  if (b > 0) return `${term}+${b}`
  return `${term}${b}`
}

export function texPoly(a, b) {
  return formatPoly(a, b).replace(/x/g, 'x')
}

export function formatMono(coef, xExp = 0, yExp = 0) {
  if (coef === 0) return '0'
  const sign = coef < 0 ? '-' : ''
  const abs = Math.abs(coef)
  const number = abs === 1 && (xExp || yExp) ? '' : String(abs)
  const x = xExp === 0 ? '' : xExp === 1 ? 'x' : `x^${xExp}`
  const y = yExp === 0 ? '' : yExp === 1 ? 'y' : `y^${yExp}`
  return `${sign}${number}${x}${y}`
}

export function texMono(coef, xExp = 0, yExp = 0) {
  return formatMono(coef, xExp, yExp)
    .replace(/x\^(-?\d+)/g, 'x^{$1}')
    .replace(/y\^(-?\d+)/g, 'y^{$1}')
}

export function formatLinear(m, b) {
  if (m === 0) return `y=${b}`
  let slope
  if (m === 1) slope = 'x'
  else if (m === -1) slope = '-x'
  else slope = `${m}x`
  if (b === 0) return `y=${slope}`
  if (b > 0) return `y=${slope}+${b}`
  return `y=${slope}${b}`
}

export function formatExpExpr(coef, add) {
  let head
  if (coef === 1) head = 'x'
  else if (coef === -1) head = '-x'
  else head = `${coef}x`
  if (add === 0) return head
  if (add > 0) return `${head}+${add}`
  return `${head}${add}`
}

export function exactDecimal(n, d) {
  let a = 0
  let b = 0
  let x = d
  while (x % 2 === 0) {
    x /= 2
    a += 1
  }
  while (x % 5 === 0) {
    x /= 5
    b += 1
  }
  if (x !== 1) throw new Error('유한소수가 아닙니다')
  const places = Math.max(a, b)
  const scaled = n * 2 ** (places - a) * 5 ** (places - b)
  const neg = scaled < 0
  const digits = String(Math.abs(scaled)).padStart(places + 1, '0')
  const intPart = digits.slice(0, digits.length - places)
  const frac = digits.slice(digits.length - places).replace(/0+$/, '')
  const body = frac ? `${intPart}.${frac}` : intPart
  return neg ? `-${body}` : body
}

export function solveLinearIneq(p, q, r, op) {
  if (p === 0 || (r - q) % p !== 0) return null
  const k = (r - q) / p
  const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }
  return { k, op: p < 0 ? flip[op] : op }
}

export function ineqAnswer(op, k) {
  return `x${op}${k}`
}

export function pairAnswer(x, y) {
  return `(${x}, ${y})`
}
