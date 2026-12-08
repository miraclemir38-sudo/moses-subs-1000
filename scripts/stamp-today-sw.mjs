import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

function walk(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, found)
    else found.push(relative(dir, path).split('\\').join('/'))
  }
  return found
}

export function stampToday(distToday) {
  const swPath = join(distToday, 'sw.js')
  const files = walk(distToday)
    .filter((name) => name !== 'sw.js' && !name.endsWith('.md') && !name.endsWith('logo-source.png'))
    .map((name) => `/moses-subs-1000/today/${name}`)
  const precache = JSON.stringify([...new Set(['/moses-subs-1000/today/', '/moses-subs-1000/today/index.html', ...files])])
  const source = readFileSync(swPath, 'utf8')
  const token = '[] /* __TODAY_PRECACHE__ */'
  if (!source.includes(token)) {
    console.error('today 서비스 워커에 프리캐시 자리가 없습니다.')
    process.exit(1)
  }
  writeFileSync(swPath, source.replace(token, precache))
  console.log(`today service worker precache ${JSON.parse(precache).length}`)
}
