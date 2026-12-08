import { emptyBoard, parseBoardImport } from './model.js'

export const BOARD_KEY = 'moses-dday-v1'

export function loadBoard(storage) {
  try {
    const raw = storage.getItem(BOARD_KEY)
    if (!raw) return emptyBoard()
    const parsed = parseBoardImport(JSON.parse(raw))
    if (parsed.error) return emptyBoard()
    return parsed.board
  } catch {
    return emptyBoard()
  }
}

export function saveBoard(storage, board) {
  storage.setItem(
    BOARD_KEY,
    JSON.stringify({
      version: 1,
      showBrand: board.showBrand !== false,
      schools: board.schools,
    }),
  )
}
