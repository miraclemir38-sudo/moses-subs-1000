import { getChannelById } from './api.js'
import { seoulDate } from './format.js'
import { mergeSnapshots } from './history.js'

export async function fetchTodaySnapshot({ apiKey, channelId, fetchImpl = fetch, now = new Date() }) {
  const channel = await getChannelById(apiKey, channelId, fetchImpl)
  if (!channel) {
    const error = new Error('채널을 찾지 못했어요. CHANNEL_ID를 확인해 주세요.')
    throw error
  }
  if (channel.hiddenSubs || channel.subs == null) {
    return { skipped: true, reason: 'hidden' }
  }
  return {
    skipped: false,
    channelId: channel.id,
    snapshot: {
      date: seoulDate(now),
      subs: channel.subs,
      views: channel.views,
      videos: channel.videos,
      savedAt: now.toISOString(),
    },
  }
}

export function buildHistoryDocument(current, snapshot, channelId, updatedAt) {
  return {
    version: 1,
    channelId,
    updatedAt,
    snapshots: mergeSnapshots(current?.snapshots || [], [snapshot]),
  }
}
