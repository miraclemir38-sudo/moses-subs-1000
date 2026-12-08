import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export function partitionAssets(names) {
  const visible = names.filter((name) => !name.split('/').some((part) => part.startsWith('.')))
  return {
    dashboard: visible.filter((name) => name !== 'sw.js' && !name.startsWith('dday/') && !name.startsWith('today/') && !name.startsWith('diagnose/') && !name.endsWith('history.json')),
    dday: visible.filter((name) => name.startsWith('dday/') && name !== 'dday/sw.js'),
  }
}

function walk(root, dir = root, found = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(root, path, found)
    else found.push(relative(root, path).split('\\').join('/'))
  }
  return found
}

export function precacheNames({ dashboard, ddayFiles, ddayRefs, mainRefs }) {
  const shared = new Set(mainRefs)
  const ddayExclusive = new Set(ddayRefs.filter((name) => !shared.has(name)))
  return {
    dashboard: dashboard.filter((name) => !ddayExclusive.has(name) && !name.startsWith('today/') && !name.startsWith('diagnose/')),
    dday: [...new Set([...ddayFiles, ...ddayRefs])],
  }
}

export function assetsReferencedBy(html, pagesBase = '/moses-subs-1000/') {
  const names = []
  const pattern = new RegExp(`${pagesBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(assets/[^"'\\s)]+)`, 'g')
  for (const match of html.matchAll(pattern)) names.push(match[1])
  return [...new Set(names)]
}

function stamp(filePath, token, value) {
  const source = readFileSync(filePath, 'utf8')
  if (!source.includes(token)) {
    console.error(`${filePath} 에 ${token} 자리가 없습니다.`)
    process.exit(1)
  }
  writeFileSync(filePath, source.replace(token, value))
}

function main() {
  const dist = fileURLToPath(new URL('../dist/', import.meta.url))
  const pagesBase = '/moses-subs-1000/'
  const parts = partitionAssets(walk(dist))
  const names = precacheNames({
    dashboard: parts.dashboard,
    ddayFiles: parts.dday,
    ddayRefs: assetsReferencedBy(readFileSync(join(dist, 'dday/index.html'), 'utf8'), pagesBase),
    mainRefs: assetsReferencedBy(readFileSync(join(dist, 'index.html'), 'utf8'), pagesBase),
  })
  const dashPrecache = JSON.stringify([...new Set([pagesBase, `${pagesBase}index.html`, ...names.dashboard.map((name) => `${pagesBase}${name}`)])])
  const ddayBase = `${pagesBase}dday/`
  const ddayPrecache = JSON.stringify([...new Set([ddayBase, `${ddayBase}index.html`, ...names.dday.map((name) => `${pagesBase}${name}`)])])
  stamp(join(dist, 'sw.js'), '__PRECACHE__', dashPrecache)
  stamp(join(dist, 'dday/sw.js'), '__DDAY_PRECACHE__', ddayPrecache)
  console.log(`service worker precache ${JSON.parse(dashPrecache).length}, dday ${JSON.parse(ddayPrecache).length}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
