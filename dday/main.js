import { createDdayApp } from './app.js'
import './styles.css'

const params = new URLSearchParams(location.search)
const root = document.querySelector('#app')

createDdayApp(root, {
  demo: params.get('demo') === '1',
  hash: location.hash,
  storage: localStorage,
  pageUrl: location.href,
})

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const scopeUrl = new URL('dday/', new URL(import.meta.env.BASE_URL, location.origin))
  const worker = new URL('sw.js', scopeUrl)
  navigator.serviceWorker.register(worker.href, { scope: scopeUrl.href }).catch(() => {})
}
