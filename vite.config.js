import { cpSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { stampToday } from './scripts/stamp-today-sw.mjs'

function todaySite() {
  const root = resolve('today')
  const mount = '/moses-subs-1000/today'
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  }
  const serve = (req, res, next) => {
    const raw = decodeURIComponent((req.url || '').split('?')[0])
    if (raw !== mount && !raw.startsWith(`${mount}/`)) return next()
    let rel = raw.slice(mount.length).replace(/^\/+/, '')
    if (rel === '') rel = 'index.html'
    const path = normalize(join(root, rel))
    if (path !== root && !path.startsWith(root + sep)) return next()
    let file = path
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) || !statSync(file).isFile()) return next()
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
    createReadStream(file).pipe(res)
  }
  return {
    name: 'today-site',
    configureServer(server) {
      server.middlewares.use(serve)
    },
    closeBundle() {
      if (process.env.VITEST) return
      const dest = resolve('dist/today')
      cpSync(root, dest, {
        recursive: true,
        filter: (src) => !src.endsWith(`${sep}logo-source.png`),
      })
      stampToday(dest)
    },
  }
}

function diagnoseSite() {
  const root = resolve('diagnose')
  const mount = '/moses-subs-1000/diagnose'
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  }
  const serve = (req, res, next) => {
    const raw = decodeURIComponent((req.url || '').split('?')[0])
    if (raw !== mount && !raw.startsWith(`${mount}/`)) return next()
    let rel = raw.slice(mount.length).replace(/^\/+/, '')
    if (rel === '') rel = 'index.html'
    const path = normalize(join(root, rel))
    if (path !== root && !path.startsWith(root + sep)) return next()
    let file = path
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) || !statSync(file).isFile()) return next()
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
    createReadStream(file).pipe(res)
  }
  return {
    name: 'diagnose-site',
    configureServer(server) {
      server.middlewares.use(serve)
    },
    closeBundle() {
      if (process.env.VITEST) return
      cpSync(root, resolve('dist/diagnose'), { recursive: true })
    },
  }
}

const rootDir = fileURLToPath(new URL('.', import.meta.url))

function staticSiteExtras() {
  const historyPath = resolve('data/history.json')
  const sendHistory = (res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end(readFileSync(historyPath))
  }
  return {
    name: 'static-site-extras',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path?.endsWith('/data/history.json')) {
          sendHistory(res)
          return
        }
        next()
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'data/history.json',
        source: readFileSync(historyPath),
      })
    },
  }
}

export const pagesBase = '/moses-subs-1000/'

export default defineConfig({
  base: pagesBase,
  plugins: [staticSiteExtras(), todaySite(), diagnoseSite()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        dday: resolve(rootDir, 'dday/index.html'),
      },
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.js'],
  },
})
