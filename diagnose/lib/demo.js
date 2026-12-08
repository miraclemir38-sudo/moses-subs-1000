import { presetSheet } from './assemble.js'

const PLAN = {
  'm2a-p1': ['right', null],
  'm2a-p2': ['wrong', 'concept'],
  'm2a-p3': ['right', null],
  'm2a-p4': ['right', null],
  'm2a-p5': ['right', null],
  'm2a-r1': ['right', null],
  'm2a-e1': ['right', null],
  'm2a-q1': ['right', null],
  'm2a-q2': ['partial', 'slip'],
  'm2a-s1': ['right', null],
  'm2a-s2': ['wrong', 'concept'],
  'm2a-f1': ['right', null],
  'm2a-m1': ['wrong', 'concept'],
  'm2a-m2': ['wrong', 'concept'],
  'm2a-b1': ['right', null],
}

function choiceInput(item, verdict, errorType) {
  if (item.kind !== 'choice' || verdict === 'blank') return ''
  if (verdict === 'right') {
    const index = item.choices.findIndex((choice) => choice.correct)
    return index >= 0 ? String(index + 1) : ''
  }
  const index = item.choices.findIndex((choice) => !choice.correct && (!errorType || choice.mistakeKind === errorType))
  return index >= 0 ? String(index + 1) : '2'
}

export function demoDraft() {
  const sheet = presetSheet('m2', 'late', 'A')
  const marks = {}
  for (const item of sheet.items) {
    const plan = PLAN[item.id] || ['blank', null]
    const [verdict, errorType] = plan
    let input = ''
    if (item.kind === 'short' && verdict === 'right') input = item.answer
    else if (item.kind === 'short' && verdict === 'partial') input = ''
    else input = choiceInput(item, verdict, errorType)
    marks[item.id] = { input, verdict, errorType }
  }
  return {
    id: 'demo',
    demo: true,
    code: sheet.code,
    grade: sheet.grade,
    term: sheet.term,
    track: sheet.track,
    name: '예시',
    note: '예시 상담 메모입니다. 이 화면의 이름과 채점은 저장되지 않습니다.',
    marks,
    createdAt: '2026-03-02T01:00:00.000Z',
  }
}
