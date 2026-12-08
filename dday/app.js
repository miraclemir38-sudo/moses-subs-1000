import QRCode from 'qrcode'
import { renderCardBlob, LOGO_URL } from './card-image.js'
import { buildDemo, demoFeedback } from './demo.js'
import { examState, formatMonthDay, seoulDate, sortSchools, statusLabel } from './dates.js'
import { badgeText, focusUnit, readFeedback, unitsInScope } from './feedback.js'
import { buildSchool, emptyDraft, mergeDayRows, parseBoardImport } from './model.js'
import { decodeShare, encodeShare, shareHref } from './share.js'
import { buildNarration, promoCaption, promoManim, scopeDisplay, youtubeCaption, youtubeManim } from './shorts.js'
import { loadBoard, saveBoard } from './storage.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function downloadText(filename, text, type = 'text/plain') {
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename)
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = value
    area.setAttribute('readonly', '')
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

function sameOriginLogo(pageUrl) {
  try {
    const url = new URL(pageUrl)
    const index = url.pathname.indexOf('/dday/')
    const root = index >= 0 ? url.pathname.slice(0, index) : '/moses-subs-1000'
    return `${url.origin}${root}/brand/logo.png`
  } catch {
    return ''
  }
}

function fileSlug(name) {
  const slug = String(name || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  return slug.slice(0, 24) || 'dday'
}

export function createDdayApp(root, options = {}) {
  const storage = options.storage || memoryStorage()
  const now = options.now || (() => new Date())
  const pageUrl = options.pageUrl || (typeof location === 'undefined' ? 'https://example.test/dday/' : location.href)
  const shared = decodeShare(options.hash || '')
  const demo = options.demo === true && shared.kind === 'none'
  const mode = shared.kind === 'none' ? 'edit' : 'view'
  const board = shared.kind === 'view'
    ? { version: 1, showBrand: shared.showBrand, schools: shared.schools }
    : demo
      ? buildDemo(now())
      : loadBoard(storage)

  const state = {
    demo,
    mode,
    shareKind: shared.kind,
    board,
    feedback: demo ? (options.demoFeedback || demoFeedback()) : mode === 'edit' ? readFeedback(storage) : null,
    screen: 'board',
    formTitle: '학교 추가',
    draft: null,
    formError: '',
    focus: '',
    pendingDelete: '',
    selected: new Set(board.schools.map((school) => school.id)),
    shareUrl: '',
    shareError: '',
    shortsSchoolId: board.schools[0]?.id || '',
    includeHard: false,
    notice: '',
    now,
    pageUrl,
  }

  function today() {
    return seoulDate(state.now())
  }

  function persist() {
    if (state.demo || state.mode !== 'edit') return
    saveBoard(storage, state.board)
  }

  function difficultyHtml(scope) {
    const matched = unitsInScope(scope, state.feedback).map((unit) => ({ unit, text: badgeText(unit) })).filter((item) => item.text)
    const focus = focusUnit(matched.map((item) => item.unit))
    if (!matched.length && !focus) return ''
    const tag = state.demo ? '<p class="example-inline">예시</p>' : ''
    const badges = matched.map((item) => (
      `<p class="badge"><span class="badge-name">${escapeHtml(item.unit.name)}</span> <span class="badge-stat">${escapeHtml(item.text)}</span></p>`
    )).join('')
    const focusLine = focus ? `<p class="focus">시험 전 집중 단원: ${escapeHtml(focus.name)}</p>` : ''
    return `<div class="difficulty">${tag}${badges}${focusLine}</div>`
  }

  function nearness(status) {
    if (status.kind !== 'upcoming') return 100
    const windowDays = 30
    const left = Math.min(status.days, windowDays)
    return Math.round(Math.max(8, ((windowDays - left) / windowDays) * 100))
  }

  function subjectChips(subjects) {
    return subjects.split(/[,·/]/).map((part) => part.trim()).filter(Boolean)
      .map((part) => `<span class="chip">${escapeHtml(part)}</span>`)
      .join('')
  }

  function cardArticle(school, editable, index = 0) {
    const status = examState(school, today())
    const big = status.kind === 'upcoming'
      ? `<span class="dday-prefix">D-</span>${status.days}`
      : escapeHtml(statusLabel(status))
    const schedule = school.days.map((day) => {
      const chips = day.subjects.trim() ? subjectChips(day.subjects) : ''
      return `<li class="day-row"><span class="day-label">${escapeHtml(formatMonthDay(day.date))}</span><span class="chips">${chips}</span></li>`
    }).join('')
    const actions = editable
      ? `<div class="card-actions">
          <button type="button" class="ghost" data-action="edit" data-id="${escapeHtml(school.id)}">수정</button>
          ${state.pendingDelete === school.id
            ? `<button type="button" class="danger" data-action="delete-confirm" data-id="${escapeHtml(school.id)}">정말 삭제</button>`
            : `<button type="button" class="ghost" data-action="delete" data-id="${escapeHtml(school.id)}">삭제</button>`}
          <button type="button" class="ghost" data-action="save-image" data-id="${escapeHtml(school.id)}" data-ratio="9:16">9:16 저장</button>
          <button type="button" class="ghost" data-action="save-image" data-id="${escapeHtml(school.id)}" data-ratio="1:1">1:1 저장</button>
        </div>`
      : `<div class="card-actions">
          <button type="button" class="ghost" data-action="save-image" data-id="${escapeHtml(school.id)}" data-ratio="9:16">9:16 저장</button>
          <button type="button" class="ghost" data-action="save-image" data-id="${escapeHtml(school.id)}" data-ratio="1:1">1:1 저장</button>
        </div>`
    return `<article class="card ${status.kind === 'done' ? 'is-done' : ''}" data-id="${escapeHtml(school.id)}" data-kind="${status.kind}" style="animation-delay:${index * 70}ms">
      <div class="hero-row">
        <div class="ring" style="--p:${nearness(status)}" aria-hidden="true"><div class="ring-core"></div></div>
        <div class="hero-copy">
          <p class="card-kicker">${escapeHtml(school.examName)}</p>
          <h2>${escapeHtml(school.name)}</h2>
          <p class="dday ${status.kind}">${big}</p>
        </div>
      </div>
      <div class="meter" aria-hidden="true"><span style="width:${nearness(status)}%"></span></div>
      <p class="range">${escapeHtml(formatMonthDay(school.start))} – ${escapeHtml(formatMonthDay(school.end))}</p>
      <ul class="schedule">${schedule}</ul>
      ${school.mathScope.trim() ? `<h3>수학 범위</h3><p class="scope">${escapeHtml(scopeDisplay(school.mathScope)).replace(/\n/g, '<br>')}</p>` : ''}
      ${editable ? difficultyHtml(school.mathScope) : ''}
      ${school.note.trim() ? `<p class="note">${escapeHtml(school.note).replace(/\n/g, '<br>')}</p>` : ''}
      ${actions}
    </article>`
  }

  function cardList(editable) {
    const schools = sortSchools(state.board.schools, today())
    if (!schools.length) {
      return `<section class="empty" id="dday-empty">
        <p class="empty-mark">D-</p>
        <h2>학교를 추가해 주세요</h2>
        <p>학교 이름, 시험 이름, 시작일과 종료일, 날짜별 과목, 수학 범위를 넣으면 D-day 판이 만들어져요.</p>
        <button type="button" class="primary" data-action="add">학교 추가</button>
      </section>`
    }
    return schools.map((school, index) => cardArticle(school, editable, index)).join('')
  }

  function footer() {
    if (!state.board.showBrand) return ''
    return `<footer class="academy"><img src="${LOGO_URL}" alt="모세수학학원 로고"><div><p class="academy-name">모세수학학원 · 청주</p><p class="academy-line">길이 열리고, 꿈이 보인다!</p></div></footer>`
  }

  function frame(title, body) {
    const banner = state.demo
      ? '<p class="demo-banner" id="dday-demo">예시. 이 화면은 저장되지 않고, 실제 학교 일정이 아니에요.</p>'
      : ''
    const notice = state.notice ? `<p class="notice" role="status">${escapeHtml(state.notice)}</p>` : ''
    return `<div class="shell">${banner}<header class="top"><div class="wordmark"><span class="gold-rule" aria-hidden="true"></span><div><p class="brand-ko">모세수학</p><p class="brand-sub">길이 열리고, 꿈이 보인다!</p></div></div><div class="title-block"><p class="eyebrow">${escapeHtml(title)}</p><h1>시험 D-day</h1></div></header>${notice}${body}${footer()}</div>`
  }

  function sharePanel() {
    if (!state.board.schools.length) return ''
    const checks = state.board.schools.map((school) => `
      <label class="check"><input type="checkbox" data-action="share-pick" value="${escapeHtml(school.id)}" ${state.selected.has(school.id) ? 'checked' : ''}> ${escapeHtml(school.name)}</label>
    `).join('')
    const long = state.shareUrl.length > 1500
      ? '<p class="hint">링크가 길어서 QR이 잘 안 읽힐 수 있어요. 복사한 링크를 쓰세요.</p>'
      : ''
    return `<section class="panel share-panel">
      <h2>공유 링크</h2>
      <p class="hint">보여 줄 학교를 고르면 주소에 일정이 들어가요. 전단, 당근, 네이버 플레이스에 붙이는 QR이에요.</p>
      <div class="checks">${checks}</div>
      ${state.shareError ? `<p class="form-error">${escapeHtml(state.shareError)}</p>` : ''}
      <button type="button" class="primary" data-action="share">공유 링크 만들기</button>
      ${state.shareUrl ? `<label class="stack">링크<textarea id="share-url" readonly rows="3">${escapeHtml(state.shareUrl)}</textarea></label>
        <button type="button" class="ghost" data-action="copy" data-copy="share">링크 복사</button>
        <div id="qr" class="qr"></div>${long}` : ''}
    </section>`
  }

  function boardScreen() {
    const tools = state.board.schools.length
      ? `<div class="toolbar">
          <button type="button" class="primary" data-action="add">학교 추가</button>
          <button type="button" class="ghost" data-action="open-shorts">D-day 쇼츠 만들기</button>
        </div>`
      : ''
    const brand = `<label class="check brand-toggle"><input type="checkbox" data-action="toggle-brand" ${state.board.showBrand ? 'checked' : ''}> 아래에 학원 이름 보이기</label>`
    const data = `<section class="panel">
      <h2>이 폰에 저장</h2>
      <div class="toolbar">
        <button type="button" class="ghost" data-action="export">JSON 내보내기</button>
        <label class="ghost file">JSON 가져오기<input type="file" accept="application/json,.json" data-action="import"></label>
      </div>
      <details class="install"><summary>폰 홈 화면에 두기</summary><p>안드로이드 크롬은 메뉴에서 앱 설치 또는 홈 화면에 추가를 누릅니다. 아이폰은 Safari의 공유에서 홈 화면에 추가를 누릅니다.</p></details>
    </section>`
    return frame('편집', `${brand}${tools}${cardList(true)}${sharePanel()}${data}`)
  }

  function formScreen() {
    const draft = state.draft
    const days = mergeDayRows(draft)
    const dayFields = days.length
      ? `<fieldset class="days"><legend>날짜별 과목</legend>${days.map((day) => `
          <label>${escapeHtml(formatMonthDay(day.date))}
            <input data-day="${day.date}" value="${escapeHtml(day.subjects)}" maxlength="80" placeholder="수학, 국어">
          </label>`).join('')}</fieldset>`
      : ''
    return frame(state.formTitle, `<form class="form">
      <button type="button" class="text" data-action="cancel">뒤로</button>
      <label>학교<input name="name" data-field="name" data-focus="name" maxlength="40" required placeholder="○○중 2학년" value="${escapeHtml(draft.name)}"></label>
      <label>시험 이름<input name="examName" data-field="examName" maxlength="40" required placeholder="2학기 기말" value="${escapeHtml(draft.examName)}"></label>
      <div class="split">
        <label>시작일<input type="date" data-field="start" data-focus="start" required value="${escapeHtml(draft.start)}"></label>
        <label>종료일<input type="date" data-field="end" data-focus="end" required value="${escapeHtml(draft.end)}"></label>
      </div>
      ${dayFields}
      <label>수학 시험 범위<textarea data-field="mathScope" maxlength="400" rows="4" placeholder="학교에서 안내한 범위를 그대로 적어요">${escapeHtml(draft.mathScope)}</textarea></label>
      <div class="scope-feedback">${difficultyHtml(draft.mathScope)}</div>
      <label>메모<textarea data-field="note" maxlength="200" rows="3" placeholder="학부모에게 전할 말">${escapeHtml(draft.note)}</textarea></label>
      ${state.formError ? `<p class="form-error">${escapeHtml(state.formError)}</p>` : ''}
      <button type="submit" class="primary">저장</button>
    </form>`)
  }

  function selectedSchool() {
    return state.board.schools.find((school) => school.id === state.shortsSchoolId) || state.board.schools[0] || null
  }

  function shortsScreen() {
    const school = selectedSchool()
    if (!school) {
      return frame('D-day 쇼츠', `<section class="empty"><p>쇼츠로 만들 학교를 먼저 추가해 주세요.</p><button type="button" class="primary" data-action="back">뒤로</button></section>`)
    }
    const narration = buildNarration(school, today(), { includeHard: state.includeHard, feedback: state.feedback })
    const youtube = youtubeCaption(school, today())
    const promo = promoCaption(school, today())
    const options = sortSchools(state.board.schools, today()).map((item) => (
      `<option value="${escapeHtml(item.id)}" ${item.id === school.id ? 'selected' : ''}>${escapeHtml(item.name)} ${escapeHtml(item.examName)}</option>`
    )).join('')
    return frame('D-day 쇼츠', `<section class="panel shorts">
      <button type="button" class="text" data-action="back">뒤로</button>
      <p class="hint">15초에서 30초 세로 쇼츠용 대본, 장면 코드, 게시 문구예요.</p>
      <label>학교<select data-action="pick-school">${options}</select></label>
      <label class="check"><input type="checkbox" data-action="include-hard" ${state.includeHard ? 'checked' : ''}> 아이들이 제일 어려워한 단원 넣기</label>
      <p class="hint">집계에 이 범위의 단원이 없으면 그 문장은 들어가지 않아요. 숫자는 지어내지 않아요.</p>
      <h2>나레이션 대본</h2>
      <pre id="shorts-narration">${escapeHtml(narration)}</pre>
      <div class="toolbar">
        <button type="button" class="ghost" data-action="copy-target" data-target="#shorts-narration">대본 복사</button>
        <button type="button" class="ghost" data-action="download-target" data-target="#shorts-narration" data-filename="dday-narration.txt">대본 내려받기</button>
      </div>
      <h2>Manim 초벌</h2>
      <p class="hint">받은 py 파일을 그대로 렌더하면 돼요. 한글은 Text, 수식은 MathTex예요. 유튜브용에는 학원 이름과 청주, 상담 링크를 넣지 않아요.</p>
      <div class="toolbar">
        <button type="button" class="ghost" data-action="download-manim" data-academy="0">유튜브용 py</button>
        <button type="button" class="primary" data-action="download-manim" data-academy="1">홍보용 py</button>
      </div>
      <h2>유튜브 쇼츠 문구</h2>
      <pre id="cap-youtube">${escapeHtml(youtube)}</pre>
      <div class="toolbar">
        <button type="button" class="ghost" data-action="copy-target" data-target="#cap-youtube">문구 복사</button>
        <button type="button" class="ghost" data-action="download-target" data-target="#cap-youtube" data-filename="dday-youtube.txt">문구 내려받기</button>
      </div>
      <h2>인스타·당근·네이버 플레이스 문구</h2>
      <pre id="cap-promo">${escapeHtml(promo)}</pre>
      <div class="toolbar">
        <button type="button" class="ghost" data-action="copy-target" data-target="#cap-promo">문구 복사</button>
        <button type="button" class="ghost" data-action="download-target" data-target="#cap-promo" data-filename="dday-promo.txt">문구 내려받기</button>
      </div>
    </section>`)
  }

  function viewScreen() {
    if (state.shareKind === 'error') {
      return frame('시험 D-day', `<section class="empty" id="share-error"><h2>링크를 읽을 수 없어요</h2><p>공유 링크가 잘렸거나 형식이 달라요.</p></section>`)
    }
    return frame('보기', `<p class="view-tag">보기 전용</p>${cardList(false)}`)
  }

  function render() {
    const body = state.mode === 'view'
      ? viewScreen()
      : state.screen === 'form'
        ? formScreen()
        : state.screen === 'shorts'
          ? shortsScreen()
          : boardScreen()
    root.innerHTML = body
    const focus = state.focus
    state.focus = ''
    if (focus) root.querySelector(`[data-focus="${focus}"]`)?.focus()
    if (state.shareUrl && state.screen === 'board' && state.mode === 'edit') paintQr(state.shareUrl)
  }

  async function paintQr(text) {
    const box = root.querySelector('#qr')
    if (!box) return
    try {
      const dataUrl = await QRCode.toDataURL(text, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: 280,
        color: { dark: '#0b2a3f', light: '#ffffff' },
      })
      box.innerHTML = `<img alt="공유 링크 QR 코드" src="${dataUrl}">`
    } catch {
      box.innerHTML = '<p class="hint">QR을 만들지 못했어요. 링크 복사를 쓰세요.</p>'
    }
  }

  function schoolById(id) {
    return state.board.schools.find((school) => school.id === id) || null
  }

  async function onClick(event) {
    const button = event.target.closest('[data-action]')
    if (!button || !root.contains(button)) return
    const action = button.dataset.action
    if (action === 'add') {
      state.draft = emptyDraft()
      state.formTitle = '학교 추가'
      state.formError = ''
      state.screen = 'form'
      state.notice = ''
      render()
      return
    }
    if (action === 'edit') {
      const school = schoolById(button.dataset.id)
      if (!school) return
      state.draft = JSON.parse(JSON.stringify(school))
      state.formTitle = '학교 수정'
      state.formError = ''
      state.screen = 'form'
      state.notice = ''
      render()
      return
    }
    if (action === 'cancel' || action === 'back') {
      state.screen = 'board'
      state.draft = null
      state.formError = ''
      state.notice = ''
      render()
      return
    }
    if (action === 'delete') {
      state.pendingDelete = button.dataset.id
      render()
      return
    }
    if (action === 'delete-confirm') {
      state.board.schools = state.board.schools.filter((school) => school.id !== button.dataset.id)
      state.selected.delete(button.dataset.id)
      if (state.shortsSchoolId === button.dataset.id) state.shortsSchoolId = state.board.schools[0]?.id || ''
      state.pendingDelete = ''
      state.notice = ''
      persist()
      render()
      return
    }
    if (action === 'open-shorts') {
      state.screen = 'shorts'
      state.notice = ''
      if (!state.shortsSchoolId) state.shortsSchoolId = state.board.schools[0]?.id || ''
      render()
      return
    }
    if (action === 'share') {
      const ids = state.board.schools.map((school) => school.id).filter((id) => state.selected.has(id))
      if (!ids.length) {
        state.shareError = '공유할 학교를 골라 주세요.'
        state.shareUrl = ''
        render()
        return
      }
      const hash = encodeShare(state.board, ids)
      state.shareUrl = shareHref(state.pageUrl, hash)
      state.shareError = ''
      state.notice = ''
      render()
      return
    }
    if (action === 'copy') {
      const ok = await copyText(state.shareUrl)
      state.notice = ok ? '링크를 복사했어요.' : '복사를 지원하지 않는 브라우저예요. 링크를 길게 눌러 복사해 주세요.'
      render()
      return
    }
    if (action === 'copy-target') {
      const text = root.querySelector(button.dataset.target)?.textContent || ''
      const ok = await copyText(text)
      state.notice = ok ? '복사했어요.' : '복사를 지원하지 않는 브라우저예요.'
      render()
      return
    }
    if (action === 'download-target') {
      const text = root.querySelector(button.dataset.target)?.textContent || ''
      downloadText(button.dataset.filename || 'dday.txt', text)
      return
    }
    if (action === 'download-manim') {
      const school = selectedSchool()
      if (!school) return
      const academy = button.dataset.academy === '1'
      const source = academy ? promoManim(school, today()) : youtubeManim(school, today())
      downloadText(academy ? 'dday_short_promo.py' : 'dday_short_youtube.py', source, 'text/x-python')
      return
    }
    if (action === 'export') {
      downloadText('moses-dday.json', JSON.stringify({
        version: 1,
        showBrand: state.board.showBrand,
        schools: state.board.schools,
      }, null, 2), 'application/json')
      return
    }
    if (action === 'save-image') {
      const school = schoolById(button.dataset.id)
      if (!school) return
      const ratio = button.dataset.ratio === '1:1' ? '1:1' : '9:16'
      try {
        const blob = await renderCardBlob(school, examState(school, today()), {
          ratio,
          showBrand: state.board.showBrand,
          example: state.demo,
          logoFallback: sameOriginLogo(state.pageUrl),
        })
        const suffix = ratio === '1:1' ? '1x1' : '9x16'
        downloadBlob(blob, `dday-${fileSlug(school.name)}-${suffix}.png`)
        state.notice = ratio === '1:1' ? '정사각 이미지를 저장했어요.' : '세로 이미지를 저장했어요.'
      } catch {
        state.notice = '이 브라우저에서는 이미지 저장을 지원하지 않아요.'
      }
      render()
    }
  }

  function onInput(event) {
    const field = event.target
    if (!state.draft) return
    if (field.dataset.field === 'mathScope') {
      state.draft.mathScope = field.value
      const box = root.querySelector('.scope-feedback')
      if (box) box.innerHTML = difficultyHtml(field.value)
      return
    }
    if (field.dataset.field === 'name' || field.dataset.field === 'examName' || field.dataset.field === 'note') {
      state.draft[field.dataset.field] = field.value
      return
    }
    if (field.dataset.day) {
      const row = state.draft.days.find((day) => day.date === field.dataset.day)
      if (row) row.subjects = field.value
    }
  }

  function onChange(event) {
    const field = event.target
    if (field.dataset.action === 'toggle-brand') {
      state.board.showBrand = field.checked
      persist()
      render()
      return
    }
    if (field.dataset.action === 'share-pick') {
      if (field.checked) state.selected.add(field.value)
      else state.selected.delete(field.value)
      return
    }
    if (field.dataset.action === 'pick-school') {
      state.shortsSchoolId = field.value
      render()
      return
    }
    if (field.dataset.action === 'include-hard') {
      state.includeHard = field.checked
      render()
      return
    }
    if (field.dataset.action === 'import') {
      const file = field.files?.[0]
      if (!file) return
      file.text().then((text) => {
        try {
          const parsed = parseBoardImport(JSON.parse(text))
          if (parsed.error) {
            state.notice = parsed.error
          } else {
            state.board = parsed.board
            state.selected = new Set(parsed.board.schools.map((school) => school.id))
            state.shortsSchoolId = parsed.board.schools[0]?.id || ''
            state.notice = state.demo ? '예시에만 반영했어요. 이 폰에는 저장하지 않아요.' : '가져왔어요.'
            persist()
          }
        } catch {
          state.notice = 'JSON 파일을 읽지 못했어요.'
        }
        render()
      })
      return
    }
    if (!state.draft) return
    if (field.dataset.field === 'start' || field.dataset.field === 'end') {
      state.draft[field.dataset.field] = field.value
      state.draft.days = mergeDayRows(state.draft)
      state.focus = field.dataset.field
      render()
    }
  }

  function readDraftFromForm() {
    if (!state.draft) return
    for (const field of root.querySelectorAll('[data-field]')) state.draft[field.dataset.field] = field.value
    for (const field of root.querySelectorAll('[data-day]')) {
      const row = state.draft.days.find((day) => day.date === field.dataset.day)
      if (row) row.subjects = field.value
    }
  }

  function onSubmit(event) {
    event.preventDefault()
    if (!state.draft) return
    readDraftFromForm()
    const built = buildSchool(state.draft)
    if (built.error) {
      state.formError = built.error
      render()
      return
    }
    const index = state.board.schools.findIndex((school) => school.id === built.school.id)
    if (index >= 0) state.board.schools[index] = built.school
    else state.board.schools.push(built.school)
    state.selected.add(built.school.id)
    if (!state.shortsSchoolId) state.shortsSchoolId = built.school.id
    state.screen = 'board'
    state.draft = null
    state.formError = ''
    state.notice = state.demo ? '예시에만 반영했어요.' : '이 폰에 저장했어요.'
    persist()
    render()
  }

  root.addEventListener('click', onClick)
  root.addEventListener('input', onInput)
  root.addEventListener('change', onChange)
  root.addEventListener('submit', onSubmit)
  render()
  return { state, render }
}
