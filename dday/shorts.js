import templateSource from './manim/dday_short_template.py?raw'
import ttsRules from '../config/tts_rules.json'
import { examState, formatMonthDay } from './dates.js'
import { focusUnit, percentLabel, unitsInScope } from './feedback.js'
import { applyTtsRules } from './tts.js'

const CHEERS = [
  '기본 문제부터 손으로 풀어 보자.',
  '오늘 끝낸 단원은 표시해 두자.',
  '범위 끝까지 한 칸씩 가자.',
  '틀린 문제는 다시 한 번만 보자.',
]

const ACADEMY_LINE = '모세수학학원 · 청주'

export function examLabel(name) {
  if (name.includes('기말')) return '기말'
  if (name.includes('중간')) return '중간'
  return '시험'
}

const SUPERSCRIPTS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ' }

function superscript(value) {
  return [...value].map((char) => SUPERSCRIPTS[char] || char).join('')
}

export function scopePlain(scope) {
  return String(scope || '').replace(/\$([^$]+)\$/g, '$1').trim()
}

export function scopeDisplay(scope) {
  return scopePlain(scope)
    .replace(/\^\{([^{}]+)\}/g, (_, exponent) => superscript(exponent))
    .replace(/\^([0-9])/g, (_, digit) => superscript(digit))
}

export function extractLatex(scope) {
  const wrapped = String(scope || '').match(/\$([^$]+)\$/)
  if (wrapped) return wrapped[1].trim()
  const equation = String(scope || '').match(/[A-Za-z0-9\\][A-Za-z0-9\\^_{}()+\-*/=.,\s]{0,60}=[A-Za-z0-9\\^_{}()+\-*/=.,\s]{0,60}/)
  return equation ? equation[0].trim() : ''
}

function hasBatchim(text) {
  const last = String(text || '').trim().slice(-1)
  const code = last.charCodeAt(0) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}

function eulReul(phrase) {
  const text = phrase.trim()
  return `${text}${hasBatchim(text) ? '을' : '를'}`
}

function ieoda(phrase) {
  const text = phrase.trim()
  return `${text}${hasBatchim(text) ? '이야' : '야'}`
}

function cheerFor(id) {
  const total = [...String(id)].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return CHEERS[total % CHEERS.length]
}

export function narrationSentences(school, today, { includeHard = false, feedback = null } = {}) {
  const status = examState(school, today)
  const sentences = [`${school.name} ${school.examName} 안내야.`]
  if (status.kind === 'upcoming') sentences.push(`${examLabel(school.examName)}까지 ${status.days}일 남았어.`)
  else if (status.kind === 'today') sentences.push('오늘은 시험이야.')
  else sentences.push('이 시험은 끝났어.')

  const dated = school.days.filter((day) => day.subjects.trim())
  for (const day of dated.slice(0, 4)) {
    const [, month, date] = day.date.split('-').map(Number)
    sentences.push(`${month}월 ${date}일에는 ${eulReul(day.subjects.trim())} 봐.`)
  }
  if (dated.length > 4) sentences.push('이어서 시험일이 더 있어.')
  if (school.mathScope.trim()) sentences.push(`수학 범위는 ${ieoda(scopeDisplay(school.mathScope))}.`)

  const focus = includeHard ? focusUnit(unitsInScope(school.mathScope, feedback)) : null
  if (focus) {
    sentences.push(`아이들이 제일 어려워한 단원은 ${ieoda(focus.name)}.`)
    const hard = percentLabel(focus.hardRatio)
    if (hard) sentences.push(`어려움이 ${hard.replace('%', '')}퍼센트.`)
  }
  sentences.push(cheerFor(school.id))
  return sentences
}

export function buildNarration(school, today, options = {}, rules = ttsRules) {
  return applyTtsRules(narrationSentences(school, today, options).join('\n'), rules)
}

function statusLine(school, today) {
  const status = examState(school, today)
  if (status.kind === 'today') return '오늘 시험'
  if (status.kind === 'done') return '시험 끝'
  return `D-${status.days}`
}

function captionBody(school, today) {
  const lines = [`${school.name} ${school.examName}`, statusLine(school, today)]
  if (school.mathScope.trim()) lines.push(`수학 범위 ${scopeDisplay(school.mathScope)}`)
  return lines
}

export function youtubeCaption(school, today) {
  return [...captionBody(school, today), '', '모세수학'].join('\n')
}

export function promoCaption(school, today) {
  return [...captionBody(school, today), '', ACADEMY_LINE].join('\n')
}

function pythonLiteral(value) {
  return JSON.stringify(value)
}

function fillAssignments(source, values) {
  let next = source
  for (const [name, literal] of Object.entries(values)) {
    const pattern = new RegExp(`^${name} = .*$`, 'm')
    if (!pattern.test(next)) throw new Error(`template missing ${name}`)
    next = next.replace(pattern, `${name} = ${literal}`)
  }
  return next
}

function scheduleLines(school) {
  return school.days
    .filter((day) => day.subjects.trim())
    .slice(0, 4)
    .map((day) => `${formatMonthDay(day.date)} ${day.subjects.trim()}`.slice(0, 42))
}

export function fillManim(source, school, today, { academy = false } = {}) {
  const status = examState(school, today)
  const statusName = status.kind === 'upcoming' ? 'countdown' : status.kind === 'today' ? 'today' : 'done'
  let filled = fillAssignments(source, {
    SCHOOL: pythonLiteral(school.name),
    EXAM: pythonLiteral(school.examName),
    STATUS: pythonLiteral(statusName),
    DAYS: String(status.kind === 'upcoming' ? status.days : 0),
    SCOPE: pythonLiteral(scopePlain(school.mathScope).slice(0, 120)),
    SCOPE_LATEX: pythonLiteral(extractLatex(school.mathScope).slice(0, 160)),
    CHEER: pythonLiteral(cheerFor(school.id)),
    SCHEDULE: pythonLiteral(scheduleLines(school)),
    SHOW_ACADEMY: academy ? 'True' : 'False',
  })
  if (academy) {
    const slot = 'def academy_mark():\n    if not SHOW_ACADEMY:\n        return None\n    return None'
    const body = [
      'def academy_mark():',
      '    label = Text(' + pythonLiteral(ACADEMY_LINE) + ', font=FONT, font_size=32, color=GOLD)',
      '    label.to_edge(DOWN, buff=0.55)',
      '    return label',
    ].join('\n')
    if (!filled.includes(slot)) throw new Error('template missing academy slot')
    filled = filled.replace(slot, body)
  }
  return filled
}

export function youtubeManim(school, today, source = templateSource) {
  return fillManim(source, school, today, { academy: false })
}

export function promoManim(school, today, source = templateSource) {
  return fillManim(source, school, today, { academy: true })
}
