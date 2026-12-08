import { beforeEach, describe, expect, it } from 'vitest'
import { createDiagnoseApp } from '../diagnose/app.js'
import { STORAGE_KEY } from '../diagnose/lib/storage.js'

function memory() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

function click(root, selector) {
  const node = root.querySelector(selector)
  expect(node, selector).toBeTruthy()
  node.click()
}

describe('진단 화면', () => {
  let storage
  let app

  beforeEach(() => {
    storage = memory()
    document.body.innerHTML = '<div id="app"></div>'
    window.location.hash = '#/'
    app = createDiagnoseApp(document.querySelector('#app'), { storage })
  })

  it('학년을 고르면 진단 코드가 인쇄 용지에 나온다', () => {
    click(document, '[data-action="grade"][data-value="m2"]')
    click(document, '[data-action="term"][data-value="late"]')
    click(document, '[data-action="track"][data-value="A"]')
    click(document, '[data-action="open-sheet"]')
    expect(document.body.textContent).toContain('M2-L-A')
    expect(document.body.textContent).toContain('입학 상담 진단지')
    expect(document.body.textContent).not.toMatch(/교습비|수강료/)
    expect(document.querySelector('.paper-exam img').getAttribute('src')).toBe('https://i.ibb.co/FkKHd5BJ/logo.png')
    expect(document.querySelectorAll('.problem')).toHaveLength(15)
  })

  it('정답을 누르면 일치라고 표시하고, 예시 리포트는 저장하지 않는다', () => {
    click(document, '[data-action="demo"]')
    expect(document.body.textContent).toContain('예시 데이터')
    expect(document.body.textContent).toContain('내신 중위')
    expect(document.body.textContent).toContain('개념 부족형')
    expect(storage.getItem(STORAGE_KEY)).toBeNull()

    window.location.hash = '#/'
    click(document, '[data-action="open-sheet"]')
    click(document, '[data-action="jump-grade"]')
    const name = document.querySelector('[data-field="name"]')
    name.value = '민준'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    click(document, '[data-correct="1"]')
    expect(document.body.textContent).toContain('입력과 정답 일치')
    click(document, '[data-action="save-report"]')
    expect(document.body.textContent).toContain('민준')
    const saved = JSON.parse(storage.getItem(STORAGE_KEY))
    expect(saved.reports).toHaveLength(1)
    expect(saved.reports[0].name).toBe('민준')
    app.destroy()
  })
})
