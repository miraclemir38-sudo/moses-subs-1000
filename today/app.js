import { getUnit, grades, listUnits } from './lib/catalog.js'
import { dailyProblem, practiceProblem, todayDate } from './lib/daily.js'
import {
  SUMMARY_KEY,
  applyLevel,
  canSubmitForm,
  emptySummary,
  encodeFeedback,
  exampleSummary,
  ingestCode,
  reactionsPayload,
  refreshSuggestions,
  submitForm,
} from './lib/feedback.js'
import { isCorrect } from './lib/grade.js'
import { LEVEL_NAME, formatLevels, parseLevels, stepLevel, suggest } from './lib/levels.js'
import { buildCaptions, buildShorts, captionsMarkdown, narrationScript, scriptMarkdown, shortsMarkdown } from './lib/publish.js'
import { addAttempt, emptyRecord, parentSummary, parentText, streak, totals } from './lib/record.js'

const RECORD_KEY = 'moses-today-record-v1'
const REACTION_KEY = 'moses-today-reactions-v1'
const LEVEL_KEY = 'moses-today-levels-v1'
const FORM_KEY = 'moses-today-form-v1'

const params = new URLSearchParams(location.search)
const root = document.querySelector('#app')

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
}

function koreanDate(iso) {
  const [year, month, day] = iso.split('-')
  return `${year}년 ${Number(month)}월 ${Number(day)}일`
}

function partsHtml(parts) {
  return (parts || [])
    .map((part) => {
      if (part.t !== 'tex') return esc(part.v)
      return `<span class="tex" data-tex="${esc(part.v)}">${esc(part.plain || '')}</span>`
    })
    .join('')
}

function paintTex(scope) {
  if (!globalThis.katex) return
  scope.querySelectorAll('[data-tex]').forEach((node) => {
    globalThis.katex.render(node.dataset.tex, node, { throwOnError: false })
  })
}

function emptyReactions() {
  return { version: 1, exportId: '', items: [] }
}

const configPromise = Promise.all([
  fetch('./config/tts_rules.json').then((res) => res.json()),
  fetch('./config/academy.json').then((res) => res.json()),
  fetch('./config/feedback.json').then((res) => res.json()),
])

const state = {
  teacher: params.get('teacher') === '1',
  demo: params.get('demo') === '1',
  date: todayDate(),
  record: { ...emptyRecord(), ...load(RECORD_KEY, emptyRecord()) },
  reactions: { ...emptyReactions(), ...load(REACTION_KEY, emptyReactions()) },
  levels: load(LEVEL_KEY, {}),
  form: load(FORM_KEY, null),
  summary: load(SUMMARY_KEY, emptySummary()),
  screen: params.get('teacher') === '1' ? 'teacher' : 'today',
  tab: 'script',
  attempt: 0,
  phase: 'ask',
  settled: false,
  practice: null,
  draft: '',
  toast: '',
  code: '',
  qr: '',
  scanning: false,
  rules: null,
  academy: null,
  feedbackConfig: null,
}

configPromise.then(([rules, academy, feedbackConfig]) => {
  state.rules = rules
  state.academy = academy
  state.feedbackConfig = feedbackConfig
  if (!state.form) state.form = structuredClone(feedbackConfig.form)
  const urlLevels = parseLevels(params.get('lv'))
  state.levels = { ...state.levels, ...urlLevels }
  save(LEVEL_KEY, state.levels)
  const formCode = params.get('form')
  if (formCode && globalThis.LZString) {
    try {
      const text = globalThis.LZString.decompressFromEncodedURIComponent(formCode)
      const parsed = JSON.parse(text)
      if (parsed?.actionUrl) {
        state.form = parsed
        save(FORM_KEY, state.form)
      }
    } catch {
      /* 주소의 폼 설정이 아니면 무시한다 */
    }
  }
  const gradeFromUrl = params.get('grade')
  if (grades.some((grade) => grade.id === gradeFromUrl)) {
    state.record.gradeId = gradeFromUrl
    const units = listUnits(gradeFromUrl)
    if (!units.some((unit) => unit.id === state.record.unitId)) state.record.unitId = units[0]?.id || state.record.unitId
  }
  const unitFromUrl = params.get('unit')
  if (unitFromUrl && getUnit(unitFromUrl)) {
    state.record.unitId = unitFromUrl
    state.record.gradeId = getUnit(unitFromUrl).grade
  }
  if (params.get('lock') === '1' && getUnit(state.record.unitId)) state.record.locked = true
  if (state.teacher && params.get('unlock') === '1') state.record.locked = false
  if (!getUnit(state.record.unitId)) state.record.unitId = 'm2-rational'
  const selected = getUnit(state.record.unitId)
  if (selected) state.record.gradeId = selected.grade
  save(RECORD_KEY, state.record)
  syncAttempt()
  render()
  registerWorker()
}).catch(() => {
  root.textContent = '설정을 불러오지 못했습니다. 다시 열어 주세요.'
})

function registerWorker() {
  const host = location.hostname
  const local = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0'
  if (!local && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {})
  }
}

function levelOf(unitId, typeId) {
  return state.levels[`${unitId}/${typeId}`] || 'mid'
}

function probe(attempt = state.attempt) {
  return dailyProblem({
    date: state.date,
    unitId: state.record.unitId,
    attempt,
    level: 'mid',
  })
}

function currentProblem() {
  if (state.practice) return state.practice
  if (!listUnits(state.record.gradeId).some((unit) => unit.id === state.record.unitId)) return null
  const unit = getUnit(state.record.unitId)
  if (!unit) return null
  const first = probe(0)
  return dailyProblem({
    date: state.date,
    unitId: state.record.unitId,
    attempt: state.attempt,
    level: levelOf(state.record.unitId, first.typeId),
  })
}

function syncAttempt() {
  state.practice = null
  const day = state.record.days[state.date]
  if (!day || day.unitId !== state.record.unitId || !day.attempts?.length) {
    state.attempt = 0
    state.phase = 'ask'
    state.settled = false
    return
  }
  const solved = day.attempts.some((item) => item.correct)
  if (solved || day.attempts.length >= 3) {
    state.attempt = day.attempts.length - 1
    state.phase = 'result'
    state.settled = true
    return
  }
  state.attempt = day.attempts.length
  state.phase = 'ask'
  state.settled = false
}

function reactionFor(problem) {
  const id = `${state.date}|${problem.typeId}|${state.attempt}|${state.practice ? 'practice' : 'daily'}`
  return state.reactions.items.find((item) => item.id === id) || null
}

function upsertReaction(problem, patch) {
  const id = `${state.date}|${problem.typeId}|${state.attempt}|${state.practice ? 'practice' : 'daily'}`
  const items = state.reactions.items.filter((item) => item.id !== id)
  const prev = state.reactions.items.find((item) => item.id === id) || {
    id,
    unitId: problem.unitId,
    typeId: problem.typeId,
    date: state.date,
    attempt: state.attempt,
    correct: Boolean(state.lastCorrect),
    ease: '',
    like: false,
  }
  const day = state.record.days[state.date]
  const last = day?.attempts?.[day.attempts.length - 1]
  const next = { ...prev, ...patch, correct: last ? last.correct : prev.correct }
  items.push(next)
  state.reactions = { version: 1, exportId: '', items }
  save(REACTION_KEY, state.reactions)
  if (patch.ease || patch.like) {
    submitForm(state.form, next).catch(() => {})
  }
}

function showToast(text) {
  state.toast = text
  render()
  setTimeout(() => {
    if (state.toast === text) {
      state.toast = ''
      const node = root.querySelector('.toast')
      if (node) node.remove()
    }
  }, 1600)
}

function render() {
  const problem = state.screen === 'today' || state.screen === 'teacher' ? currentProblem() : null
  root.innerHTML = `
    <main class="shell ${state.teacher ? 'teacher' : ''}" id="${state.teacher ? 'teacher-tools' : 'screen-' + state.screen}">
      ${state.demo ? '<p class="demo-banner">예시 · 집계 숫자는 가짜입니다</p>' : ''}
      ${header()}
      ${state.record.locked && !state.teacher ? `<p class="lock-banner">이번 주 단원 · ${esc(getUnit(state.record.unitId)?.name || '')}</p>` : ''}
      ${body(problem)}
      ${state.teacher ? '' : nav()}
      ${state.toast ? `<p class="toast">${esc(state.toast)}</p>` : ''}
    </main>`
  paintTex(root)
}

function header() {
  return `<header class="top">
    <div class="brand">
      <img src="./logo.png" alt="모세수학학원 로고" />
      <div class="wordmark">
        <span class="gold-line" aria-hidden="true"></span>
        <div>
          <p class="mark">모세수학</p>
          <h1>오늘의 한 문제</h1>
        </div>
      </div>
    </div>
    <p class="date">${esc(koreanDate(state.date))}</p>
  </header>`
}

function nav() {
  const items = [
    ['today', '오늘'],
    ['record', '기록'],
    ['wrong', '오답'],
    ['parent', '학부모'],
    ['settings', '설정'],
  ]
  return `<nav class="nav">${items
    .map(([id, label]) => `<button type="button" data-action="nav" data-screen="${id}" class="${state.screen === id ? 'on' : ''}">${label}</button>`)
    .join('')}</nav>`
}

function body(problem) {
  if (state.screen === 'teacher') return teacher(problem)
  if (state.screen === 'record') return recordScreen()
  if (state.screen === 'wrong') return wrongScreen()
  if (state.screen === 'parent') return parentScreen()
  if (state.screen === 'settings') return settingsScreen()
  return todayScreen(problem)
}

function gradeBar() {
  return `<div class="segment" role="tablist" aria-label="학년">${grades
    .map(
      (grade) =>
        `<button type="button" role="tab" data-action="pick-grade" data-grade="${grade.id}" class="${state.record.gradeId === grade.id ? 'on' : ''}" aria-selected="${state.record.gradeId === grade.id ? 'true' : 'false'}">${grade.name}</button>`,
    )
    .join('')}</div>`
}

function unitPicker() {
  if (state.record.locked) return ''
  const units = listUnits(state.record.gradeId)
  if (!units.length) return ''
  const options = units
    .map((unit) => `<option value="${unit.id}" ${state.record.unitId === unit.id ? 'selected' : ''}>${esc(unit.name)}</option>`)
    .join('')
  return `<label class="unit-label" for="today-unit">단원</label><select id="today-unit" class="unit-select">${options}</select>`
}

function todayScreen(problem) {
  if (!problem) {
    return `<section class="hero card" id="problem-card">${gradeBar()}${unitPicker()}<p class="empty">이 학년의 단원을 고르면 오늘 문제가 나와요.</p></section>`
  }
  const day = state.record.days[state.date]
  const last = !state.practice && day?.attempts?.length ? day.attempts[day.attempts.length - 1] : null
  const showResult = state.phase === 'result'
  const reaction = showResult ? reactionFor(problem) : null
  const gradeName = grades.find((grade) => grade.id === state.record.gradeId)?.name || ''
  const levelName = LEVEL_NAME[problem.level] || problem.level
  return `<section class="hero card" id="problem-card">
    ${gradeBar()}
    <div class="chips">
      <span class="chip">${esc(koreanDate(state.date))}</span>
      <span class="chip gold">${esc(gradeName)}</span>
      <span class="chip mint">${esc(levelName)}</span>
      <span class="chip">${esc(problem.unitName)}</span>
      ${state.attempt > 0 && !state.practice ? '<span class="chip twin" id="twin-flag">쌍둥이</span>' : ''}
      ${state.practice ? '<span class="chip twin">연습</span>' : ''}
    </div>
    ${unitPicker()}
    <p class="kicker">${esc(problem.typeName)}</p>
    <p class="stem">${partsHtml(problem.parts)}</p>
    ${problem.figure || ''}
    ${showResult ? resultBlock(problem, last) : askBlock(problem)}
    ${showResult ? reactionBlock(reaction) : ''}
  </section>`
}

function askBlock(problem) {
  if (problem.mode === 'choice') {
    return `<div class="choices">${problem.choices
      .map(
        (choice, index) =>
          `<button type="button" class="choice" data-action="choice" data-index="${index}">${
            choice.tex ? `<span class="tex" data-tex="${esc(choice.tex)}">${esc(choice.label)}</span>` : esc(choice.label)
          }</button>`,
      )
      .join('')}</div>`
  }
  return `<form data-action="short">
    <input class="answer-input" id="answer" name="answer" inputmode="text" autocomplete="off" placeholder="정답을 입력하세요" aria-label="정답" />
    <button class="primary" type="submit">채점하기</button>
  </form>`
}

function resultBlock(problem, last) {
  const correct = state.practice ? state.practiceCorrect : last?.correct
  const lines = problem.explanation
    .map((line) => `<p>${esc(line.text)}${line.tex ? ` <span class="tex" data-tex="${esc(line.tex)}"></span>` : ''}</p>`)
    .join('')
  const canTwin = !state.practice && !correct && state.attempt < 2 && !state.settled
  return `<div class="result ${correct ? 'ok' : 'bad'}">
    <h2>${correct ? '맞았어요' : '이번엔 아니에요'}</h2>
    ${lines}
    ${canTwin ? '<button type="button" class="primary" data-action="twin">쌍둥이 문제 풀기</button>' : ''}
    ${state.practice ? '<button type="button" class="ghost" data-action="back-today">오늘 문제로</button>' : ''}
    ${state.settled && !correct && !state.practice ? '<p class="hint">오늘은 여기까지예요. 해설을 다시 읽어 보세요.</p>' : ''}
  </div>`
}

function reactionBlock(reaction) {
  const ease = reaction?.ease || ''
  return `<div>
    <p class="hint">한 번만 누르면 익명으로 남아요. 이름은 받지 않아요.</p>
    <div class="react">
      ${['easy', '쉬움', 'ok', '보통', 'hard', '어려움'].reduce((html, item, index, list) => {
        if (index % 2) return html
        const id = list[index]
        const label = list[index + 1]
        return `${html}<button type="button" data-action="ease" data-ease="${id}" class="${ease === id ? 'on' : ''}">${label}</button>`
      }, '')}
    </div>
    <button type="button" class="like ${reaction?.like ? 'on' : ''}" data-action="like">좋아요</button>
    <button type="button" class="ghost" data-action="send">선생님께 보내기</button>
    ${state.code ? `<div class="code">${esc(state.code)}</div><div class="qr">${state.qr}</div><button type="button" class="primary" data-action="copy-code">코드 복사</button>` : ''}
  </div>`
}

function recordScreen() {
  const stat = totals(state.record)
  const run = streak(state.record, state.date)
  const units = listUnits(state.record.gradeId)
    .map((unit) => {
      const row = stat.units[unit.id] || { attempted: 0, correct: 0 }
      const rate = row.attempted ? Math.round((row.correct / row.attempted) * 100) : 0
      return `<p class="stat"><strong>${esc(unit.name)}</strong> ${row.correct}/${row.attempted} · ${rate}%</p>`
    })
    .join('')
  return `<section class="card">
    <h2>기록</h2>
    <p class="big">${run}</p>
    <p class="stat">연속 출석</p>
    <p class="stat">맞힌 수 ${stat.correct} · 푼 수 ${stat.attempted}</p>
    <div class="block"><h2>단원별 정답률</h2>${units}</div>
  </section>`
}

function wrongScreen() {
  if (!state.record.wrongs.length) return '<section class="card"><h2>오답</h2><p class="empty">틀린 문제가 아직 없어요.</p></section>'
  const items = state.record.wrongs
    .map(
      (item, index) => `<article class="scene">
        <p>${esc(item.stem)}</p>
        <p class="stat">내 답 ${esc(item.given)} · 정답 ${esc(item.answer)}</p>
        <button type="button" class="ghost" data-action="practice" data-unit="${esc(item.unitId)}" data-type="${esc(item.typeId)}" data-index="${index}">같은 유형 다시</button>
      </article>`,
    )
    .join('')
  return `<section class="card"><h2>틀린 문제</h2>${items}</section>`
}

function parentScreen() {
  const card = parentSummary(state.record, state.date)
  const name = card.name || '이름 없음'
  const cells = card.days
    .map((day) => `<span class="day ${day.mark}">${Number(day.date.slice(-2))}</span>`)
    .join('')
  return `<section class="card" id="parent-card">
    <p class="eyebrow">학부모에게 보여 주기</p>
    <h2>${esc(name)}</h2>
    <p class="big">${card.rate}%</p>
    <p class="stat">최근 30일 정답률 · ${card.correct}/${card.attempted}</p>
    <p class="stat">연속 출석 ${card.streak}일 · 출석 ${card.attended}일</p>
    <div class="calendar" aria-label="최근 30일">${cells}</div>
    <button type="button" class="primary" data-action="save-parent">이미지로 저장</button>
    <button type="button" class="ghost" data-action="copy-parent">텍스트 복사</button>
  </section>`
}

function settingsScreen() {
  const gradeOptions = grades
    .map((grade) => `<option value="${grade.id}" ${state.record.gradeId === grade.id ? 'selected' : ''}>${grade.name}</option>`)
    .join('')
  const units = listUnits(state.record.gradeId)
  const unitOptions = units
    .map((unit) => `<option value="${unit.id}" ${state.record.unitId === unit.id ? 'selected' : ''}>${esc(unit.name)}</option>`)
    .join('')
  return `<section class="card">
    <h2>설정</h2>
    <label class="stat" for="student-name">이 폰에만 저장되는 이름</label>
    <input class="text-input" id="student-name" value="${esc(state.record.studentName)}" maxlength="20" />
    <label class="stat" for="grade">학년</label>
    <select id="grade">${gradeOptions}</select>
    ${
      state.record.locked
        ? `<p class="hint">이번 주 단원은 ${esc(getUnit(state.record.unitId)?.name || '')}으로 고정되어 있어요.</p>`
        : units.length
          ? `<label class="stat" for="unit">단원</label><select id="unit">${unitOptions}</select>`
          : '<p class="empty">이 학년 단원을 아직 찾지 못했어요.</p>'
    }
    <button type="button" class="primary" data-action="save-settings">저장</button>
    <button type="button" class="ghost" data-action="clear-record">풀이 기록 지우기</button>
    <button type="button" class="ghost" data-action="clear-reactions">반응 기록 지우기</button>
    <p class="hint">홈 화면에 추가하면 앱처럼 열립니다. 안드로이드는 메뉴의 앱 설치, 아이폰은 공유의 홈 화면에 추가를 누르세요.</p>
  </section>`
}

function teacher(problem) {
  const tabs = [
    ['script', '대본'],
    ['shorts', '쇼츠'],
    ['posts', '문구'],
    ['feedback', '피드백'],
  ]
  return `${todayScreen(problem)}
    <div class="tabs">${tabs
      .map(([id, label]) => `<button type="button" class="tab ${state.tab === id ? 'on' : ''}" data-action="tab" data-tab="${id}">${label}</button>`)
      .join('')}</div>
    ${state.tab === 'feedback' ? feedbackTab() : toolTab(problem)}
    <p class="hint"><a href="${esc(studentLink())}">학생 화면</a></p>`
}

function toolTab(problem) {
  if (!problem || !state.rules) return ''
  if (state.tab === 'script') {
    const lines = narrationScript(problem, state.rules)
    return `<section class="card" id="script-preview"><h2>나레이션 대본</h2>
      ${lines.map((line, index) => `<p class="script">${index + 1}. ${esc(line)}</p>`).join('')}
      <button type="button" class="primary" data-action="copy-doc" data-doc="script">복사</button>
      <button type="button" class="ghost" data-action="download-doc" data-doc="script">.md 다운로드</button>
    </section>`
  }
  if (state.tab === 'shorts') {
    const board = buildShorts(problem, state.rules)
    return `<section class="card"><h2>쇼츠 구성안 · ${board.seconds}초</h2>
      <p class="suggest">첫 3초 후킹: ${esc(board.hook)}</p>
      ${board.scenes
        .map(
          (scene) => `<article class="scene">
            <strong>${scene.start}초–${scene.end}초</strong>
            <p>화면: ${esc(scene.visual)}</p>
            <p>자막: ${esc(scene.caption)}</p>
            <p>나레이션: ${esc(scene.narration)}</p>
          </article>`,
        )
        .join('')}
      <button type="button" class="primary" data-action="copy-doc" data-doc="shorts">복사</button>
      <button type="button" class="ghost" data-action="download-doc" data-doc="shorts">.md 다운로드</button>
    </section>`
  }
  const captions = buildCaptions(problem, state.academy)
  return `<section class="card"><h2>게시 문구</h2>
    <h3>인스타·당근·네이버 플레이스</h3>
    <pre class="post">${esc(captions.place)}</pre>
    <button type="button" class="primary" data-action="copy-doc" data-doc="place">이 판 복사</button>
    <h3>유튜브 쇼츠</h3>
    <pre class="post">${esc(captions.youtube)}</pre>
    <button type="button" class="primary" data-action="copy-doc" data-doc="youtube">이 판 복사</button>
    <button type="button" class="ghost" data-action="download-doc" data-doc="posts">.md 다운로드</button>
  </section>`
}

function feedbackTab() {
  const thresholds = state.feedbackConfig.thresholds
  const real = refreshSuggestions(state.summary.demo ? emptySummary() : state.summary, thresholds)
  const example = state.demo ? exampleSummary() : null
  if (example) {
    for (const [key, stat] of Object.entries(example.detail)) {
      if (state.levels[key]) stat.level = state.levels[key]
      stat.suggestion = suggest(stat, stat.level, thresholds)
    }
  }
  return `<section class="card" id="feedback-panel">
    <h2>피드백 집계</h2>
    <p class="hint">학생 코드를 한 줄에 하나씩 붙여 넣으세요. 같은 코드는 한 번만 셉니다.</p>
    <textarea id="codes" placeholder="피드백 코드"></textarea>
    <button type="button" class="primary" data-action="ingest">모으기</button>
    <button type="button" class="ghost" data-action="scan">QR 스캔</button>
    ${state.scanning ? '<div class="video-wrap"><video id="scan-video" playsinline autoplay muted></video></div><button type="button" class="ghost" data-action="stop-scan">스캔 멈추기</button>' : ''}
    ${example ? `<div class="block"><p class="demo-banner">예시</p>${typeList(example, true)}</div>` : ''}
    <div class="block"><h2>이 브라우저에 모은 것</h2>${real.detail && Object.keys(real.detail).length ? typeList(real, false) : '<p class="empty">아직 없어요.</p>'}</div>
    <div class="block">
      <h2>학생 링크</h2>
      <p class="code" id="share-link">${esc(weekLink())}</p>
      <button type="button" class="primary" data-action="copy-link">링크 복사</button>
      <button type="button" class="ghost" data-action="export-levels">난이도 JSON 내보내기</button>
      <label class="ghost">JSON 가져오기<input id="import-levels" type="file" accept="application/json" hidden /></label>
    </div>
    <div class="block">
      <h2>구글 폼</h2>
      <p class="hint">비워 두면 자동 전송하지 않아요. 이 브라우저에만 저장됩니다.</p>
      <input class="text-input" id="form-url" placeholder="https://docs.google.com/forms/..." value="${esc(state.form.actionUrl || '')}" />
      <input class="text-input" id="form-unit" placeholder="단원 entry ID" value="${esc(state.form.entries?.unitId || '')}" />
      <input class="text-input" id="form-type" placeholder="유형 entry ID" value="${esc(state.form.entries?.typeId || '')}" />
      <input class="text-input" id="form-date" placeholder="날짜 entry ID" value="${esc(state.form.entries?.date || '')}" />
      <input class="text-input" id="form-correct" placeholder="맞음 entry ID" value="${esc(state.form.entries?.correct || '')}" />
      <input class="text-input" id="form-ease" placeholder="난이도감 entry ID" value="${esc(state.form.entries?.ease || '')}" />
      <input class="text-input" id="form-like" placeholder="좋아요 entry ID" value="${esc(state.form.entries?.like || '')}" />
      <button type="button" class="primary" data-action="save-form">폼 설정 저장</button>
    </div>
  </section>`
}

function typeList(summary, demo) {
  return Object.entries(summary.detail || {})
    .map(([key, stat]) => {
      const ease = stat.easy + stat.ok + stat.hard
      const rate = stat.answered ? Math.round((stat.correct / stat.answered) * 100) : 0
      const width = (count) => (ease ? Math.round((count / ease) * 100) : 0)
      const next = stat.suggestion === 'down' ? stepLevel(stat.level, 'down') : stepLevel(stat.level, 'up')
      const advice =
        stat.suggestion === 'insufficient'
          ? '아직 표본 적음'
          : stat.suggestion === 'down'
            ? `한 단계 낮추기 (${LEVEL_NAME[stat.level]} → ${LEVEL_NAME[next]})`
            : stat.suggestion === 'up'
              ? `한 단계 올리기 (${LEVEL_NAME[stat.level]} → ${LEVEL_NAME[next]})`
              : '이 수준을 유지'
      return `<article class="scene">
        <strong>${esc(stat.unitName)} · ${esc(stat.typeName)}</strong>
        <p class="stat">수준 ${LEVEL_NAME[stat.level] || '중'} · 정답률 ${rate}% · 좋아요 ${stat.like}</p>
        <div class="meter" aria-hidden="true">
          <span class="easy" style="width:${width(stat.easy)}%"></span>
          <span class="ok" style="width:${width(stat.ok)}%"></span>
          <span class="hard" style="width:${width(stat.hard)}%"></span>
        </div>
        <p class="stat">쉬움 ${stat.easy} · 보통 ${stat.ok} · 어려움 ${stat.hard}</p>
        <p class="suggest">${advice}</p>
        ${
          stat.suggestion === 'up' || stat.suggestion === 'down'
            ? `<button type="button" class="primary" data-action="apply" data-key="${esc(key)}" data-level="${next}" data-demo="${demo ? '1' : '0'}">적용</button>`
            : ''
        }
      </article>`
    })
    .join('')
}

function studentLink() {
  const url = new URL(location.href)
  url.searchParams.delete('teacher')
  url.searchParams.delete('demo')
  return `${url.pathname}${url.search}`
}

function weekLink() {
  const url = new URL(location.href)
  url.searchParams.delete('teacher')
  url.searchParams.delete('demo')
  url.searchParams.set('unit', state.record.unitId)
  url.searchParams.set('lock', '1')
  const levels = formatLevels(state.levels)
  if (levels) url.searchParams.set('lv', levels)
  else url.searchParams.delete('lv')
  if (canSubmitForm(state.form) && globalThis.LZString) {
    url.searchParams.set('form', encodeFeedback(state.form, globalThis.LZString))
  } else url.searchParams.delete('form')
  return url.toString()
}

function docText(kind, problem) {
  if (kind === 'script') return scriptMarkdown(problem, state.rules)
  if (kind === 'shorts') return shortsMarkdown(problem, state.rules)
  if (kind === 'place') return buildCaptions(problem, state.academy).place
  if (kind === 'youtube') return buildCaptions(problem, state.academy).youtube
  return captionsMarkdown(problem, state.academy)
}

function download(filename, text) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    showToast('복사했어요')
  } catch {
    showToast('복사하지 못했어요')
  }
}

function makeCode() {
  const recent = state.reactions.items.slice(-20)
  if (!recent.length) {
    showToast('보낼 반응이 없어요')
    return
  }
  if (!state.reactions.exportId) {
    state.reactions.exportId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    save(REACTION_KEY, state.reactions)
  }
  const payload = reactionsPayload(recent, state.reactions.exportId)
  state.code = encodeFeedback(payload, globalThis.LZString)
  state.qr = ''
  try {
    const qr = globalThis.qrcode(0, 'M')
    qr.addData(state.code)
    qr.make()
    state.qr = qr.createSvgTag(4, 2)
  } catch {
    state.qr = ''
  }
  render()
}

let scanTimer = 0
let scanStream = null

async function startScan() {
  state.scanning = true
  render()
  const video = root.querySelector('#scan-video')
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    video.srcObject = scanStream
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    scanTimer = window.setInterval(() => {
      if (!video.videoWidth || !globalThis.jsQR) return
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0)
      const image = context.getImageData(0, 0, canvas.width, canvas.height)
      const found = globalThis.jsQR(image.data, image.width, image.height)
      if (found?.data) {
        stopScan()
        takeCodes(found.data)
      }
    }, 280)
  } catch {
    state.scanning = false
    showToast('카메라를 열지 못했어요')
  }
}

function stopScan() {
  window.clearInterval(scanTimer)
  scanStream?.getTracks().forEach((track) => track.stop())
  scanStream = null
  state.scanning = false
}

function takeCodes(text) {
  const codes = String(text)
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
  let added = 0
  let skipped = 0
  for (const code of codes) {
    const result = ingestCode(state.summary.demo ? emptySummary() : state.summary, code, {
      lz: globalThis.LZString,
      thresholds: state.feedbackConfig.thresholds,
      levels: state.levels,
      now: new Date().toISOString(),
    })
    state.summary = result.summary
    if (result.added) added += 1
    else skipped += 1
  }
  state.summary.demo = false
  save(SUMMARY_KEY, state.summary)
  showToast(added ? `${added}개 모았어요` : skipped ? '이미 있거나 코드가 아니에요' : '코드가 없어요')
}

async function saveParent() {
  const card = parentSummary(state.record, state.date)
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#0b2a3f'
  ctx.fillRect(0, 0, 1080, 1440)
  ctx.fillStyle = '#e6c27a'
  ctx.font = '700 42px sans-serif'
  ctx.fillText('모세수학학원', 80, 150)
  ctx.fillStyle = '#f6f3ec'
  ctx.font = '800 72px sans-serif'
  ctx.fillText('오늘의 한 문제', 80, 240)
  ctx.font = '600 40px sans-serif'
  ctx.fillText(card.name || '이름 없음', 80, 320)
  ctx.fillStyle = '#e6c27a'
  ctx.font = '800 140px sans-serif'
  ctx.fillText(`${card.rate}%`, 80, 490)
  ctx.fillStyle = '#b7c5d0'
  ctx.font = '500 36px sans-serif'
  ctx.fillText(`최근 30일 정답률  ${card.correct}/${card.attempted}`, 80, 560)
  ctx.fillText(`연속 출석 ${card.streak}일`, 80, 620)
  card.days.forEach((day, index) => {
    const col = index % 6
    const row = Math.floor(index / 6)
    const x = 80 + col * 150
    const y = 720 + row * 110
    ctx.fillStyle = day.mark === 'ok' ? '#4ecdc4' : day.mark === 'miss' ? '#e6c27a' : 'rgba(255,255,255,0.08)'
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, y, 120, 90, 16)
    else ctx.rect(x, y, 120, 90)
    ctx.fill()
    ctx.fillStyle = day.mark === 'empty' ? '#b7c5d0' : '#0b2a3f'
    ctx.font = '700 28px sans-serif'
    ctx.fillText(String(Number(day.date.slice(-2))), x + 38, y + 54)
  })
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'moses-today-parent.png'
  link.click()
  URL.revokeObjectURL(link.href)
}

root.addEventListener('click', (event) => {
  const node = event.target.closest('[data-action]')
  if (!node || !state.rules) return
  const action = node.dataset.action
  const problem = currentProblem()
  if (action === 'nav') {
    state.screen = node.dataset.screen
    state.code = ''
    render()
  } else if (action === 'tab') {
    state.tab = node.dataset.tab
    render()
  } else if (action === 'choice' && problem) {
    grade(problem, problem.choices[Number(node.dataset.index)].value)
  } else if (action === 'twin') {
    state.attempt += 1
    state.phase = 'ask'
    state.settled = false
    state.code = ''
    render()
  } else if (action === 'ease' && problem) {
    upsertReaction(problem, { ease: node.dataset.ease })
    showToast('반응을 남겼어요')
  } else if (action === 'like' && problem) {
    const prev = reactionFor(problem)
    upsertReaction(problem, { like: !prev?.like })
    render()
  } else if (action === 'send') {
    makeCode()
  } else if (action === 'copy-code') {
    copyText(state.code)
  } else if (action === 'copy-doc') {
    copyText(docText(node.dataset.doc, problem))
  } else if (action === 'download-doc') {
    download(`moses-${node.dataset.doc}.md`, docText(node.dataset.doc, problem))
  } else if (action === 'back-today') {
    state.practice = null
    syncAttempt()
    render()
  } else if (action === 'practice') {
    const level = levelOf(node.dataset.unit, node.dataset.type)
    state.practice = practiceProblem(node.dataset.unit, node.dataset.type, level)
    state.practice.level = level
    state.phase = 'ask'
    state.screen = 'today'
    state.settled = false
    render()
  } else if (action === 'pick-grade') {
    if (state.record.locked) {
      showToast('이번 주 단원이 고정되어 있어요')
      return
    }
    const gradeId = node.dataset.grade
    if (!grades.some((grade) => grade.id === gradeId)) return
    const units = listUnits(gradeId)
    const unitId = units.some((unit) => unit.id === state.record.unitId) ? state.record.unitId : units[0]?.id
    state.record = { ...state.record, gradeId, unitId }
    save(RECORD_KEY, state.record)
    syncAttempt()
    render()
  } else if (action === 'save-settings') {
    const name = root.querySelector('#student-name')?.value ?? ''
    const gradeId = root.querySelector('#grade')?.value || state.record.gradeId
    const units = listUnits(gradeId)
    const chosen = root.querySelector('#unit')?.value || state.record.unitId
    const unitId = state.record.locked ? state.record.unitId : units.some((unit) => unit.id === chosen) ? chosen : units[0]?.id || chosen
    state.record = { ...state.record, studentName: name.slice(0, 20), gradeId, unitId }
    save(RECORD_KEY, state.record)
    syncAttempt()
    showToast('저장했어요')
  } else if (action === 'clear-record') {
    const name = state.record.studentName
    const gradeId = state.record.gradeId
    const unitId = state.record.unitId
    const locked = state.record.locked
    state.record = { ...emptyRecord(), studentName: name, gradeId, unitId, locked }
    save(RECORD_KEY, state.record)
    syncAttempt()
    showToast('풀이 기록을 지웠어요')
  } else if (action === 'clear-reactions') {
    state.reactions = emptyReactions()
    save(REACTION_KEY, state.reactions)
    showToast('반응을 지웠어요')
  } else if (action === 'copy-parent') {
    copyText(parentText(state.record, state.date))
  } else if (action === 'save-parent') {
    saveParent()
  } else if (action === 'ingest') {
    takeCodes(root.querySelector('#codes')?.value || '')
  } else if (action === 'scan') {
    startScan()
  } else if (action === 'stop-scan') {
    stopScan()
    render()
  } else if (action === 'apply') {
    const level = node.dataset.level
    state.levels = { ...state.levels, [node.dataset.key]: level }
    save(LEVEL_KEY, state.levels)
    if (node.dataset.demo !== '1') {
      state.summary = applyLevel(state.summary, node.dataset.key, level, state.feedbackConfig.thresholds, new Date().toISOString())
      save(SUMMARY_KEY, state.summary)
    }
    showToast('난이도를 바꿨어요')
  } else if (action === 'copy-link') {
    copyText(weekLink())
  } else if (action === 'export-levels') {
    download('moses-today-levels.json', JSON.stringify({ version: 1, levels: state.levels }, null, 2))
  } else if (action === 'save-form') {
    state.form = {
      actionUrl: root.querySelector('#form-url').value.trim(),
      entries: {
        unitId: root.querySelector('#form-unit').value.trim(),
        typeId: root.querySelector('#form-type').value.trim(),
        date: root.querySelector('#form-date').value.trim(),
        correct: root.querySelector('#form-correct').value.trim(),
        ease: root.querySelector('#form-ease').value.trim(),
        like: root.querySelector('#form-like').value.trim(),
      },
    }
    save(FORM_KEY, state.form)
    showToast(canSubmitForm(state.form) || !state.form.actionUrl ? '폼 설정을 저장했어요' : '구글 폼 주소만 쓸 수 있어요')
  }
})

root.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-action="short"]')
  if (!form) return
  event.preventDefault()
  const problem = currentProblem()
  grade(problem, new FormData(form).get('answer'))
})

root.addEventListener('change', async (event) => {
  if (event.target.id === 'today-unit') {
    if (state.record.locked) return
    const unit = getUnit(event.target.value)
    if (!unit) return
    state.record = { ...state.record, unitId: unit.id, gradeId: unit.grade }
    save(RECORD_KEY, state.record)
    syncAttempt()
    render()
    return
  }
  if (event.target.id !== 'import-levels') return
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text())
    if (!parsed || typeof parsed.levels !== 'object') throw new Error('형식')
    state.levels = { ...state.levels, ...parseLevels(formatLevels(parsed.levels)) }
    const direct = {}
    for (const [key, level] of Object.entries(parsed.levels)) {
      if (['low', 'mid', 'high'].includes(level)) direct[key] = level
    }
    state.levels = { ...state.levels, ...direct }
    save(LEVEL_KEY, state.levels)
    showToast('난이도를 가져왔어요')
  } catch {
    showToast('JSON을 읽지 못했어요')
  }
})

function grade(problem, given) {
  const correct = isCorrect(problem.kind, given, problem.answer)
  if (state.practice) {
    state.practiceCorrect = correct
    state.phase = 'result'
    state.settled = true
    render()
    return
  }
  state.record = addAttempt(state.record, {
    date: state.date,
    unitId: problem.unitId,
    typeId: problem.typeId,
    correct,
    given: String(given ?? ''),
    answer: problem.answer,
    stem: problem.stemText,
  })
  save(RECORD_KEY, state.record)
  state.phase = 'result'
  state.settled = correct || state.attempt >= 2
  state.code = ''
  render()
}
