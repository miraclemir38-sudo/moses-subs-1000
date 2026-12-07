import { buildDemo } from './demo.js'
import { fetchChannelBundle, loadRemoteHistory, resolveChannel } from './lib/api.js'
import { seoulDate } from './lib/format.js'
import { baselineSubs, buildExport, mergeSnapshots, parseImport, upsertSnapshot } from './lib/history.js'
import { crossedMilestones } from './lib/milestones.js'
import {
  buildDemoQuestions,
  collectQuestionComments,
  formatCandidateList,
  mergeQuestionCache,
  parseQuestionBundle,
  presentQuestions,
  toExportQuestions,
} from './lib/questions.js'
import { renderApp } from './ui/view.js'

function cleanKey(value) {
  return String(value || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, '')
}

export function createApp(root, options = {}) {
  const storage = options.storage
  const fetchImpl = options.fetchImpl || fetch
  const now = () => options.now?.() || new Date()
  const syncHash = options.syncHash !== false

  const state = {
    screen: 'setup',
    demo: false,
    loading: false,
    error: null,
    notice: null,
    settings: null,
    channel: null,
    videos: [],
    history: [],
    fetchedAt: null,
    celebration: null,
    confirm: null,
    showKey: false,
    draft: { apiKey: '', channel: '' },
    danger: null,
    canInstall: false,
    celebrated: [],
    assetBase: options.assetBase || './',
    questions: null,
    questionsLoading: false,
    questionsPane: 'list',
    questionsFilter: 'all',
    hideDone: false,
  }

  let inflight = Promise.resolve()
  let deferredPrompt = null

  function render() {
    root.className = ''
    root.innerHTML = renderApp(state, now())
  }

  function track(promise) {
    const current = Promise.resolve(promise)
    inflight = Promise.all([inflight, current]).then(() => {})
    return current
  }

  function historyUrl() {
    const root = options.historyUrl
      ? options.historyUrl
      : new URL('data/history.json', options.baseHref || document.baseURI).href
    const url = new URL(root, document.baseURI)
    url.searchParams.set('d', seoulDate(now()))
    return url.href
  }

  function setHash(screen) {
    if (!syncHash) return
    const next = screen === 'dashboard' ? '#/' : `#/${screen}`
    if (location.hash === next) return
    history.replaceState(null, '', next)
  }

  function screenFromHash() {
    if (!syncHash) return 'dashboard'
    const hash = location.hash.replace(/^#\/?/, '')
    if (hash === 'videos' || hash === 'history' || hash === 'settings' || hash === 'questions') return hash
    return 'dashboard'
  }

  function fail(message) {
    state.error = message
    state.loading = false
    render()
  }

  function applyDemo() {
    const demo = buildDemo(now())
    state.demo = true
    state.channel = demo.channel
    state.videos = demo.videos
    state.history = demo.history
    state.questions = buildDemoQuestions(now())
    state.fetchedAt = now().toISOString()
    state.error = null
    state.confirm = null
    state.loading = false
    state.celebration = null
    if (options.celebrate) {
      const milestone = Number(options.celebrate)
      if (Number.isInteger(milestone)) {
        state.celebration = { milestone, subs: demo.channel.subs, crossed: [milestone] }
      }
    }
  }

  function openCelebration(baseline, subs) {
    if (subs == null) return
    const channelId = state.settings.channelId
    const celebrated = new Set(state.celebrated)
    const pending = storage.loadPending(channelId)
    if (pending && subs >= pending.milestone && !celebrated.has(pending.milestone)) {
      state.celebration = {
        milestone: pending.milestone,
        subs,
        crossed: pending.crossed || [pending.milestone],
      }
      return
    }
    const crossed = crossedMilestones(baseline, subs).filter((mark) => !celebrated.has(mark))
    if (!crossed.length) return
    const milestone = crossed[crossed.length - 1]
    const item = { milestone, crossed }
    storage.savePending(channelId, item)
    state.celebration = { milestone, subs, crossed }
  }

  async function refresh() {
    if (state.demo) {
      applyDemo()
      state.notice = '예시 데이터는 새로고침해도 예시 그대로예요.'
      render()
      return
    }
    if (!state.settings || state.loading) return
    state.loading = true
    state.error = null
    render()
    const today = seoulDate(now())
    try {
      const remote = await loadRemoteHistory(fetchImpl, historyUrl())
      const sameChannel = !remote.channelId || remote.channelId === state.settings.channelId
      if (sameChannel && remote.snapshots.length) {
        state.history = mergeSnapshots(state.history, remote.snapshots)
        storage.saveHistory(state.settings.channelId, state.history)
      }
      const bundle = await fetchChannelBundle(state.settings, fetchImpl, now())
      const channel = bundle.channel
      const baseline = baselineSubs(state.history, today)
      if (channel.subs != null) {
        state.history = upsertSnapshot(state.history, {
          date: today,
          subs: channel.subs,
          views: channel.views,
          videos: channel.videos,
          savedAt: now().toISOString(),
        })
        storage.saveHistory(state.settings.channelId, state.history)
      }
      state.channel = channel
      state.videos = bundle.videos
      state.fetchedAt = now().toISOString()
      state.settings = {
        ...state.settings,
        channelTitle: channel.title || state.settings.channelTitle,
        uploadsPlaylistId: channel.uploadsPlaylistId || state.settings.uploadsPlaylistId,
      }
      storage.saveSettings(state.settings)
      openCelebration(baseline, channel.subs)
    } catch (error) {
      state.error = error instanceof Error ? error.message : '불러오지 못했어요.'
    } finally {
      state.loading = false
      render()
      if (state.celebration) root.querySelector('[data-action="dismiss-celebration"]')?.focus()
    }
  }

  async function connect(form, keepExistingKey) {
    const data = new FormData(form)
    const draft = {
      apiKey: String(data.get('apiKey') || ''),
      channel: String(data.get('channel') || '').trim(),
    }
    state.draft = draft
    const apiKey = cleanKey(draft.apiKey) || (keepExistingKey ? state.settings?.apiKey || '' : '')
    const query = draft.channel
    if (!apiKey) return fail('API 키를 붙여 넣어 주세요.')
    if (apiKey.length > 256) return fail('API 키가 너무 깁니다. 키만 붙여 넣어 주세요.')
    if (!query) return fail('채널을 입력해 주세요.')
    if (query.length > 500) return fail('채널 입력이 너무 깁니다.')

    state.loading = true
    state.error = null
    state.notice = null
    render()
    try {
      const channel = await resolveChannel(apiKey, query, fetchImpl)
      state.confirm = { apiKey, query, channel }
      state.screen = 'setup'
    } catch (error) {
      state.error = error instanceof Error ? error.message : '채널을 확인하지 못했어요.'
    } finally {
      state.loading = false
      render()
    }
  }

  async function confirmChannel() {
    const pending = state.confirm
    if (!pending) return
    const settings = {
      apiKey: pending.apiKey,
      channelQuery: pending.query,
      channelId: pending.channel.id,
      channelTitle: pending.channel.title,
      uploadsPlaylistId: pending.channel.uploadsPlaylistId || '',
    }
    storage.saveSettings(settings)
    state.settings = settings
    state.confirm = null
    state.draft = { apiKey: '', channel: '' }
    state.history = storage.loadHistory(settings.channelId)
    state.celebrated = storage.loadCelebrated(settings.channelId)
    state.questions = storage.loadQuestions(settings.channelId)
    state.channel = null
    state.videos = []
    state.fetchedAt = null
    state.screen = 'dashboard'
    setHash('dashboard')
    render()
    await refresh()
  }

  function dismiss() {
    if (!state.demo && state.settings && state.celebration) {
      const crossed = state.celebration.crossed || [state.celebration.milestone]
      state.celebrated = [...new Set([...state.celebrated, ...crossed])]
      storage.saveCelebrated(state.settings.channelId, state.celebrated)
      storage.savePending(state.settings.channelId, null)
    }
    state.celebration = null
    render()
  }

  function enterDemo() {
    applyDemo()
    state.screen = 'dashboard'
    state.notice = null
    render()
  }

  function exitDemo() {
    state.demo = false
    state.celebration = null
    state.channel = null
    state.videos = []
    state.history = []
    state.fetchedAt = null
    state.notice = null
    state.error = null
    if (syncHash) {
      const url = new URL(location.href)
      url.searchParams.delete('demo')
      url.searchParams.delete('celebrate')
      history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    }
    if (state.settings) {
      state.history = storage.loadHistory(state.settings.channelId)
      state.celebrated = storage.loadCelebrated(state.settings.channelId)
      state.questions = storage.loadQuestions(state.settings.channelId)
      state.screen = 'dashboard'
      render()
      track(refresh())
      return
    }
    state.screen = 'setup'
    render()
  }

  function exportHistory() {
    if (state.demo || !state.settings) {
      state.notice = '예시 데이터는 내보낼 수 없어요.'
      render()
      return
    }
    const payload = buildExport(state.settings, state.history, now(), toExportQuestions(state.questions))
    const filename = `subs1000-history-${seoulDate(now())}.json`
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    state.notice = '기록 파일을 내려받았습니다. API 키와 댓글 작성자 이름은 들어 있지 않아요.'
    render()
  }

  async function onImport(file) {
    if (state.demo || !state.settings) {
      state.notice = '예시 데이터는 가져올 수 없어요.'
      render()
      return
    }
    let data
    try {
      data = JSON.parse(await file.text())
    } catch {
      state.notice = 'JSON 파일을 읽지 못했어요.'
      render()
      return
    }
    try {
      const incoming = parseImport(data, state.settings.channelId)
      if (incoming.length) {
        state.history = mergeSnapshots(state.history, incoming)
        storage.saveHistory(state.settings.channelId, state.history)
      }
      const bundle = parseQuestionBundle(data)
      if (bundle) {
        state.questions = mergeQuestionCache(state.questions, bundle)
        storage.saveQuestions(state.settings.channelId, state.questions)
      }
      if (incoming.length && bundle) state.notice = `${incoming.length}일치 기록과 질문 표시를 가져와 합쳤습니다.`
      else if (bundle) state.notice = '질문 표시를 가져와 합쳤습니다.'
      else state.notice = `${incoming.length}일치 기록을 가져와 합쳤습니다.`
    } catch (error) {
      state.notice = error instanceof Error ? error.message : '가져오지 못했어요.'
    }
    render()
  }

  async function copyId() {
    const id = state.settings?.channelId
    if (!id) return
    try {
      await navigator.clipboard.writeText(id)
      state.notice = '채널 ID를 복사했어요.'
    } catch {
      state.notice = '복사하지 못했어요. 채널 ID를 직접 선택해 주세요.'
    }
    render()
  }

  async function install() {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    try {
      await deferredPrompt.userChoice
    } catch {
      /* 설치 창을 닫은 경우 */
    }
    deferredPrompt = null
    state.canInstall = false
    render()
  }

  function confirmDanger() {
    if (state.danger === 'disconnect') {
      storage.clearSettings()
      state.settings = null
      state.channel = null
      state.videos = []
      state.fetchedAt = null
      state.screen = 'setup'
      state.danger = null
      state.notice = '연결을 해제했어요. 기록은 이 기기에 남아 있습니다.'
      setHash('dashboard')
      render()
      return
    }
    if (state.danger === 'all') {
      storage.clearAll()
      state.settings = null
      state.history = []
      state.channel = null
      state.videos = []
      state.fetchedAt = null
      state.celebrated = []
      state.celebration = null
      state.questions = null
      state.screen = 'setup'
      state.danger = null
      state.notice = '이 기기의 키와 기록을 지웠어요.'
      render()
    }
  }

  function go(screen) {
    if (!['dashboard', 'videos', 'history', 'settings', 'questions'].includes(screen)) return
    if (screen === 'settings' && state.screen !== 'settings') {
      state.draft = {
        apiKey: '',
        channel: state.demo ? '' : state.settings?.channelQuery || '',
      }
      state.showKey = false
    }
    state.screen = screen
    state.danger = null
    state.notice = null
    setHash(screen)
    render()
  }

  root.addEventListener('submit', (event) => {
    const form = event.target
    if (!(form instanceof HTMLFormElement)) return
    if (form.dataset.form !== 'connect' && form.dataset.form !== 'reconnect') return
    event.preventDefault()
    track(connect(form, form.dataset.form === 'reconnect'))
  })

  root.addEventListener('click', (event) => {
    const navButton = event.target.closest('[data-nav]')
    if (navButton && root.contains(navButton)) {
      go(navButton.dataset.nav)
      return
    }
    const button = event.target.closest('[data-action]')
    if (!button || !root.contains(button)) return
    const action = button.dataset.action
    if (action === 'refresh') track(refresh())
    else if (action === 'refresh-questions') track(refreshQuestions())
    else if (action === 'questions-pane') {
      state.questionsPane = button.dataset.pane === 'topics' ? 'topics' : 'list'
      render()
    } else if (action === 'questions-filter') {
      const filter = button.dataset.filter
      state.questionsFilter = filter === 'request' || filter === 'question' ? filter : 'all'
      render()
    } else if (action === 'toggle-hide-done') {
      state.hideDone = !state.hideDone
      render()
    } else if (action === 'toggle-star' || action === 'toggle-done') {
      toggleQuestionMark(button.dataset.id, action === 'toggle-star' ? 'star' : 'done')
    } else if (action === 'copy-candidates') track(copyCandidates())
    else if (action === 'toggle-key') {
      const apiKey = root.querySelector('input[name="apiKey"]')
      const channel = root.querySelector('input[name="channel"]')
      if (apiKey) state.draft.apiKey = apiKey.value
      if (channel) state.draft.channel = channel.value
      state.showKey = !state.showKey
      render()
    } else if (action === 'demo') enterDemo()
    else if (action === 'exit-demo') exitDemo()
    else if (action === 'confirm-channel') track(confirmChannel())
    else if (action === 'cancel-confirm') {
      state.confirm = null
      state.error = null
      render()
    } else if (action === 'dismiss-celebration') dismiss()
    else if (action === 'export') exportHistory()
    else if (action === 'pick-import') root.querySelector('#import-file')?.click()
    else if (action === 'video-demo') {
      state.notice = '예시 데이터라 유튜브로 열지 않아요.'
      render()
    } else if (action === 'copy-channel-id') track(copyId())
    else if (action === 'install') track(install())
    else if (action === 'ask-disconnect') {
      state.danger = 'disconnect'
      render()
    } else if (action === 'ask-clear') {
      state.danger = 'all'
      render()
    } else if (action === 'cancel-danger') {
      state.danger = null
      render()
    } else if (action === 'confirm-danger') confirmDanger()
  })

  root.addEventListener('input', (event) => {
    const input = event.target
    if (!(input instanceof HTMLInputElement)) return
    if (input.name === 'apiKey') state.draft.apiKey = input.value
    if (input.name === 'channel') state.draft.channel = input.value
  })

  root.addEventListener('change', (event) => {
    const input = event.target
    if (input?.id === 'import-file' && input.files?.[0]) track(onImport(input.files[0]))
  })

  root.addEventListener(
    'error',
    (event) => {
      const target = event.target
      if (!(target instanceof HTMLImageElement)) return
      if (target.hasAttribute('data-logo')) {
        target.remove()
        return
      }
      if (!target.hasAttribute('data-thumb') && !target.classList.contains('avatar')) return
      const fallback = document.createElement('span')
      fallback.className = target.classList.contains('avatar') ? 'avatar fallback' : 'thumb-fallback'
      target.replaceWith(fallback)
    },
    true,
  )

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.celebration) dismiss()
  })

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event
    state.canInstall = true
    render()
  })

  function toggleQuestionMark(id, field) {
    if (!id || !state.questions) return
    const prev = state.questions.marks?.[id] || { star: false, done: false }
    const next = { ...prev, [field]: !prev[field] }
    const marks = { ...state.questions.marks }
    if (!next.star && !next.done) delete marks[id]
    else marks[id] = next
    state.questions = { ...state.questions, marks }
    if (!state.demo && state.settings) storage.saveQuestions(state.settings.channelId, state.questions)
    render()
  }

  async function refreshQuestions() {
    if (state.demo) {
      state.notice = '예시 댓글은 다시 받지 않아요. 실제 채널에서는 이 버튼을 누를 때만 가져옵니다.'
      render()
      return
    }
    if (!state.settings || state.questionsLoading) return
    state.questionsLoading = true
    state.error = null
    state.notice = null
    render()
    try {
      const snapshot = await collectQuestionComments({
        apiKey: state.settings.apiKey,
        channelId: state.settings.channelId,
        knownVideos: (state.videos || []).map((video) => ({ id: video.id, title: video.title })),
        fetchImpl,
        now: now(),
      })
      state.questions = mergeQuestionCache(
        { marks: state.questions?.marks || {} },
        snapshot,
      )
      storage.saveQuestions(state.settings.channelId, state.questions)
      const kept = presentQuestions(state.questions).items.length
      state.notice = `댓글 스레드 ${snapshot.scanned}개를 살펴 ${kept}개의 질문·요청을 저장했어요. 이번에 약 ${snapshot.units}유닛을 썼습니다.`
    } catch (error) {
      state.error = error instanceof Error ? error.message : '댓글을 가져오지 못했어요.'
    } finally {
      state.questionsLoading = false
      render()
    }
  }

  async function copyCandidates() {
    const view = presentQuestions(state.questions, { filter: 'all', hideDone: false })
    const text = formatCandidateList(view.items, view.marks)
    if (!text) {
      state.notice = '쇼츠 후보를 먼저 별표해 주세요.'
      render()
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      state.notice = '별표한 쇼츠 후보를 복사했어요. 작성자 이름은 없어요.'
    } catch {
      state.notice = '복사하지 못했어요. 브라우저의 복사 권한을 확인해 주세요.'
    }
    render()
  }

  function init() {
    state.settings = storage.loadSettings()
    if (options.demo) {
      applyDemo()
      state.screen = screenFromHash()
      render()
      return
    }
    if (!state.settings) {
      state.screen = 'setup'
      render()
      return
    }
    state.history = storage.loadHistory(state.settings.channelId)
    state.celebrated = storage.loadCelebrated(state.settings.channelId)
    state.questions = storage.loadQuestions(state.settings.channelId)
    state.screen = screenFromHash()
    render()
    track(refresh())
  }

  init()

  return {
    whenIdle: () => inflight,
    getState: () => state,
    refresh: () => track(refresh()),
  }
}
