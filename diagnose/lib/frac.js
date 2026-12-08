function gcd(a, b) {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y) {
    const t = x % y
    x = y
    y = t
  }
  return x || 1
}

export class Frac {
  constructor(n, d = 1) {
    if (d === 0) throw new Error('분모가 0입니다.')
    if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error('분수는 정수로만 만듭니다.')
    if (d < 0) {
      n = -n
      d = -d
    }
    const g = gcd(n, d)
    this.n = n / g
    this.d = d / g
  }

  add(other) {
    const o = asFrac(other)
    return new Frac(this.n * o.d + o.n * this.d, this.d * o.d)
  }

  sub(other) {
    const o = asFrac(other)
    return this.add(new Frac(-o.n, o.d))
  }

  mul(other) {
    const o = asFrac(other)
    return new Frac(this.n * o.n, this.d * o.d)
  }

  div(other) {
    const o = asFrac(other)
    return new Frac(this.n * o.d, this.d * o.n)
  }

  neg() {
    return new Frac(-this.n, this.d)
  }

  abs() {
    return new Frac(Math.abs(this.n), this.d)
  }

  eq(other) {
    const o = asFrac(other)
    return this.n === o.n && this.d === o.d
  }

  toString() {
    if (this.d === 1) return String(this.n)
    return `${this.n}/${this.d}`
  }
}

function asFrac(value) {
  if (value instanceof Frac) return value
  if (typeof value === 'number') return new Frac(value, 1)
  throw new Error('분수로 바꿀 수 없습니다.')
}

export function F(n, d = 1) {
  return new Frac(n, d)
}
