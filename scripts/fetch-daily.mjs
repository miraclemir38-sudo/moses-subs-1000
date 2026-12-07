import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { buildHistoryDocument, fetchTodaySnapshot } from '../src/lib/daily.js'

const apiKey = process.env.YT_API_KEY || ''
const channelId = process.env.CHANNEL_ID || ''

if (!apiKey || !channelId) {
  console.error('저장소 시크릿 YT_API_KEY와 CHANNEL_ID가 필요합니다.')
  process.exit(1)
}
if (!/^UC[\w-]{22}$/.test(channelId)) {
  console.error('CHANNEL_ID는 UC로 시작하는 채널 ID여야 합니다.')
  process.exit(1)
}

const file = new URL('../data/history.json', import.meta.url)
let current = { version: 1, channelId, snapshots: [] }
if (existsSync(file)) {
  try {
    current = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    console.error('data/history.json을 읽지 못했습니다.')
    process.exit(1)
  }
}
if (current.channelId && current.channelId !== channelId) {
  console.error('data/history.json의 채널과 CHANNEL_ID가 다릅니다. 파일을 섞지 않으려고 중단했습니다.')
  process.exit(1)
}

let result
try {
  result = await fetchTodaySnapshot({ apiKey, channelId, now: new Date() })
} catch (error) {
  const message = error instanceof Error ? error.message : '가져오기에 실패했습니다.'
  console.error(message.includes(apiKey) ? '가져오기에 실패했습니다.' : message)
  process.exit(1)
}

if (result.skipped) {
  console.log('구독자 수가 비공개라 기록을 남기지 않았습니다.')
  process.exit(0)
}

const next = buildHistoryDocument(current, result.snapshot, channelId, new Date().toISOString())
writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`)
console.log(`기록 ${result.snapshot.date} 구독자 ${result.snapshot.subs}`)
