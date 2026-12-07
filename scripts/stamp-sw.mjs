import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const swPath = join(dist, 'sw.js')

function walk(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, found)
    else found.push(relative(dist, path).split('\\').join('/'))
  }
  return found
}

const pagesBase = '/moses-subs-1000/'
const files = walk(dist)
  .filter((name) => name !== 'sw.js' && !name.endsWith('history.json') && !name.split('/').some((part) => part.startsWith('.')))
  .map((name) => `${pagesBase}${name}`)
const precache = JSON.stringify([...new Set([pagesBase, `${pagesBase}index.html`, ...files])])
const source = readFileSync(swPath, 'utf8')
if (!source.includes('__PRECACHE__')) {
  console.error('서비스 워커에 __PRECACHE__ 자리가 없습니다.')
  process.exit(1)
}
writeFileSync(swPath, source.replace('__PRECACHE__', precache))
console.log(`service worker precache ${JSON.parse(precache).length}`)
