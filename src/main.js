import { createApp } from './app.js'
import { createStorage } from './lib/storage.js'
import './styles.css'

const root = document.querySelector('#app')
const params = new URLSearchParams(location.search)
const demo = params.get('demo') === '1'

const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin)

createApp(root, {
  storage: createStorage(localStorage),
  demo,
  celebrate: demo ? params.get('celebrate') : null,
  assetBase: import.meta.env.BASE_URL,
  baseHref: baseUrl.href,
})

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const worker = new URL('sw.js', baseUrl)
  navigator.serviceWorker.register(worker.href, { scope: baseUrl.href }).catch(() => {})
}
