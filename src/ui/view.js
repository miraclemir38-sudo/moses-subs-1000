import {
  esc,
  formatCount,
  formatDelta,
  formatDuration,
  formatKoreanDate,
  formatMonthDay,
  formatPeople,
  formatPublished,
  formatRate,
  formatSeoulTime,
  formatViewsPerDay,
} from '../lib/format.js'
import { safeImageUrl, youtubeWatchUrl } from '../lib/parse.js'
import { commentWatchUrl, presentQuestions, quotaExplanation } from '../lib/questions.js'
import { buildViewModel } from './model.js'

const GUIDE = `
<ol>
  <li>Google Cloud 콘솔에 로그인합니다. <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener noreferrer">YouTube Data API v3 라이브러리</a></li>
  <li>위쪽 프로젝트 선택에서 새 프로젝트를 만듭니다. 이름은 아무거나 괜찮습니다.</li>
  <li>API 및 서비스 → 라이브러리에서 "YouTube Data API v3"를 검색한 뒤 사용을 누릅니다.</li>
  <li>API 및 서비스 → 사용자 인증 정보에서 사용자 인증 정보 만들기 → API 키를 고릅니다. <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">사용자 인증 정보</a></li>
  <li>만든 키의 편집을 엽니다. 애플리케이션 제한은 "없음"으로 두고, API 제한에서 "키 제한"을 선택한 다음 "YouTube Data API v3"만 체크하고 저장합니다.</li>
  <li>키를 복사해 아래 칸에 붙여 넣습니다. 키는 이 기기에만 저장되고, 요청은 유튜브 API로만 갑니다.</li>
</ol>
<p class="fine">기본 한도는 무료입니다. 할당량을 유료로 올리는 버튼은 누르지 마세요. HTTP 리퍼러로 키를 잠그면 주소가 바뀌거나 홈 화면에 설치했을 때 막힐 수 있어, 개인용은 API 제한만 두는 편이 낫습니다. 키를 채팅이나 저장소에 붙여 넣지 마세요.</p>
`

export function renderApp(state, now = new Date()) {
  const vm = buildViewModel(state, now)
  const asset = state.assetBase || './'
  return `<div class="app ${vm.connected && vm.screen !== 'setup' ? 'has-nav' : ''}">
    ${vm.demo ? '<p class="demo-banner">예시 데이터 · 실제 채널이 아니에요</p>' : ''}
    ${header(vm, asset)}
    <main class="screen" id="main">
      ${vm.notice ? `<p class="notice" role="status">${esc(vm.notice)}</p>` : ''}
      ${vm.error ? `<p class="alert" role="alert">${esc(vm.error)}</p>` : ''}
      ${body(vm, asset)}
    </main>
    ${vm.connected && vm.screen !== 'setup' ? nav(vm) : ''}
    ${vm.celebration ? celebration(vm.celebration) : ''}
  </div>`
}

function header(vm, asset) {
  const refresh =
    vm.connected && vm.screen !== 'setup'
      ? `<button type="button" class="icon-btn ${vm.loading ? 'spin' : ''}" data-action="refresh" aria-label="새로고침" ${vm.loading ? 'disabled' : ''}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>`
      : ''
  return `<header class="top">
    <div class="brand">
      <img src="${esc(asset)}brand/logo.png" alt="" width="40" height="32" data-logo />
      <div>
        <p class="brand-name">모세수학</p>
        <h1>구독자 1,000명 계기판</h1>
      </div>
    </div>
    ${refresh}
  </header>`
}

function body(vm, asset) {
  if (vm.confirm) return confirmChannel(vm.confirm.channel)
  if (!vm.connected || vm.screen === 'setup') return setup(vm)
  if (vm.screen === 'videos') return videosScreen(vm)
  if (vm.screen === 'history') return historyScreen(vm)
  if (vm.screen === 'questions') return questionsScreen(vm)
  if (vm.screen === 'settings') return settingsScreen(vm, asset)
  return dashboard(vm)
}

function setup(vm) {
  const install = vm.canInstall
    ? '<button type="button" class="btn secondary" data-action="install">홈 화면에 추가</button>'
    : ''
  return `<section class="setup">
    <p class="lead">유튜브 구독자 1,000명까지 얼마나 남았는지 이 폰에서 봅니다. API 키와 기록은 이 기기에만 저장됩니다.</p>
    <form data-form="connect">
      <div class="field">
        <label for="apiKey">YouTube Data API 키</label>
        <div class="key-row">
          <input id="apiKey" name="apiKey" type="${vm.showKey ? 'text' : 'password'}" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="256" placeholder="AIza…" value="${esc(vm.draft?.apiKey || '')}" />
          <button type="button" class="text-btn" data-action="toggle-key">${vm.showKey ? '숨기기' : '보기'}</button>
        </div>
      </div>
      <div class="field">
        <label for="channel">채널</label>
        <input id="channel" name="channel" type="text" autocomplete="off" maxlength="500" placeholder="@핸들, 채널 주소, 채널 ID, 영상 주소" value="${esc(vm.draft?.channel || '')}" />
        <p class="fine">@핸들, 채널 주소, UC로 시작하는 채널 ID, 영상 주소를 넣을 수 있습니다. 예전 주소(/c/, /user/)는 검색을 한 번 더 해서 하루 한도를 더 씁니다.</p>
      </div>
      <button type="submit" class="btn" ${vm.loading ? 'disabled' : ''}>${vm.loading ? '채널을 확인하는 중…' : '채널 연결하기'}</button>
    </form>
    ${install}
    <button type="button" class="btn ghost" data-action="demo">예시 데이터로 둘러보기</button>
    <p class="fine">예시 화면의 숫자는 만들어진 데이터입니다. 실제 구독자 수가 아닙니다.</p>
    <details class="guide" open>
      <summary>API 키 받는 방법 (무료)</summary>
      ${GUIDE}
    </details>
  </section>`
}

function confirmChannel(channel) {
  const thumb = channel.thumbnail
    ? `<img class="avatar" src="${esc(channel.thumbnail)}" alt="" />`
    : '<div class="avatar fallback" aria-hidden="true"></div>'
  const subs =
    channel.hiddenSubs || channel.subs == null
      ? '구독자 수는 비공개예요'
      : `지금 구독자 ${formatPeople(channel.subs)}`
  return `<section class="confirm">
    <p class="eyebrow">이 채널이 맞나요?</p>
    ${thumb}
    <h2>${esc(channel.title)}</h2>
    <p class="confirm-subs">${subs}</p>
    <button type="button" class="btn" data-action="confirm-channel">맞아요, 이 채널로 볼래요</button>
    <button type="button" class="btn secondary" data-action="cancel-confirm">다시 입력</button>
  </section>`
}

function dashboard(vm) {
  if (!vm.live && !vm.fallbackDate) {
    if (vm.loading) {
      return `<section class="loading-block" aria-busy="true">
        <div class="sk-ring"></div>
        <p>최신 숫자를 불러오는 중이에요.</p>
      </section>`
    }
    return `<section class="empty-block"><p class="empty">아직 보여줄 숫자가 없어요. 새로고침으로 오늘 기록을 받아 주세요.</p></section>`
  }

  const asOf = vm.fallbackDate
    ? `<p class="asof">아래 숫자는 ${formatKoreanDate(vm.fallbackDate)} 기록입니다. 오늘 숫자는 아직 불러오지 못했어요.</p>`
    : ''
  const channelLine =
    vm.channel?.title && vm.channel.title !== '모세수학'
      ? `<p class="channel-line">${esc(vm.channel.title)}</p>`
      : ''
  const rounding =
    vm.subs != null && vm.subs >= 1000
      ? '<p class="fine">1,000명부터는 유튜브가 구독자 수를 앞 세 자리로 반올림해 줍니다.</p>'
      : ''
  const stamp = vm.fetchedAt
    ? `<p class="fine">${vm.loading ? '갱신 중 · ' : ''}마지막 확인 ${formatSeoulTime(vm.fetchedAt)}</p>`
    : ''

  return `<section class="dash">
    ${asOf}
    ${channelLine}
    ${gauge(vm)}
    <p class="remain" data-testid="remain">${esc(vm.remain)}</p>
    ${vm.percent ? `<p class="goal-pct">목표의 ${esc(vm.percent)}</p>` : ''}
    ${rounding}
    <div class="periods">
      ${periodCell('어제 대비', vm.changes.day)}
      ${periodCell('7일', vm.changes.week)}
      ${periodCell('30일', vm.changes.month)}
    </div>
    <div class="metrics">
      <article class="metric"><p class="k">총 조회수</p><p class="v">${vm.views == null ? '—' : formatCount(vm.views)}</p></article>
      <article class="metric"><p class="k">영상</p><p class="v">${vm.videoCount == null ? '—' : formatCount(vm.videoCount)}</p></article>
    </div>
    <article class="card">
      <h2>1,000명 도달 예상</h2>
      ${estimateBlock(vm.estimate)}
    </article>
    ${trendingCard(vm)}
    ${stamp}
    <p class="fine">표시되는 수는 유튜브가 알려 주는 전체 구독자 수입니다. 광고로 들어온 구독자를 나누어 보여 주지는 않습니다.</p>
  </section>`
}

function gauge(vm) {
  const radius = 54
  const circ = 2 * Math.PI * radius
  const ratio = vm.subs == null ? 0 : Math.max(0, Math.min(1, vm.subs / 1000))
  const offset = circ * (1 - ratio)
  const showArc = vm.subs != null && vm.subs > 0
  const number = vm.subs == null ? '비공개' : formatCount(vm.subs)
  return `<div class="gauge">
    <svg viewBox="0 0 140 140" role="img" aria-label="${vm.subs == null ? '구독자 수 비공개' : `구독자 ${number}명`}">
      <circle cx="70" cy="70" r="${radius}" fill="none" stroke="rgba(160,178,192,0.28)" stroke-width="10"></circle>
      ${
        showArc
          ? `<circle class="ring-value" cx="70" cy="70" r="${radius}" fill="none" stroke="#E6C27A" stroke-width="10" stroke-linecap="round" transform="rotate(-90 70 70)" style="--circ:${circ.toFixed(2)};--target:${offset.toFixed(2)}"></circle>`
          : ''
      }
    </svg>
    <div class="gauge-center">
      <p class="num ${vm.subs == null ? 'private' : ''}" data-testid="subs">${number}</p>
      <p class="unit">구독자</p>
    </div>
  </div>`
}

function periodCell(label, change) {
  if (!change || change.status !== 'ok') {
    return `<div><p class="k">${label}</p><p class="v flat">기록 없음</p></div>`
  }
  const cls = change.delta > 0 ? 'up' : 'flat'
  const sub = change.exact ? '' : `<p class="sub">${formatMonthDay(change.baseDate)} 기준</p>`
  return `<div><p class="k">${label}</p><p class="v ${cls}">${formatDelta(change.delta)}</p>${sub}</div>`
}

function estimateBlock(estimate) {
  if (!estimate || estimate.status === 'hidden' || estimate.status === 'na') {
    return '<p class="est-note">구독자 수가 없어 예상일을 계산하지 않아요.</p>'
  }
  if (estimate.status === 'reached') {
    return '<p class="est-date">이미 1,000명 이상이에요</p><p class="est-note">1,000명을 넘으면 유튜브가 구독자 수를 세 자리 유효숫자로 반올림해 알려 줍니다.</p>'
  }
  if (estimate.status === 'not-enough') {
    return '<p class="est-date">아직 계산하지 않아요</p><p class="est-note">예상일을 계산하려면 서로 다른 날짜의 기록이 3일 이상 필요해요. 앱을 며칠 열어 두면 쌓입니다.</p>'
  }
  if (estimate.status === 'no-growth') {
    return `<p class="est-date">날짜를 표시하지 않아요</p><p class="est-note">${formatMonthDay(estimate.from)}부터 ${formatMonthDay(estimate.to)}까지 구독자가 늘지 않아 예상일을 계산할 수 없어요.</p>`
  }
  if (estimate.status === 'too-slow') {
    return `<p class="est-date">5년 안으로는 제시하지 않아요</p><p class="est-note">최근 ${estimate.span}일 평균이 하루 ${formatRate(estimate.rate)}명이라, 이 속도로 날짜를 적으면 너무 멀어집니다.</p>`
  }
  return `<p class="est-date">${formatKoreanDate(estimate.date)}</p><p class="est-note">${formatMonthDay(estimate.from)}부터 ${formatMonthDay(estimate.to)}까지 하루 평균 ${formatRate(estimate.rate)}명 기준입니다. 직선으로 이은 예상이에요.</p>`
}

function trendingCard(vm) {
  if (!vm.trending) {
    return `<article class="card"><h2>요즘 잘 되는 영상</h2><p class="empty">최근 영상 중에서 하루 평균을 계산할 영상이 아직 없어요.</p></article>`
  }
  const note =
    vm.trending.pool === '14d'
      ? '최근 14일 안에 올라온 영상 중 하루 평균 조회수가 가장 높아요.'
      : '최근 영상 중 하루 평균 조회수가 가장 높아요. 14일 안에는 평균을 낼 영상이 없었어요.'
  return `<article class="card">
    <h2>요즘 잘 되는 영상</h2>
    <p class="fine">${note}</p>
    ${videoRow(vm.trending.video, vm.topWeekIds, true)}
    <button type="button" class="text-btn" data-nav="videos">영상 목록 보기</button>
  </article>`
}

function videosScreen(vm) {
  const week = vm.week || []
  const weekBlock = week.length
    ? `<section><h2>이번 주 상위</h2><div class="video-list">${week
        .slice(0, 3)
        .map((video) => videoRow(video, vm.topWeekIds))
        .join('')}</div></section>`
    : '<section><h2>이번 주 상위</h2><p class="empty">이번 주에 올라온 영상이 없어요.</p></section>'
  const all = vm.videos || []
  const allBlock = all.length
    ? `<section><h2>최근 영상</h2><div class="video-list">${all.map((video) => videoRow(video, vm.topWeekIds)).join('')}</div></section>`
    : `<section><h2>최근 영상</h2><p class="empty">${vm.videoCount === 0 ? '아직 올린 영상이 없어요.' : '최근 영상을 찾지 못했어요.'}</p></section>`
  return `<div class="stack">${weekBlock}${allBlock}<p class="fine">하루 평균은 올린 뒤 지난 시간으로 조회수를 나눈 값입니다. 숏츠는 길이가 3분(180초) 이하인 영상입니다.</p></div>`
}

function videoRow(video, topIds, featured = false) {
  const href = video.demo ? null : youtubeWatchUrl(video.id)
  const kind = video.durationSec > 0 ? (video.isShort ? '숏츠' : '롱폼') : '길이 미확인'
  const kindClass = video.isShort ? 'short' : 'long'
  const top = topIds?.includes(video.id) ? '<span class="badge top">이번 주 상위</span>' : ''
  const duration = formatDuration(video.durationSec)
  const perDay =
    video.viewsPerDay == null
      ? video.views != null
        ? '하루 평균은 올린 지 1시간이 안 되어 아직이에요'
        : '하루 평균 없음'
      : `하루 평균 ${formatViewsPerDay(video.viewsPerDay)}회`
  const likes = video.likes == null ? '좋아요 비공개' : `좋아요 ${formatCount(video.likes)}`
  const comments = video.comments == null ? '댓글 비공개' : `댓글 ${formatCount(video.comments)}`
  const views = video.views == null ? '조회 없음' : `조회 ${formatCount(video.views)}`
  const thumbUrl = safeImageUrl(video.thumbnail)
  const thumb = thumbUrl
    ? `<img class="thumb" data-thumb src="${esc(thumbUrl)}" alt="" />`
    : '<span class="thumb-fallback" aria-hidden="true"></span>'
  const inner = `${thumb}<span class="video-copy">
      <span class="video-title">${esc(video.title)}</span>
      <span class="badges"><span class="badge ${kindClass}">${kind}</span>${duration ? `<span class="badge time">${duration}</span>` : ''}${top}</span>
      <span class="video-stat">${views} · ${likes} · ${comments}</span>
      <span class="video-sub">${esc(formatPublished(video.publishedAt))} · ${perDay}</span>
    </span>`
  if (!href) {
    return `<button type="button" class="video ${featured ? 'featured' : ''}" data-action="video-demo">${inner}</button>`
  }
  return `<a class="video ${featured ? 'featured' : ''}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`
}

function historyScreen(vm) {
  const count = vm.history.length
  const chartNote =
    count === 0
      ? '<p class="empty">아직 기록이 없어요. 새로고침하면 오늘의 기록이 저장됩니다.</p>'
      : count === 1
        ? `<div class="chart-wrap">${vm.chart}</div><p class="fine">점이 하나뿐이라 선은 다음 날부터 이어집니다.</p>`
        : `<div class="chart-wrap">${vm.chart}</div>`
  const actions = `<div class="row-actions">
      <button type="button" class="btn" data-action="export" ${vm.demo ? 'disabled' : ''}>기록 내보내기</button>
      <button type="button" class="btn secondary" data-action="pick-import" ${vm.demo ? 'disabled' : ''}>기록 가져오기</button>
      <input id="import-file" class="sr" type="file" accept="application/json,.json" />
    </div>`
  const rows = [...vm.history]
    .reverse()
    .map(
      (snap) => `<li>
        <span>${formatKoreanDate(snap.date)}</span>
        <strong>${snap.subs == null ? '—' : formatPeople(snap.subs)}</strong>
        <span>${snap.views == null ? '' : `조회 ${formatCount(snap.views)}`}</span>
      </li>`,
    )
    .join('')
  return `<section class="stack">
    <h2>구독자 기록</h2>
    <p class="fine">앱을 열거나 새로고침할 때마다 한국 시간으로 하루 하나의 기록이 저장됩니다. 같은 날은 마지막 숫자로 바뀝니다. 지금 ${count}일 기록이 이 기기에 있습니다.</p>
    ${actions}
    ${vm.demo ? '<p class="fine">예시 데이터는 내보내거나 가져올 수 없어요.</p>' : ''}
    ${chartNote}
    ${count ? `<ol class="history-list">${rows}</ol>` : ''}
    <p class="fine">내보낸 파일에는 API 키가 들어 있지 않습니다. 폰을 바꿔도 그 파일을 가져오면 기록이 이어집니다. 같은 날짜는 더 나중에 저장된 숫자가 남습니다.</p>
  </section>`
}

function settingsScreen(vm) {
  const channel = vm.settings
  const install = vm.canInstall
    ? '<button type="button" class="btn secondary" data-action="install">홈 화면에 추가</button>'
    : ''
  if (vm.demo || !channel) {
    return `<section class="stack">
      <h2>설정</h2>
      <p class="empty">예시 화면에는 저장할 설정이 없어요.</p>
      <button type="button" class="btn" data-action="exit-demo">예시 끝내기</button>
      ${install}
    </section>`
  }
  const danger = dangerBox(vm)
  return `<section class="stack">
    <h2>설정</h2>
    <article class="card">
      <p class="k">연결된 채널</p>
      <p class="channel-title">${esc(channel.channelTitle || '채널')}</p>
      <p class="fine">채널 ID</p>
      <p class="channel-id">${esc(channel.channelId)}</p>
      <button type="button" class="text-btn" data-action="copy-channel-id">채널 ID 복사</button>
    </article>
    <form data-form="reconnect" class="stack">
      <div class="field">
        <label for="apiKey">API 키 바꾸기</label>
        <input id="apiKey" name="apiKey" type="${vm.showKey ? 'text' : 'password'}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="256" placeholder="바꾸지 않으려면 비워 두세요" value="${esc(vm.draft?.apiKey || '')}" />
        <button type="button" class="text-btn" data-action="toggle-key">${vm.showKey ? '숨기기' : '보기'}</button>
      </div>
      <div class="field">
        <label for="channel">채널 다시 입력</label>
        <input id="channel" name="channel" type="text" autocomplete="off" maxlength="500" value="${esc(vm.draft?.channel || '')}" />
      </div>
      <button type="submit" class="btn secondary" ${vm.loading ? 'disabled' : ''}>${vm.loading ? '확인 중…' : '다시 연결'}</button>
    </form>
    ${install}
    ${danger || `<div class="row-actions">
      <button type="button" class="btn ghost" data-action="ask-disconnect">연결만 해제</button>
      <button type="button" class="btn danger" data-action="ask-clear">기록까지 모두 지우기</button>
    </div>`}
    <p class="fine">키는 이 브라우저에만 있습니다. 화면을 저장하거나 다른 사람에게 키 칸을 보여 주지 마세요.</p>
    <p class="fine">여기의 구독자 수는 유튜브가 알려 주는 전체 구독자 수입니다. 광고로 들어온 구독자와 그렇지 않은 구독자를 나누어 주지는 않습니다.</p>
    <p class="fine">구독자가 1,000명을 넘으면 유튜브 API는 정확한 수 대신 앞 세 자리로 반올림한 값을 줍니다. 1,000명 목표까지는 정확한 수를 볼 수 있습니다.</p>
    ${vm.demo ? '' : '<p class="fine">아이폰은 사파리 공유 버튼에서 "홈 화면에 추가"를 누르면 설치됩니다. 안드로이드 크롬은 메뉴의 설치 또는 홈 화면 추가를 누릅니다.</p>'}
  </section>`
}

function dangerBox(vm) {
  if (vm.danger === 'disconnect') {
    return `<div class="danger-box">
      <p>키와 채널 연결만 지웁니다. 이 기기의 기록은 남습니다.</p>
      <button type="button" class="btn danger" data-action="confirm-danger">연결 해제</button>
      <button type="button" class="btn ghost" data-action="cancel-danger">취소</button>
    </div>`
  }
  if (vm.danger === 'all') {
    return `<div class="danger-box">
      <p>키, 채널, 기록이 이 기기에서 삭제됩니다. 이미 내보내 둔 파일은 지워지지 않습니다.</p>
      <button type="button" class="btn danger" data-action="confirm-danger">모두 지우기</button>
      <button type="button" class="btn ghost" data-action="cancel-danger">취소</button>
    </div>`
  }
  return ''
}

function questionsScreen(vm) {
  const view = presentQuestions(vm.questions, { filter: vm.questionsFilter, hideDone: vm.hideDone })
  const pane = vm.questionsPane === 'topics' ? 'topics' : 'list'
  const fetched = vm.questions?.fetchedAt ? `마지막 수집 ${formatSeoulTime(vm.questions.fetchedAt)}` : '아직 이 기기에 모은 댓글이 없어요.'
  const spent =
    vm.questions && vm.questions.mode !== 'demo' && vm.questions.fetchedAt
      ? `지난번 약 ${vm.questions.units || 0}유닛을 썼습니다.`
      : ''
  const filterButton = (id, label) =>
    `<button type="button" class="seg-btn ${vm.questionsFilter === id ? 'active' : ''}" data-action="questions-filter" data-filter="${id}" aria-pressed="${vm.questionsFilter === id}">${label}</button>`
  const list =
    view.items.length === 0
      ? '<p class="empty">보여줄 질문이나 다음 영상 요청이 없어요. 댓글을 받으면 물음표, 왜, 어떻게, 궁금, 만들어 주세요 같은 말을 골라 둡니다.</p>'
      : view.items.map((item) => questionCard(item, view.marks)).join('')
  const topics =
    view.topics.length === 0
      ? '<p class="empty">같은 소재가 아직 모이지 않았어요. 처리하지 않은 댓글이 몇 개 모이면 다음 쇼츠 후보로 묶입니다.</p>'
      : view.topics
          .map((topic) => {
            const cards = view.items
              .filter((item) => topic.ids.includes(item.id))
              .map((item) => questionCard(item, view.marks))
              .join('')
            return `<section class="topic">
              <h3>${esc(topic.topic)}</h3>
              <p class="fine">댓글 ${topic.count}개 · 좋아요 합 ${formatCount(topic.likes)} · 점수 ${formatCount(topic.score)}</p>
              ${cards}
            </section>`
          })
          .join('')
  return `<section class="stack" data-testid="questions">
    <h2>질문</h2>
    <p class="fine">저장된 채널과 API 키로, 이 기기의 브라우저가 유튜브 댓글을 직접 받습니다. 작성자 이름은 저장하지 않아요.</p>
    ${vm.demo ? '<p class="fine">아래 댓글은 예시입니다. 실제 시청자가 쓴 글이 아니에요.</p>' : ''}
    <p class="fine">${esc(quotaExplanation())}</p>
    <p class="fine">${esc(fetched)}${spent ? ` ${esc(spent)}` : ''}</p>
    <button type="button" class="btn" data-action="refresh-questions" ${vm.questionsLoading ? 'disabled' : ''}>${vm.questionsLoading ? '댓글을 받는 중…' : '댓글 다시 받기'}</button>
    <div class="seg" role="tablist" aria-label="질문 보기">
      <button type="button" class="seg-btn ${pane === 'list' ? 'active' : ''}" data-action="questions-pane" data-pane="list" aria-pressed="${pane === 'list'}">질문 목록</button>
      <button type="button" class="seg-btn ${pane === 'topics' ? 'active' : ''}" data-action="questions-pane" data-pane="topics" aria-pressed="${pane === 'topics'}">다음 쇼츠 후보</button>
    </div>
    <div class="seg">
      ${filterButton('all', '전체')}
      ${filterButton('question', '질문')}
      ${filterButton('request', '다음 영상 요청')}
    </div>
    <div class="row-actions">
      <button type="button" class="btn secondary" data-action="toggle-hide-done" aria-pressed="${vm.hideDone ? 'true' : 'false'}">${vm.hideDone ? '처리한 댓글 보기' : '처리한 댓글 숨기기'}</button>
      <button type="button" class="btn secondary" data-action="copy-candidates">쇼츠 후보 복사</button>
    </div>
    <p class="fine">별표한 댓글만 글 목록으로 복사됩니다. 기록 내보내기에도 이 표시와 댓글 내용이 들어가고, API 키와 작성자 이름은 빠집니다.</p>
    ${pane === 'topics' ? topics : list}
  </section>`
}

function questionCard(item, marks) {
  const mark = marks[item.id] || {}
  const href = commentWatchUrl(item)
  const badges = [
    item.answered ? '<span class="badge done">답변함</span>' : '<span class="badge wait">미답변</span>',
    item.request ? '<span class="badge request">다음 영상 요청</span>' : '<span class="badge">질문</span>',
    mark.star ? '<span class="badge top">쇼츠 후보</span>' : '',
    mark.done ? '<span class="badge long">처리함</span>' : '',
  ].join('')
  const title = item.videoTitle || (item.videoId ? '영상' : '채널 댓글')
  const link = href
    ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`
    : `<button type="button" class="text-btn" data-action="video-demo">${esc(title)}</button>`
  const when = formatPublished(item.publishedAt) || '날짜 없음'
  return `<article class="q-card ${mark.done ? 'is-done' : ''}">
    <div class="badges">${badges}</div>
    <p class="q-text">${esc(item.text)}</p>
    <p class="q-meta">${link}<span> · ${esc(when)} · 좋아요 ${formatCount(item.likeCount)}</span></p>
    <div class="q-actions">
      <button type="button" class="btn ${mark.star ? '' : 'secondary'}" data-action="toggle-star" data-id="${esc(item.id)}" aria-pressed="${mark.star ? 'true' : 'false'}">⭐ 쇼츠 후보</button>
      <button type="button" class="btn ${mark.done ? '' : 'ghost'}" data-action="toggle-done" data-id="${esc(item.id)}" aria-pressed="${mark.done ? 'true' : 'false'}">✅ 처리함</button>
    </div>
  </article>`
}

function nav(vm) {
  const item = (id, label, icon) =>
    `<button type="button" data-nav="${id}" class="${vm.screen === id ? 'active' : ''}" ${vm.screen === id ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></button>`
  return `<nav class="nav" aria-label="화면">
    ${item('dashboard', '계기판', iconGauge())}
    ${item('videos', '영상', iconPlay())}
    ${item('history', '기록', iconChart())}
    ${item('settings', '설정', iconGear())}
    ${item('questions', '질문', iconQuestion())}
  </nav>`
}

function celebration(celebration) {
  const milestone = celebration.milestone
  const title = milestone === 1000 ? '1,000명 달성' : `${milestone.toLocaleString('ko-KR')}명 달성`
  const remain = celebration.subs >= 1000 ? '목표에 도착했어요.' : `1,000명까지 ${(1000 - celebration.subs).toLocaleString('ko-KR')}명 남았어요.`
  const pieces = Array.from({ length: 28 }, (_, index) => {
    const left = (index * 37) % 100
    const delay = (index % 8) * 0.12
    const duration = 2.4 + (index % 5) * 0.25
    const colors = ['#E6C27A', '#4ECDC4', '#A0B2C0', '#F3E2B8']
    return `<span class="confetti" style="left:${left}%;animation-delay:${delay}s;animation-duration:${duration}s;background:${colors[index % 4]}"></span>`
  }).join('')
  return `<div class="celebrate" role="dialog" aria-modal="true" aria-labelledby="celebrate-title">
    ${pieces}
    <div class="celebrate-card ${milestone === 1000 ? 'goal' : ''}">
      <p class="eyebrow">마일스톤</p>
      <h2 id="celebrate-title">${title}</h2>
      <p>${remain}</p>
      <button type="button" class="btn" data-action="dismiss-celebration">${milestone === 1000 ? '계기판으로' : '계속 보기'}</button>
    </div>
  </div>`
}

function iconGauge() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16.5a8 8 0 1 1 14 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8 16.5a5 5 0 0 1 6.2-4.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
}
function iconPlay() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M11 10l4 2-4 2z" fill="currentColor"/></svg>'
}
function iconChart() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16l4-4 3 2 6-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}
function iconGear() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="9" cy="7" r="2.1" fill="currentColor"/><circle cx="15" cy="12" r="2.1" fill="currentColor"/><circle cx="11" cy="17" r="2.1" fill="currentColor"/></svg>'
}
function iconQuestion() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.2 4.2 19.4l4.1-1.5A7.2 7.2 0 1 0 6 16.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.4 9.8a2.4 2.4 0 1 1 3.1 2.3c-.7.3-1.2.9-1.2 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="11.3" cy="15.7" r="0.8" fill="currentColor"/></svg>'
}
