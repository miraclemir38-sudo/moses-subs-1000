import { createApp } from './app.js'
import { createStorage } from './lib/storage.js'
import './styles.css'

const root = document.querySelector('#app')
const params = new URLSearchParams(location.search)
const demo = params.get('demo') === '1'

createApp(root, {
  storage: createStorage(localStorage),
  demo,
  celebrate: demo ? params.get('celebrate') : null,
})

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const worker = new URL('./sw.js', document.baseURI)
  navigator.serviceWorker.register(worker.href).catch(() => {})
}
