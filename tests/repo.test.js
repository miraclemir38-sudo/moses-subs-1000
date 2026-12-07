import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

function files(dir, found = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) files(path, found)
    else found.push(path)
  }
  return found
}

describe('저장소', () => {
  it('안내 문서에 설치와 호스팅과 키 발급이 있다', () => {
    const readme = readFileSync(join(root, 'README.md'), 'utf8')
    expect(readme).toContain('API 키')
    expect(readme).toContain('YouTube Data API v3')
    expect(readme).toContain('GitHub Pages')
    expect(readme).toContain('miraclemir38-sudo')
    expect(readme).toContain('홈 화면')
    expect(readme).toContain('YT_API_KEY')
    expect(readme).toContain('CHANNEL_ID')
    expect(readme).toContain('예시 데이터')
    expect(readme).toContain('세 자리')
    expect(readme).toContain('npm run dev')
  })

  it('소스에 API 키를 넣지 않는다', () => {
    const offenders = []
    for (const path of files(root)) {
      if (/\.(png|jpg|jpeg|webp|gif|ico)$/i.test(path)) continue
      const text = readFileSync(path, 'utf8')
      if (/AIza[0-9A-Za-z\-_]{10,}/.test(text)) offenders.push(relative(root, path))
    }
    expect(offenders).toEqual([])
  })

  it('빈 기록 파일과 설치 매니페스트가 있다', () => {
    const history = JSON.parse(readFileSync(join(root, 'data/history.json'), 'utf8'))
    expect(history.snapshots).toEqual([])
    const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'))
    expect(manifest.name).toBe('구독자 1,000명 계기판')
    expect(manifest.display).toBe('standalone')
    expect(manifest.scope).toBe('/moses-subs-1000/')
    expect(manifest.start_url).toBe('/moses-subs-1000/')
    const html = readFileSync(join(root, 'index.html'), 'utf8')
    expect(html).toContain('lang="ko"')
    expect(html).toContain('manifest.webmanifest')
  })
})
