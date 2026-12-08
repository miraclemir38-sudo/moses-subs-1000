import { fixParticles } from './josa.js'

function koreanNumber(n, rules) {
  const digits = rules.digits
  const ten = rules.ten
  const value = Math.abs(Math.trunc(Number(n)))
  if (value < 10) return digits[value]
  if (value < 100) {
    const tens = Math.floor(value / 10)
    const ones = value % 10
    return `${tens === 1 ? '' : digits[tens]}${ten}${ones ? digits[ones] : ''}`
  }
  return String(value)
}

function speakPowerAtom(token, rules) {
  const power = String(token).match(/^(\d+)\^(2|3)$/)
  if (!power) return null
  return `${power[1]}${rules.powers.attached[power[2]]}`
}

export function speakRatio(left, right, rules) {
  const atoms = [left, right].map((token) => {
    if (rules.variables[token]) return { kind: 'var', text: rules.variables[token] }
    const powered = speakPowerAtom(token, rules)
    if (powered) return { kind: 'pow', text: powered }
    if (/^\d+$/.test(token)) return { kind: 'num', n: Number(token) }
    return { kind: 'raw', text: String(token) }
  })
  const otherVar = [atoms[1].kind === 'var', atoms[0].kind === 'var']
  const texts = atoms.map((atom, index) => {
    if (atom.kind !== 'num') return atom.text
    const partnerVar = otherVar[index]
    if (!partnerVar && atom.n < rules.ratio.digitUntil && atoms.every((item) => item.kind === 'num' && item.n < rules.ratio.digitUntil)) {
      return String(atom.n)
    }
    if (atom.n < rules.ratio.digitUntil && !partnerVar) return String(atom.n)
    return koreanNumber(atom.n, rules)
  })
  return `${texts[0]}${rules.ratio.joiner}${texts[1]}`
}

function speakExpr(expr, rules) {
  return String(expr)
    .replace(/\s+/g, '')
    .replace(/(\d*)x/g, (_, coef) => `${coef}${rules.variables.x}`)
    .replace(/(\d*)y/g, (_, coef) => `${coef}${rules.variables.y}`)
    .replace(/\+/g, rules.powers.plus)
    .replace(/-/g, rules.powers.minus)
}

export function expandMarkers(text, rules) {
  return String(text).replace(/\[\[([a-zA-Z]+)(?::([^\]]*))?\]\]/g, (_, name, arg) => {
    if (name === 'cm') {
      return `${arg}${rules.units.cm.spoken}`
    }
    if (name === 'ratio') {
      const [left, right] = arg.split(':')
      return speakRatio(left, right, rules)
    }
    if (name === 'pow') {
      const [base, exp] = arg.split(':')
      return `${base}${rules.powers.attached[exp] || `의 ${exp}승`}`
    }
    if (name === 'powExpr') {
      const split = arg.indexOf(':')
      const base = arg.slice(0, split)
      const expr = arg.slice(split + 1)
      const spokenBase = /^\d+$/.test(base) ? koreanNumber(base, rules) : base
      return rules.powers.exprTemplate
        .replace('{base}', spokenBase)
        .replace('{exp}', speakExpr(expr, rules))
    }
    if (name === 'coef') {
      const [coef, variable] = arg.split(':')
      return `${coef}${rules.variables[variable] || variable}`
    }
    if (name === 'dim') {
      const split = arg.indexOf(':')
      return `${arg.slice(0, split)}${rules.dimensions.separator}${arg.slice(split + 1)}`
    }
    if (name === 'times') {
      const word = rules.times.native[arg]
      return word ? `${word}${rules.times.suffix}` : `${arg}배`
    }
    if (name === 'tri' && arg === 'right-isosceles') return rules.phrases.rightIsosceles
    if (name === 'root') return `${rules.phrases.root || '루트'}${arg}`
    return _
  })
}

function applyRule(text, rule, rules) {
  if (rule.type === 'literal') return text.split(rule.from).join(rule.to)
  if (rule.type === 'regex') return text.replace(new RegExp(rule.pattern, rule.flags || 'g'), rule.replacement)
  if (rule.type === 'unit-cm') {
    const unit = rules.units.cm
    const spoken = unit.spoken
    const aliases = unit.aliases.join('|')
    let out = text
    if (unit.replaceTail) {
      out = out.replace(
        new RegExp(`(\\d+)\\s*(?:${aliases})${unit.replaceTail}`, 'g'),
        `$1${spoken}${unit.tail ?? ''}`,
      )
    }
    const spelling = unit.aliases.filter((alias) => alias !== spoken)
    if (spelling.length) {
      out = out.replace(new RegExp(`(\\d+)\\s*(?:${spelling.join('|')})`, 'g'), `$1${spoken}`)
    }
    return out
  }
  if (rule.type === 'ratio-colon') {
    return text.replace(
      /(\d+의제곱|\d+의세제곱|[A-Za-z]|\d+)\s*:\s*(\d+의제곱|\d+의세제곱|[A-Za-z]|\d+)/g,
      (_, left, right) => {
        const norm = (token) => token.replace(/의제곱$/, '^2').replace(/의세제곱$/, '^3')
        return speakRatio(norm(left), norm(right), rules)
      },
    )
  }
  if (rule.type === 'native-times') {
    return text.replace(/(?<!\d)(\d+)배/g, (all, n) => {
      const word = rules.times.native[n]
      return word ? `${word}${rules.times.suffix}` : all
    })
  }
  if (rule.type === 'coef-letter') {
    return text.replace(/(?<![A-Za-z])(\d+)\s*([xy])(?![A-Za-z])/g, (_, coef, variable) => {
      return `${coef}${rules.variables[variable] || variable}`
    })
  }
  if (rule.type === 'coef-four') {
    const word = rules.coefficient.fourWord
    const gap = rules.coefficient.fourGap
    const names = rules.coefficient.variables.join('|')
    return text.replace(new RegExp(`(?<!\\d)4(${names})`, 'g'), `${word}${gap}$1`)
  }
  if (rule.type === 'minus-attach') {
    const neg = rules.coefficient.negative
    const names = rules.coefficient.variables.join('|')
    return text
      .replace(new RegExp(`${neg}\\s+(${names})`, 'g'), `${neg}$1`)
      .replace(new RegExp(`${neg}\\s+(?=\\d)`, 'g'), neg)
  }
  if (rule.type === 'attach-dim') {
    const labels = rules.dimensions.labels.join('|')
    return text.replace(new RegExp(`(${labels})\\s+(\\d+)`, 'g'), `$1${rules.dimensions.separator}$2`)
  }
  return text
}

export function applyTts(text, rules) {
  let out = expandMarkers(text, rules)
  for (const rule of rules.rules || []) out = applyRule(out, rule, rules)
  return fixParticles(out)
}

export function speakLines(lines, rules) {
  return lines.map((line) => applyTts(line, rules))
}
