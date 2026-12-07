import { subscriberChartSvg } from '../lib/chart.js'
import { formatPercent, remainingText, seoulDate } from '../lib/format.js'
import { estimateGoal, periodChange } from '../lib/history.js'
import { pickTrending, videosThisWeek, viewsPerDay } from '../lib/videos.js'

const GOAL = 1000

export function buildViewModel(state, now) {
  const today = seoulDate(now)
  const live = Boolean(state.channel && state.fetchedAt)
  const history = Array.isArray(state.history) ? state.history : []
  const latest = [...history].reverse().find((item) => item.subs != null) || null
  const fallback = !live && state.error && latest ? latest : null
  const subs = live ? state.channel.subs : fallback ? fallback.subs : null
  const views = live ? state.channel.views : fallback ? fallback.views : null
  const videoCount = live ? state.channel.videos : fallback ? fallback.videos : null
  const referenceDate = live ? today : fallback?.date || today
  const videos = (state.videos || []).map((video) => ({
    ...video,
    viewsPerDay: viewsPerDay(video.views, video.publishedAt, now),
    isShort: video.durationSec > 0 && video.durationSec <= 180,
  }))
  const week = videosThisWeek(videos, now)
  const topWeekIds = week
    .filter((video) => (video.views || 0) > 0)
    .slice(0, 3)
    .map((video) => video.id)

  return {
    ...state,
    today,
    live,
    fallbackDate: fallback?.date || null,
    subs,
    views,
    videoCount,
    hiddenSubs: live ? Boolean(state.channel.hiddenSubs) : false,
    remain: remainingText(subs, GOAL),
    percent: formatPercent(subs, GOAL),
    changes: {
      day: periodChange(history, referenceDate, 1, subs),
      week: periodChange(history, referenceDate, 7, subs),
      month: periodChange(history, referenceDate, 30, subs),
    },
    estimate: estimateGoal(history, subs, referenceDate, GOAL),
    videos,
    week,
    topWeekIds,
    trending: pickTrending(videos, now),
    chart: subscriberChartSvg(history),
    history,
    connected: Boolean(state.settings) || Boolean(state.demo),
  }
}
