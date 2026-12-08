export const STORAGE_KEY = 'moses-diagnose-v1'

export function emptyState() {
  return { reports: [], drafts: {}, sheets: {} }
}

export function loadState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const data = JSON.parse(raw)
    return {
      reports: Array.isArray(data.reports) ? data.reports : [],
      drafts: data.drafts && typeof data.drafts === 'object' ? data.drafts : {},
      sheets: data.sheets && typeof data.sheets === 'object' ? data.sheets : {},
    }
  } catch {
    return emptyState()
  }
}

export function writeState(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function rememberSheet(state, sheet) {
  if (!sheet.customUnitIds) return state
  return {
    ...state,
    sheets: {
      ...state.sheets,
      [sheet.code]: { grade: sheet.grade, track: sheet.track, unitIds: sheet.customUnitIds },
    },
  }
}

export function upsertReport(state, report) {
  const reports = state.reports.filter((item) => item.id !== report.id)
  reports.unshift(report)
  return { ...state, reports }
}

export function deleteReport(state, id) {
  return { ...state, reports: state.reports.filter((item) => item.id !== id) }
}

export function clearReports(state) {
  return { ...state, reports: [], drafts: {} }
}
