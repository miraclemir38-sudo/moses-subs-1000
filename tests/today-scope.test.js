import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('서비스워커 범위', () => {
  it('계기판 워커는 today와 dday를 건너뛴다', () => {
    const source = readFileSync('public/sw.js', 'utf8')
    expect(source).toContain("pathname === '/moses-subs-1000/today'")
    expect(source).toContain("pathname.startsWith('/moses-subs-1000/today/')")
    expect(source).toContain("pathname === '/moses-subs-1000/dday'")
    expect(source).toContain("pathname.startsWith('/moses-subs-1000/dday/')")
    const stamp = readFileSync('scripts/stamp-sw.mjs', 'utf8')
    expect(stamp).toContain("startsWith('today/')")
    expect(stamp).toContain("startsWith('dday/')")
  })

  it('오늘의 앱 워커는 자신의 폴더만 본다', () => {
    const source = readFileSync('today/sw.js', 'utf8')
    expect(source).toContain('/moses-subs-1000/today/')
    expect(source).toContain('__TODAY_PRECACHE__')
    const manifest = JSON.parse(readFileSync('today/manifest.webmanifest', 'utf8'))
    expect(manifest.scope).toBe('/moses-subs-1000/today/')
    expect(manifest.start_url).toBe('/moses-subs-1000/today/')
  })
})
