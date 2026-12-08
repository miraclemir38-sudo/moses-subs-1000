import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { createDdayApp } from '../dday/app.js'
import { cardLines, LOGO_URL } from '../dday/card-image.js'
import { addDays, daysBetween, examState, seoulDate, sortSchools } from '../dday/dates.js'
import { buildDemo, demoFeedback } from '../dday/demo.js'
import { badgeText, focusUnit, parseFeedback, readFeedback, unitsInScope, FEEDBACK_KEY } from '../dday/feedback.js'
import { parseBoardImport } from '../dday/model.js'
import { isDdayPath } from '../dday/scope.js'
import { decodeShare, encodeShare } from '../dday/share.js'
import { buildNarration, extractLatex, promoCaption, promoManim, scopeDisplay, youtubeCaption, youtubeManim } from '../dday/shorts.js'
import { BOARD_KEY } from '../dday/storage.js'
import { applyTtsRules } from '../dday/tts.js'
import rules from '../config/tts_rules.json'
import { assetsReferencedBy, partitionAssets, precacheNames } from '../scripts/stamp-sw.mjs'

const NOW = new Date('2026-12-08T03:00:00.000Z')

function memory() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

function school(overrides = {}) {
  return {
    id: 'school-1',
    name: '예시중 2학년',
    examName: '예시 기말',
    start: '2026-12-20',
    end: '2026-12-22',
    days: [
      { date: '2026-12-20', subjects: '수학, 국어' },
      { date: '2026-12-21', subjects: '영어' },
      { date: '2026-12-22', subjects: '수학' },
    ],
    mathScope: '피타고라스, 이차함수 $y=ax^{2}+bx+c$',
    note: '',
    ...overrides,
  }
}

describe('시험 날짜', () => {
  const exam = { start: '2026-12-08', end: '2026-12-10' }

  it('한국 시간 자정, 시험 중, 끝난 뒤를 구분한다', () => {
    expect(seoulDate(new Date('2026-12-07T14:59:00.000Z'))).toBe('2026-12-07')
    expect(seoulDate(new Date('2026-12-07T15:00:00.000Z'))).toBe('2026-12-08')
    expect(examState(exam, seoulDate(new Date('2026-12-07T14:59:00.000Z')))).toEqual({ kind: 'upcoming', days: 1 })
    expect(examState(exam, seoulDate(new Date('2026-12-07T15:00:00.000Z'))).kind).toBe('today')
    expect(examState(exam, '2026-12-09').kind).toBe('today')
    expect(examState(exam, seoulDate(new Date('2026-12-10T14:59:00.000Z'))).kind).toBe('today')
    expect(examState(exam, seoulDate(new Date('2026-12-10T15:00:00.000Z'))).kind).toBe('done')
    expect(daysBetween('2026-12-08', '2026-12-20')).toBe(12)
    expect(addDays('2026-12-08', 12)).toBe('2026-12-20')
  })

  it('끝난 시험을 뒤로 보낸다', () => {
    const today = '2026-12-08'
    const schools = [
      school({ id: 'done', start: '2026-12-01', end: '2026-12-02' }),
      school({ id: 'soon', start: '2026-12-20', end: '2026-12-21' }),
      school({ id: 'now', start: '2026-12-08', end: '2026-12-09' }),
    ]
    expect(sortSchools(schools, today).map((item) => item.id)).toEqual(['now', 'soon', 'done'])
  })
})

describe('TTS 규칙', () => {
  it('설정 파일의 순서로 단위, 비, 배수, 물음을 고친다', () => {
    const text = applyTtsRules('기말까지 12일 남았어.\n비는 2:3이야.\n속도는 4배.\n12월 15일에는 수학을 봐.\n어렵지 않으면?', rules)
    expect(text).toContain('12일이니까 남았어.')
    expect(text).toContain('2대3')
    expect(text).not.toContain('2:3')
    expect(text).toContain('네 배니까.')
    expect(text).not.toContain('4배')
    expect(text).toContain('12월이니까 15일에는')
    expect(text).toContain('않으면.')
    expect(text).not.toContain('않으면?')
  })
})

describe('쇼츠 자료', () => {
  const item = school({ mathScope: '피타고라스 2:3, 응용 4배' })
  const feedback = parseFeedback(demoFeedback())

  it('남은 날을 문장으로 쓰고 어려워한 단원은 켰을 때만 넣는다', () => {
    const spoken = buildNarration(item, '2026-12-08', { includeHard: true, feedback })
    expect(spoken).toContain('기말까지 12일이니까 남았어.')
    expect(spoken).toContain('아이들이 제일 어려워한 단원은 피타고라스야.')
    expect(spoken).toContain('62퍼센트니까')
    expect(spoken).toContain('2대3')
    expect(spoken).toContain('네 배')
    const plain = buildNarration(item, '2026-12-08', { includeHard: false, feedback })
    expect(plain).not.toContain('어려워한')
    const missing = buildNarration(item, '2026-12-08', { includeHard: true, feedback: null })
    expect(missing).not.toContain('어려워한')
  })

  it('유튜브 문구와 장면에는 학원 정보와 상담 링크가 없다', () => {
    const caption = youtubeCaption(item, '2026-12-08')
    const scene = youtubeManim(item, '2026-12-08')
    for (const text of [caption, scene]) {
      expect(text).not.toMatch(/학원|청주|상담|https?:|카카오|오픈채팅/)
    }
    expect(caption).toContain('모세수학')
    expect(scene).toContain('모세수학')
    expect(scene).toContain('길이 열리고, 꿈이 보인다!')
    expect(scene).toContain('MathTex')
    expect(promoCaption(item, '2026-12-08')).toContain('모세수학학원 · 청주')
    expect(promoManim(item, '2026-12-08')).toContain('모세수학학원 · 청주')
    expect(extractLatex('$y=ax^{2}+bx+c$')).toBe('y=ax^{2}+bx+c')
    expect(scopeDisplay('$y=ax^{2}+bx+c$')).toBe('y=ax²+bx+c')
  })
})

describe('피드백 집계', () => {
  it('스키마의 비율을 읽고 범위 밖 단원은 숨긴다', () => {
    const parsed = parseFeedback(demoFeedback())
    expect(parsed.units[0]).toMatchObject({ name: '피타고라스', hardRatio: 0.62, accuracy: 0.48, suggestion: '하' })
    expect(badgeText(parsed.units[0])).toBe('어려움 62% · 정답률 48%')
    const matched = unitsInScope('피타고라스와 이차함수', parsed)
    expect(matched.map((unit) => unit.name)).toEqual(['피타고라스', '이차함수'])
    expect(focusUnit(matched).name).toBe('피타고라스')
    expect(unitsInScope('원', parsed)).toEqual([])
    expect(focusUnit([])).toBeNull()
  })

  it('숫자가 없으면 배지를 만들지 않고 퍼센트 정수는 비율로 받지 않는다', () => {
    expect(parseFeedback({ version: 1, units: [{ name: '피타고라스' }] }).units).toEqual([])
    expect(parseFeedback({ version: 2, units: [] })).toBeNull()
    expect(parseFeedback({ ...demoFeedback(), demo: true })).toBeNull()
    const derived = parseFeedback({
      version: 1,
      units: [{ name: '피타고라스', hardRatio: 62, counts: { easy: 8, mid: 11, hard: 31, like: 6 }, accuracy: 0.48 }],
    })
    expect(derived.units[0].hardRatio).toBeCloseTo(0.62)
    const storage = memory()
    expect(readFeedback(storage)).toBeNull()
    storage.setItem(FEEDBACK_KEY, '{')
    expect(readFeedback(storage)).toBeNull()
  })

  it('더 긴 단원 이름이 짧은 이름에 먹히지 않는다', () => {
    const feedback = parseFeedback({
      version: 1,
      units: [
        { name: '함수', hardRatio: 0.9, accuracy: 0.2 },
        { name: '이차함수', hardRatio: 0.2, accuracy: 0.8 },
      ],
    })
    expect(unitsInScope('이차함수', feedback).map((unit) => unit.name)).toEqual(['이차함수'])
  })
})

describe('공유 링크', () => {
  it('고른 학교만 압축하고 피드백 숫자는 담지 않는다', () => {
    const board = { showBrand: true, schools: [school(), school({ id: 'other', name: '다른학교' })] }
    const hash = encodeShare(board, ['school-1'])
    const decoded = decodeShare(`#${hash}`)
    expect(decoded.kind).toBe('view')
    expect(decoded.schools).toHaveLength(1)
    expect(decoded.schools[0].name).toBe('예시중 2학년')
    expect(decoded.showBrand).toBe(true)
    expect(JSON.stringify(decoded)).not.toMatch(/hardRatio|accuracy|feedback/)
    expect(decodeShare('#nope').kind).toBe('none')
    expect(decodeShare('#v1.%%%').kind).toBe('error')
  })
})

describe('화면', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('처음에는 빈 안내만 보여 준다', () => {
    const root = document.createElement('div')
    document.body.appendChild(root)
    createDdayApp(root, { storage: memory(), now: () => NOW, pageUrl: 'https://example.test/moses-subs-1000/dday/' })
    expect(root.querySelector('#dday-empty')).not.toBeNull()
    expect(root.textContent).toContain('학교를 추가해 주세요')
    expect(root.textContent).not.toContain('피타고라스')
    expect(root.textContent).not.toContain('62%')
    expect(root.querySelector('#dday-demo')).toBeNull()
  })

  it('예시 주소에서만 예시 일정과 난이도를 보여 준다', () => {
    const storage = memory()
    const root = document.createElement('div')
    document.body.appendChild(root)
    createDdayApp(root, { demo: true, storage, now: () => NOW, pageUrl: 'https://example.test/moses-subs-1000/dday/?demo=1' })
    expect(root.querySelector('#dday-demo').textContent).toContain('예시')
    expect(root.textContent).toContain('오늘 시험!')
    expect(root.textContent).toContain('시험 끝')
    expect(root.textContent).toContain('어려움 62% · 정답률 48%')
    expect(root.textContent).toContain('시험 전 집중 단원: 피타고라스')
    const kinds = [...root.querySelectorAll('[data-kind]')].map((card) => card.dataset.kind)
    expect(kinds).toEqual(['today', 'upcoming', 'done'])
    expect(storage.getItem(BOARD_KEY)).toBeNull()
    expect(storage.getItem(FEEDBACK_KEY)).toBeNull()
  })

  it('편집 화면은 집계 배지를 보여주고 공유 화면은 숫자를 빼 둔다', () => {
    const storage = memory()
    const item = school()
    storage.setItem(BOARD_KEY, JSON.stringify({ version: 1, showBrand: true, schools: [item] }))
    storage.setItem(FEEDBACK_KEY, JSON.stringify(demoFeedback()))
    const edit = document.createElement('div')
    document.body.appendChild(edit)
    createDdayApp(edit, { storage, now: () => NOW, pageUrl: 'https://example.test/moses-subs-1000/dday/' })
    expect(edit.querySelector('#dday-demo')).toBeNull()
    expect(edit.textContent).toContain('어려움 62% · 정답률 48%')
    expect(edit.textContent).toContain('시험 전 집중 단원: 피타고라스')

    const hash = encodeShare({ showBrand: true, schools: [item] }, [item.id])
    const view = document.createElement('div')
    document.body.appendChild(view)
    createDdayApp(view, {
      demo: true,
      hash: `#${hash}`,
      storage,
      now: () => NOW,
      pageUrl: 'https://example.test/moses-subs-1000/dday/',
    })
    expect(view.textContent).toContain('보기 전용')
    expect(view.textContent).not.toContain('어려움')
    expect(view.textContent).not.toContain('정답률')
    expect(view.textContent).not.toContain('62%')
    expect(view.querySelector('[data-action="edit"]')).toBeNull()
    expect(view.querySelector('#dday-demo')).toBeNull()
    expect(view.textContent).toContain('D-')
    expect(view.textContent).toContain('12')
  })

  it('학교를 저장하고 쇼츠 문구를 만든다', () => {
    const storage = memory()
    const root = document.createElement('div')
    document.body.appendChild(root)
    createDdayApp(root, { storage, now: () => NOW, pageUrl: 'https://example.test/moses-subs-1000/dday/' })
    root.querySelector('[data-action="add"]').click()
    fill(root, 'name', '예시중 1학년')
    fill(root, 'examName', '예시 기말')
    fill(root, 'start', '2026-12-20', 'change')
    fill(root, 'end', '2026-12-20', 'change')
    fill(root, 'mathScope', '원')
    root.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    expect(root.textContent).toContain('예시중 1학년')
    expect(root.textContent).not.toContain('62%')
    expect(JSON.parse(storage.getItem(BOARD_KEY)).schools).toHaveLength(1)

    root.querySelector('[data-action="open-shorts"]').click()
    const youtube = root.querySelector('#cap-youtube').textContent
    expect(youtube).toContain('모세수학')
    expect(youtube).not.toMatch(/학원|청주|상담|https?:/)
    expect(root.querySelector('#cap-promo').textContent).toContain('모세수학학원 · 청주')
    expect(root.querySelector('#shorts-narration').textContent).toContain('12일이니까')
  })
})

describe('저장소 경계', () => {
  it('계기판 서비스 워커는 dday 경로를 넘긴다', () => {
    expect(isDdayPath('/moses-subs-1000/dday')).toBe(true)
    expect(isDdayPath('/moses-subs-1000/dday/')).toBe(true)
    expect(isDdayPath('/moses-subs-1000/')).toBe(false)
    const sw = readFileSync('public/sw.js', 'utf8')
    expect(sw).toContain("pathname === '/moses-subs-1000/dday'")
    expect(sw).toContain("pathname.startsWith('/moses-subs-1000/dday/')")
    const manifest = JSON.parse(readFileSync('public/dday/manifest.webmanifest', 'utf8'))
    expect(manifest.scope).toBe('/moses-subs-1000/dday/')
    expect(manifest.start_url).toBe('/moses-subs-1000/dday/')
    expect(manifest.display).toBe('standalone')
    const parts = partitionAssets(['index.html', 'sw.js', 'dday/index.html', 'dday/sw.js', 'assets/app.js', 'data/history.json'])
    expect(parts.dashboard).toEqual(['index.html', 'assets/app.js'])
    expect(parts.dday).toEqual(['dday/index.html'])
    expect(assetsReferencedBy('<script src="/moses-subs-1000/assets/dday-abc.js"></script>')).toEqual(['assets/dday-abc.js'])
    expect(precacheNames({
      dashboard: ['index.html', 'assets/main.js', 'assets/poly.js', 'assets/dday.js'],
      ddayFiles: ['dday/index.html'],
      ddayRefs: ['assets/dday.js', 'assets/poly.js'],
      mainRefs: ['assets/main.js', 'assets/poly.js'],
    })).toEqual({
      dashboard: ['index.html', 'assets/main.js', 'assets/poly.js'],
      dday: ['dday/index.html', 'assets/dday.js', 'assets/poly.js'],
    })
    expect(LOGO_URL).toBe('https://i.ibb.co/FkKHd5BJ/logo.png')
    expect(cardLines(school(), { kind: 'upcoming', days: 12 }).join('\n')).not.toMatch(/교습비|수강료/)
    expect(parseBoardImport({ version: 1, schools: [] }).board.schools).toEqual([])
  })
})

function fill(root, field, value, eventName = 'input') {
  const input = root.querySelector(`[data-field="${field}"]`)
  input.value = value
  input.dispatchEvent(new Event(eventName, { bubbles: true }))
}
