import { customSheet, presetSheet, sheetFromCode } from './lib/assemble.js'
import { ERROR_TYPES, GRADES, LOGO_URL, TERMS, VERDICTS, unitsFor } from './lib/curriculum.js'
import { demoDraft } from './lib/demo.js'
import { judge } from './lib/grade.js'
import { escapeHtml, formatPercent, renderMath, seoulStamp } from './lib/markup.js'
import { buildReport } from './lib/report.js'
import { clearReports, deleteReport, loadState, rememberSheet, upsertReport, writeState } from './lib/storage.js'

const VERDICT_NAME = Object.fromEntries(VERDICTS.map((item) => [item.id, item.name]))
const ERROR_NAME = Object.fromEntries(ERROR_TYPES.map((item) => [item.id, item.name]))
const LEVEL_NAME = { low: '하', mid: '중', high: '상' }
const CIRCLED = ['①', '②', '③', '④', '⑤']

function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function canonCode(code) {
  return String(code || '').trim().replace(/\s+/g, '').toUpperCase()
}

export function createDiagnoseApp(root, options = {}) {
  const storage = options.storage || localStorage
  const now = options.now || (() => new Date())
  let state = loadState(storage)
  let home = { grade: 'm1', term: 'early', track: 'A', custom: false, units: null, code: '', codeError: '' }
  let sheetView = 'exam'
  let hideAnswers = false
  let notice = ''
  let nameError = ''

  function persist() {
    writeState(storage, state)
  }

  function route() {
    const raw = (window.location.hash || '#/').replace(/^#/, '')
    const parts = raw.split('/').filter(Boolean)
    if (parts[0] === 'sheet' && parts[1]) return { name: 'sheet', code: canonCode(parts[1]) }
    if (parts[0] === 'grade' && parts[1]) return { name: 'grade', code: canonCode(parts[1]) }
    if (parts[0] === 'report' && parts[1] === 'demo') return { name: 'report', demo: true }
    if (parts[0] === 'report' && parts[1]) return { name: 'report', id: decodeURIComponent(parts[1]) }
    if (parts[0] === 'history') return { name: 'history' }
    return { name: 'home' }
  }

  function go(hash) {
    const next = `#/${hash}`
    if (window.location.hash === next) render()
    else window.location.hash = next
  }

  function lookupSheet(code) {
    return sheetFromCode(canonCode(code), state.sheets)
  }

  function currentUnits() {
    if (home.custom && Array.isArray(home.units)) return home.units
    return unitsFor(home.grade, home.term).map((unit) => unit.id)
  }

  function blankMark() {
    return { input: '', verdict: '', errorType: '' }
  }

  function draftFor(code, { create } = {}) {
    const key = canonCode(code)
    if (!state.drafts[key] && create) {
      state.drafts[key] = {
        id: uid(),
        code: key,
        name: '',
        note: '',
        marks: {},
        createdAt: now().toISOString(),
        updatedAt: now().toISOString(),
      }
      persist()
    }
    return state.drafts[key] || null
  }

  function markOf(draft, itemId) {
    if (!draft.marks[itemId]) draft.marks[itemId] = blankMark()
    return draft.marks[itemId]
  }

  function render() {
    const current = route()
    document.body.dataset.view = current.name
    document.body.dataset.sheet = current.name === 'sheet' ? sheetView : ''
    root.innerHTML = view(current)
  }

  function view(current) {
    if (current.name === 'sheet') return sheetScreen(current.code)
    if (current.name === 'grade') return gradeScreen(current.code)
    if (current.name === 'report') return reportScreen(current)
    if (current.name === 'history') return historyScreen()
    return homeScreen()
  }

  function brand() {
    return `<div class="brand">
      <img src="${LOGO_URL}" alt="" width="72" height="56" />
      <div>
        <p class="mark">모세수학</p>
        <p class="academy">모세수학학원 · 청주</p>
      </div>
    </div>`
  }

  function homeScreen() {
    const units = unitsFor(home.grade, 'late')
    const selected = new Set(currentUnits())
    const drafts = Object.values(state.drafts)
    return `<div class="shell">
      <header class="top">${brand()}
        <div class="title-block">
          <p class="eyebrow">입학 상담</p>
          <h1>진단</h1>
        </div>
      </header>
      <p class="lead">새로 오는 학생의 단원 상태를 종이 진단지로 보고, 상담에서 어디부터 잡을지 정합니다. 풀이는 종이로 하고, 채점과 리포트는 이 기기에만 남습니다.</p>
      <section class="card">
        <h2>학년</h2>
        <div class="choice-row">${GRADES.map((grade) => `<button type="button" class="${home.grade === grade.id ? 'on' : ''}" data-action="grade" data-value="${grade.id}">${grade.name}</button>`).join('')}</div>
        <h2>시기</h2>
        <div class="choice-row">${TERMS.map((term) => `<button type="button" class="${!home.custom && home.term === term.id ? 'on' : ''}" data-action="term" data-value="${term.id}">${term.name}</button>`).join('')}</div>
        <p class="hint">${TERMS.find((term) => term.id === home.term).hint}. 단원을 직접 고르면 그 선택이 우선입니다.</p>
        <button type="button" class="textish" data-action="custom">${home.custom ? '단원 선택 닫기' : '단원 직접 고르기'}</button>
        ${home.custom ? `<div class="units">${units.map((unit) => `<label><input type="checkbox" data-unit="${unit.id}" ${selected.has(unit.id) ? 'checked' : ''} /> ${unit.role === 'prior' ? '이전' : '현재'} · ${escapeHtml(unit.name)}</label>`).join('')}</div>` : ''}
        <h2>버전</h2>
        <div class="choice-row two">${['A', 'B'].map((track) => `<button type="button" class="${home.track === track ? 'on' : ''}" data-action="track" data-value="${track}">버전 ${track}</button>`).join('')}</div>
        <p class="hint">같은 날 형제나 친구가 오면 서로 다른 버전을 주세요. 문항은 겹치지 않습니다.</p>
        <button type="button" class="primary" data-action="open-sheet">진단지 열기</button>
      </section>
      <section class="card">
        <h2>만든 진단지 채점</h2>
        <form data-form="code">
          <label for="sheet-code">진단 코드</label>
          <input id="sheet-code" name="code" value="${escapeHtml(home.code)}" placeholder="예: M2-L-A" autocapitalize="characters" />
          ${home.codeError ? `<p class="form-error">${escapeHtml(home.codeError)}</p>` : ''}
          <button type="submit" class="primary">채점 화면</button>
        </form>
      </section>
      ${drafts.length ? `<section class="card"><h2>이 기기의 채점 초안</h2><ul class="history">${drafts.map((draft) => `<li><button type="button" data-action="jump-grade" data-code="${escapeHtml(draft.code)}">${escapeHtml(draft.code)}${draft.name ? ` · ${escapeHtml(draft.name)}` : ''}</button></li>`).join('')}</ul></section>` : ''}
      <div class="toolbar">
        <button type="button" class="ghost" data-action="history">저장된 리포트</button>
        <button type="button" class="ghost" data-action="demo">예시 리포트</button>
      </div>
      <p class="fine">예시 리포트는 저장되지 않습니다. 학생 이름과 결과는 서버로 보내지 않습니다.</p>
    </div>`
  }

  function missing(code) {
    return `<div class="shell"><p class="form-error">진단 코드 ${escapeHtml(code)} 를 이 기기에서 찾을 수 없습니다. 학년과 시기를 다시 고르거나, 맞춤 단원은 진단지를 만든 기기에서 여세요.</p><button type="button" class="primary" data-action="home">처음으로</button></div>`
  }

  function sheetScreen(code) {
    const sheet = lookupSheet(code)
    if (!sheet) return missing(code)
    return `<div class="no-print toolbar shell tight">
      <button type="button" class="ghost" data-action="home">처음</button>
      <button type="button" class="ghost" data-action="sheet-view" data-value="exam">진단지</button>
      <button type="button" class="ghost" data-action="sheet-view" data-value="key">정답지</button>
      <button type="button" class="primary" data-action="print">인쇄</button>
      <button type="button" class="primary" data-action="jump-grade" data-code="${escapeHtml(sheet.code)}">이 코드로 채점</button>
    </div>
    ${examPaper(sheet)}
    ${keyPaper(sheet)}`
  }

  function paperHead(sheet, title) {
    return `<header class="paper-head">
      <img src="${LOGO_URL}" alt="" />
      <div>
        <p class="mark">모세수학</p>
        <p class="academy">모세수학학원 · 청주</p>
        <h1>${title}</h1>
      </div>
      <p class="code"><span>진단 코드</span><strong>${escapeHtml(sheet.code)}</strong></p>
    </header>
    <p class="paper-meta">${escapeHtml(sheet.gradeName)} · ${escapeHtml(sheet.termName)} · 버전 ${escapeHtml(sheet.track)} · ${sheet.minutes}분 · 계산기 없이</p>`
  }

  function examPaper(sheet) {
    return `<article class="paper paper-exam">
      ${paperHead(sheet, '입학 상담 진단지')}
      <p class="name-line">이름 ____________________</p>
      <p class="paper-note">풀이 과정을 칸 안에 적으세요. 선다형은 번호에 동그라미, 단답은 답을 칸 위에 씁니다.</p>
      <ol class="problems">${sheet.items.map((item) => `<li class="problem">
        <div class="stem">${renderMath(item.prompt)}</div>
        ${item.kind === 'choice' ? `<ol class="opts">${item.choices.map((choice, index) => `<li><span>${CIRCLED[index]}</span> ${renderMath(`$${choice.tex}$`)}</li>`).join('')}</ol>` : '<p class="short-line">답 ____________________</p>'}
        <div class="work ${item.work}"></div>
      </li>`).join('')}</ol>
      <p class="paper-foot">모세수학 · 진단 코드 ${escapeHtml(sheet.code)} · 상담용 진단지</p>
    </article>`
  }

  function keyPaper(sheet) {
    return `<article class="paper paper-key">
      ${paperHead(sheet, '교사용 정답')}
      <ol class="key-list">${sheet.items.map((item) => `<li>
        <p><strong>${item.number}.</strong> <span class="tag">${escapeHtml(item.unitName)}</span> <span class="tag">${LEVEL_NAME[item.level]}</span> ${escapeHtml(item.concept)}</p>
        <p>정답: ${item.kind === 'choice' ? `${item.choices.findIndex((choice) => choice.correct) + 1}번 ${renderMath(`$${item.choices.find((choice) => choice.correct).tex}$`)}` : escapeHtml(item.answer)}</p>
        ${item.solution.map((line) => `<p>${renderMath(line)}</p>`).join('')}
        ${item.kind === 'choice' ? item.choices.filter((choice) => !choice.correct).map((choice) => `<p class="why">${renderMath(`$${choice.tex}$`)} · ${escapeHtml(ERROR_NAME[choice.mistakeKind] || '')} · ${escapeHtml(choice.mistake)}</p>`).join('') : ''}
      </li>`).join('')}</ol>
      <p class="paper-foot">모세수학 · 진단 코드 ${escapeHtml(sheet.code)} · 학생에게 주지 않는 정답지</p>
    </article>`
  }

  function gradeScreen(code) {
    const sheet = lookupSheet(code)
    if (!sheet) return missing(code)
    const draft = draftFor(code, { create: true })
    return `<div class="shell grade">
      <header class="top no-print">${brand()}
        <div class="title-block">
          <p class="eyebrow">채점 · ${escapeHtml(sheet.code)}</p>
          <h1>${escapeHtml(sheet.gradeName)} ${escapeHtml(sheet.termName)}</h1>
        </div>
      </header>
      <label class="name-field">이름 (성 없이, 이 기기에만)
        <input data-field="name" value="${escapeHtml(draft.name)}" maxlength="20" placeholder="예: 민준" />
      </label>
      ${nameError ? `<p class="form-error">${escapeHtml(nameError)}</p>` : ''}
      <div class="toolbar">
        <button type="button" class="ghost" data-action="toggle-answers">${hideAnswers ? '정답 보기' : '정답 가리기'}</button>
        <button type="button" class="ghost" data-action="jump-sheet" data-code="${escapeHtml(sheet.code)}">진단지</button>
      </div>
      ${sheet.items.map((item) => gradeCard(item, markOf(draft, item.id))).join('')}
      <div class="dock"><button type="button" class="primary" data-action="save-report" data-code="${escapeHtml(sheet.code)}">리포트 보기</button></div>
    </div>`
  }

  function gradeCard(item, mark) {
    const judged = judge(item, mark.input)
    const manual = mark.verdict
    const autoText = !manual && judged.auto === 'right' ? '입력과 정답 일치' : !manual && judged.auto === 'wrong' ? '입력과 정답 다름' : ''
    const answer = item.kind === 'choice'
      ? `${item.choices.findIndex((choice) => choice.correct) + 1}번`
      : item.answer
    return `<section class="card grade-item" data-item="${escapeHtml(item.id)}">
      <div class="item-top"><span class="num">${item.number}</span><span class="pill">${escapeHtml(item.unitName)}</span><span class="pill">${LEVEL_NAME[item.level]}</span><span class="auto" data-auto>${escapeHtml(autoText)}</span></div>
      <div class="stem small">${renderMath(item.prompt)}</div>
      ${item.kind === 'choice'
        ? `<div class="tap">${item.choices.map((choice, index) => `<button type="button" class="choice-no ${mark.input === String(index + 1) ? 'on' : ''}" data-action="choice" data-item="${escapeHtml(item.id)}" data-value="${index + 1}" data-correct="${choice.correct ? '1' : '0'}"><b>${index + 1}</b>${renderMath(`$${choice.tex}$`)}</button>`).join('')}</div>`
        : `<input class="answer-input" data-input="${escapeHtml(item.id)}" value="${escapeHtml(mark.input)}" inputmode="text" placeholder="학생 답" />`}
      <div class="verdicts">${VERDICTS.map((itemVerdict) => `<button type="button" class="${manual === itemVerdict.id ? 'on' : ''}" data-action="verdict" data-item="${escapeHtml(item.id)}" data-value="${itemVerdict.id}">${itemVerdict.name}</button>`).join('')}</div>
      <div class="errors">${ERROR_TYPES.map((error) => `<button type="button" class="chip ${mark.errorType === error.id ? 'on' : ''}" data-action="error" data-item="${escapeHtml(item.id)}" data-value="${error.id}">${error.name}</button>`).join('')}</div>
      ${hideAnswers ? '' : `<p class="keyline">정답 ${escapeHtml(answer)}</p>`}
    </section>`
  }

  function reportScreen(current) {
    if (current.demo) {
      const draft = demoDraft()
      const sheet = lookupSheet(draft.code)
      return reportBody(sheet, draft, buildReport(sheet, draft.marks), true)
    }
    const saved = state.reports.find((item) => item.id === current.id)
    if (!saved) return missing('리포트')
    const sheet = lookupSheet(saved.code)
    if (!sheet) return missing(saved.code)
    return reportBody(sheet, saved, buildReport(sheet, saved.marks), false)
  }

  function reportBody(sheet, draft, report, demo) {
    const maxRate = 1
    return `<div class="shell report-wrap ${demo ? 'is-demo' : ''}">
      ${demo ? '<p class="demo-banner no-print">예시 데이터 · 저장되지 않습니다</p>' : ''}
      <article class="report">
        ${demo ? '<p class="demo-flag">예시 데이터</p>' : ''}
        <header class="report-head">
          <img src="${LOGO_URL}" alt="" />
          <div>
            <p class="mark">모세수학</p>
            <p class="academy">모세수학학원 · 청주</p>
            <h1>입학 상담 리포트</h1>
          </div>
        </header>
        <p class="who"><strong>${escapeHtml(draft.name || '이름 없음')}</strong> · ${escapeHtml(sheet.gradeName)} ${escapeHtml(sheet.termName)} · ${escapeHtml(sheet.code)}</p>
        <p class="when">${escapeHtml(seoulStamp(new Date(draft.createdAt || now().toISOString())))}</p>
        <section class="summary">
          <p class="level">${escapeHtml(report.level)}</p>
          <p>${formatPercent(report.percent)}% · ${report.points}/${report.total}점</p>
          <p class="style">${escapeHtml(report.style.label)}</p>
          <p>${escapeHtml(report.style.detail)}</p>
        </section>
        <h2>단원별</h2>
        <ul class="bars">${report.byUnit.map((unit) => `<li>
          <span>${unit.role === 'prior' ? '이전 · ' : ''}${escapeHtml(unit.name)}</span>
          <span class="bar" style="--w:${Math.round((unit.rate / maxRate) * 100)}%"><i></i></span>
          <b>${formatPercent(unit.rate * 100)}%</b>
        </li>`).join('')}</ul>
        <h2>난이도</h2>
        <p class="levels">${['low', 'mid', 'high'].map((level) => `${LEVEL_NAME[level]} ${report.byLevel[level].points}/${report.byLevel[level].total}`).join(' · ')}</p>
        <h2>이전 학년에서 비는 곳</h2>
        ${report.priorGaps.length ? `<ul class="gaps">${report.priorGaps.map((gap) => `<li>${escapeHtml(gap.name)} ${formatPercent(gap.rate * 100)}%</li>`).join('')}</ul>` : '<p>이전 학년 핵심은 60% 아래로 내려간 단원이 없습니다.</p>'}
        ${report.headlineMistake ? `<p class="mistake">대표 오답: ${escapeHtml(report.headlineMistake)}</p>` : ''}
        ${report.tailBlanks >= 2 ? `<p>뒤쪽 무응답이 ${report.tailBlanks}문항입니다. 시간 배분도 같이 보세요.</p>` : ''}
        <h2>추천 학습 순서</h2>
        <ol class="steps">${report.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <h2>문항</h2>
        <p class="grid">${report.results.map((result) => `<span class="cell ${result.verdict}">${result.number} ${VERDICT_NAME[result.verdict]}</span>`).join('')}</p>
        <h2>상담 메모</h2>
        ${demo ? `<p class="note-box">${escapeHtml(draft.note)}</p>` : `<textarea data-field="note" data-report="${escapeHtml(draft.id)}">${escapeHtml(draft.note || '')}</textarea>`}
        <p class="paper-foot">모세수학학원 · 진단 코드 ${escapeHtml(sheet.code)} · 이 기기에만 보관</p>
      </article>
      <div class="toolbar no-print">
        <button type="button" class="ghost" data-action="home">처음</button>
        <button type="button" class="primary" data-action="print">인쇄 / PDF</button>
      </div>
    </div>`
  }

  function historyScreen() {
    const rows = state.reports
    return `<div class="shell">
      <header class="top">${brand()}<div class="title-block"><p class="eyebrow">이 기기</p><h1>저장된 리포트</h1></div></header>
      ${notice ? `<p class="form-error">${escapeHtml(notice)}</p>` : ''}
      ${rows.length ? `<ul class="history">${rows.map((item) => `<li>
        <button type="button" data-action="open-report" data-id="${escapeHtml(item.id)}"><strong>${escapeHtml(item.name || '이름 없음')}</strong><span>${escapeHtml(item.code)} · ${escapeHtml(seoulStamp(new Date(item.updatedAt || item.createdAt)))}</span></button>
        <button type="button" class="danger" data-action="delete-report" data-id="${escapeHtml(item.id)}">삭제</button>
      </li>`).join('')}</ul>` : '<p class="hint">아직 저장된 리포트가 없습니다.</p>'}
      <div class="toolbar">
        <button type="button" class="ghost" data-action="home">처음</button>
        ${rows.length ? '<button type="button" class="danger" data-action="clear-reports">전체 삭제</button>' : ''}
      </div>
    </div>`
  }

  function saveReport(code) {
    const sheet = lookupSheet(code)
    const draft = draftFor(code, { create: true })
    if (!draft.name.trim()) {
      nameError = '리포트에 적을 이름을 먼저 입력하세요. 성은 빼고, 이 기기에만 남습니다.'
      render()
      root.querySelector('[data-field="name"]')?.focus()
      return
    }
    nameError = ''
    const report = {
      id: draft.id,
      code: sheet.code,
      grade: sheet.grade,
      term: sheet.term,
      track: sheet.track,
      name: draft.name.trim(),
      note: draft.note || '',
      marks: draft.marks,
      createdAt: draft.createdAt,
      updatedAt: now().toISOString(),
    }
    state = upsertReport(state, report)
    persist()
    go(`report/${encodeURIComponent(report.id)}`)
  }

  function onClick(event) {
    const target = event.target.closest('[data-action]')
    if (!target) return
    const action = target.dataset.action
    if (action === 'home') return go('')
    if (action === 'history') return go('history')
    if (action === 'demo') return go('report/demo')
    if (action === 'grade') {
      home.grade = target.dataset.value
      home.custom = false
      home.units = null
      return render()
    }
    if (action === 'term') {
      home.term = target.dataset.value
      home.custom = false
      home.units = null
      return render()
    }
    if (action === 'track') {
      home.track = target.dataset.value
      return render()
    }
    if (action === 'custom') {
      home.custom = !home.custom
      home.units = home.custom ? unitsFor(home.grade, home.term).map((unit) => unit.id) : null
      return render()
    }
    if (action === 'open-sheet') {
      const units = currentUnits()
      const sheet = home.custom ? customSheet(home.grade, home.track, units) : presetSheet(home.grade, home.term, home.track)
      state = rememberSheet(state, sheet)
      persist()
      sheetView = 'exam'
      return go(`sheet/${sheet.code}`)
    }
    if (action === 'sheet-view') {
      sheetView = target.dataset.value
      return render()
    }
    if (action === 'print') {
      document.body.dataset.print = route().name === 'sheet' ? sheetView : 'report'
      window.print()
      return
    }
    if (action === 'jump-grade') return go(`grade/${canonCode(target.dataset.code)}`)
    if (action === 'jump-sheet') {
      sheetView = 'exam'
      return go(`sheet/${canonCode(target.dataset.code)}`)
    }
    if (action === 'choice') {
      const draft = draftFor(route().code, { create: true })
      const mark = markOf(draft, target.dataset.item)
      mark.input = target.dataset.value
      mark.verdict = ''
      draft.updatedAt = now().toISOString()
      persist()
      return render()
    }
    if (action === 'verdict') {
      const draft = draftFor(route().code, { create: true })
      const mark = markOf(draft, target.dataset.item)
      mark.verdict = mark.verdict === target.dataset.value ? '' : target.dataset.value
      draft.updatedAt = now().toISOString()
      persist()
      return render()
    }
    if (action === 'error') {
      const draft = draftFor(route().code, { create: true })
      const mark = markOf(draft, target.dataset.item)
      mark.errorType = mark.errorType === target.dataset.value ? '' : target.dataset.value
      draft.updatedAt = now().toISOString()
      persist()
      return render()
    }
    if (action === 'toggle-answers') {
      hideAnswers = !hideAnswers
      return render()
    }
    if (action === 'save-report') return saveReport(target.dataset.code)
    if (action === 'open-report') return go(`report/${encodeURIComponent(target.dataset.id)}`)
    if (action === 'delete-report') {
      state = deleteReport(state, target.dataset.id)
      persist()
      notice = ''
      return render()
    }
    if (action === 'clear-reports') {
      if (window.confirm('이 기기의 진단 리포트와 채점 초안을 모두 지울까요?')) {
        state = clearReports(state)
        persist()
        notice = '이 기기의 진단 기록을 지웠습니다.'
      }
      return render()
    }
    return undefined
  }

  function onInput(event) {
    const field = event.target.dataset.field
    const itemId = event.target.dataset.input
    const current = route()
    if (field === 'name' && current.name === 'grade') {
      const draft = draftFor(current.code, { create: true })
      draft.name = event.target.value
      draft.updatedAt = now().toISOString()
      persist()
      return
    }
    if (field === 'note') {
      const saved = state.reports.find((item) => item.id === event.target.dataset.report)
      if (!saved) return
      saved.note = event.target.value
      saved.updatedAt = now().toISOString()
      const draft = state.drafts[saved.code]
      if (draft) draft.note = saved.note
      persist()
      return
    }
    if (!itemId || current.name !== 'grade') return
    const draft = draftFor(current.code, { create: true })
    const mark = markOf(draft, itemId)
    mark.input = event.target.value
    mark.verdict = ''
    draft.updatedAt = now().toISOString()
    persist()
    const sheet = lookupSheet(current.code)
    const item = sheet?.items.find((entry) => entry.id === itemId)
    const card = event.target.closest('.grade-item')
    if (!item || !card) return
    const judged = judge(item, mark.input)
    const auto = card.querySelector('[data-auto]')
    if (auto) auto.textContent = judged.auto === 'right' ? '입력과 정답 일치' : judged.auto === 'wrong' ? '입력과 정답 다름' : ''
    card.querySelectorAll('[data-action="verdict"]').forEach((button) => button.classList.remove('on'))
  }

  function onChange(event) {
    if (!event.target.dataset.unit) return
    const boxes = [...root.querySelectorAll('[data-unit]')]
    home.units = boxes.filter((box) => box.checked).map((box) => box.dataset.unit)
    home.custom = true
  }

  function onSubmit(event) {
    const form = event.target.closest('[data-form="code"]')
    if (!form) return
    event.preventDefault()
    const code = canonCode(new FormData(form).get('code'))
    home.code = code
    if (!lookupSheet(code)) {
      home.codeError = '코드를 찾지 못했습니다. 진단지에 적힌 코드와 같은지 보세요.'
      render()
      return
    }
    home.codeError = ''
    go(`grade/${code}`)
  }

  window.addEventListener('hashchange', render)
  window.addEventListener('afterprint', () => {
    document.body.dataset.print = ''
  })
  root.addEventListener('click', onClick)
  root.addEventListener('input', onInput)
  root.addEventListener('change', onChange)
  root.addEventListener('submit', onSubmit)
  render()

  return {
    destroy() {
      window.removeEventListener('hashchange', render)
      root.removeEventListener('click', onClick)
      root.removeEventListener('input', onInput)
      root.removeEventListener('change', onChange)
      root.removeEventListener('submit', onSubmit)
    },
  }
}

const root = document.querySelector('#app')
if (root) createDiagnoseApp(root)
