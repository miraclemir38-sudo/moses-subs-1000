import { normalizeMarks, normalizeQuestionItems } from './questions.js'

const SETTINGS = 'subs1000.settings'
const HISTORY = 'subs1000.history'
const CELEBRATED = 'subs1000.celebrated'
const PENDING = 'subs1000.pending'
const QUESTIONS = 'subs1000.questions'

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function memoryLocalStorage() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

export function createStorage(storage) {
  return {
    loadSettings() {
      const value = readJson(storage, SETTINGS, null)
      if (!value || typeof value !== 'object') return null
      if (typeof value.apiKey !== 'string' || typeof value.channelId !== 'string') return null
      return {
        apiKey: value.apiKey,
        channelId: value.channelId,
        channelTitle: typeof value.channelTitle === 'string' ? value.channelTitle : '',
        uploadsPlaylistId: typeof value.uploadsPlaylistId === 'string' ? value.uploadsPlaylistId : '',
        channelQuery: typeof value.channelQuery === 'string' ? value.channelQuery : '',
      }
    },
    saveSettings(settings) {
      storage.setItem(
        SETTINGS,
        JSON.stringify({
          apiKey: settings.apiKey,
          channelId: settings.channelId,
          channelTitle: settings.channelTitle || '',
          uploadsPlaylistId: settings.uploadsPlaylistId || '',
          channelQuery: settings.channelQuery || '',
        }),
      )
    },
    clearSettings() {
      storage.removeItem(SETTINGS)
    },
    loadHistory(channelId) {
      const raw = readJson(storage, HISTORY, { channels: {} })
      const list = raw?.channels?.[channelId]
      return Array.isArray(list) ? list : []
    },
    saveHistory(channelId, snapshots) {
      const raw = readJson(storage, HISTORY, { version: 1, channels: {} })
      const channels = raw?.channels && typeof raw.channels === 'object' ? raw.channels : {}
      channels[channelId] = snapshots
      storage.setItem(HISTORY, JSON.stringify({ version: 1, channels }))
    },
    loadCelebrated(channelId) {
      const raw = readJson(storage, CELEBRATED, {})
      const list = raw?.[channelId]
      return Array.isArray(list) ? list.filter((item) => Number.isInteger(item)) : []
    },
    saveCelebrated(channelId, marks) {
      const raw = readJson(storage, CELEBRATED, {})
      raw[channelId] = marks
      storage.setItem(CELEBRATED, JSON.stringify(raw))
    },
    loadPending(channelId) {
      const raw = readJson(storage, PENDING, {})
      const pending = raw?.[channelId]
      if (!pending || !Number.isInteger(pending.milestone)) return null
      return pending
    },
    savePending(channelId, pending) {
      const raw = readJson(storage, PENDING, {})
      if (pending) raw[channelId] = pending
      else delete raw[channelId]
      storage.setItem(PENDING, JSON.stringify(raw))
    },
    loadQuestions(channelId) {
      const raw = readJson(storage, QUESTIONS, { channels: {} })
      const value = raw?.channels?.[channelId]
      if (!value || typeof value !== 'object') return null
      return {
        fetchedAt: typeof value.fetchedAt === 'string' ? value.fetchedAt : null,
        units: Number.isFinite(Number(value.units)) ? Number(value.units) : 0,
        scanned: Number.isFinite(Number(value.scanned)) ? Number(value.scanned) : 0,
        mode: typeof value.mode === 'string' ? value.mode : '',
        items: normalizeQuestionItems(value.items),
        marks: normalizeMarks(value.marks),
      }
    },
    saveQuestions(channelId, cache) {
      const raw = readJson(storage, QUESTIONS, { version: 1, channels: {} })
      const channels = raw?.channels && typeof raw.channels === 'object' ? raw.channels : {}
      channels[channelId] = {
        fetchedAt: cache?.fetchedAt || null,
        units: Number(cache?.units) || 0,
        scanned: Number(cache?.scanned) || 0,
        mode: cache?.mode || '',
        items: normalizeQuestionItems(cache?.items),
        marks: normalizeMarks(cache?.marks),
      }
      storage.setItem(QUESTIONS, JSON.stringify({ version: 1, channels }))
    },
    clearAll() {
      storage.removeItem(SETTINGS)
      storage.removeItem(HISTORY)
      storage.removeItem(CELEBRATED)
      storage.removeItem(PENDING)
      storage.removeItem(QUESTIONS)
    },
  }
}
