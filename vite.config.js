import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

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
  plugins: [staticSiteExtras()],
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
