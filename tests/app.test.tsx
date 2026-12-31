import { GlobalWindow } from 'happy-dom'
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import type { Attempt, BankLocalePack, Question } from '../src/types.ts'

// Set up happy-dom globals before importing @testing-library/react
const happyWindow = new GlobalWindow({ url: 'http://127.0.0.1:8765/' })
const g = globalThis as Record<string, unknown>
g.window = happyWindow
g.document = happyWindow.document
g.navigator = happyWindow.navigator
g.location = happyWindow.location
g.history = happyWindow.history
g.localStorage = happyWindow.localStorage
g.sessionStorage = happyWindow.sessionStorage
g.HTMLElement = happyWindow.HTMLElement
g.Element = happyWindow.Element
g.Node = happyWindow.Node
g.Event = happyWindow.Event
g.MouseEvent = happyWindow.MouseEvent
g.KeyboardEvent = happyWindow.KeyboardEvent
g.StorageEvent = happyWindow.StorageEvent
g.HTMLInputElement = happyWindow.HTMLInputElement
g.HTMLButtonElement = happyWindow.HTMLButtonElement
g.HTMLDialogElement = happyWindow.HTMLDialogElement
g.HTMLMetaElement = happyWindow.HTMLMetaElement
g.HTMLTemplateElement = happyWindow.HTMLTemplateElement
g.SVGElement = happyWindow.SVGElement
g.getComputedStyle = happyWindow.getComputedStyle.bind(happyWindow)
g.requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0)
g.cancelAnimationFrame = (id: number) => clearTimeout(id)
g.__TANDAS_DEV__ = false

// Polyfill native <dialog> methods for happy-dom
const dialogProto = happyWindow.HTMLDialogElement.prototype
if (typeof dialogProto.showModal !== 'function') {
  dialogProto.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
    this.open = true
  }
}
if (typeof dialogProto.close !== 'function') {
  dialogProto.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.open = false
    this.dispatchEvent(new happyWindow.Event('close') as unknown as Event)
  }
}

// Polyfill matchMedia / scrollTo / scrollBy / confirm
happyWindow.matchMedia = (() => ({
  matches: false,
  media: '',
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false
})) as unknown as typeof happyWindow.matchMedia
happyWindow.scrollTo = () => {}
happyWindow.scrollBy = () => {}
g.confirm = () => true

const { act, cleanup, fireEvent, render, waitFor } = await import('@testing-library/react')
const { App } = await import('../src/App.tsx')

const bank = JSON.parse(
  readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')
) as Question[]

const packs = {
  ca: JSON.parse(
    readFileSync(new URL('../data/bank/ca.json', import.meta.url), 'utf8')
  ) as BankLocalePack,
  es: JSON.parse(
    readFileSync(new URL('../data/bank/es.json', import.meta.url), 'utf8')
  ) as BankLocalePack,
  en: JSON.parse(
    readFileSync(new URL('../data/bank/en.json', import.meta.url), 'utf8')
  ) as BankLocalePack
}

const realNow = Date.now

beforeEach(() => {
  happyWindow.localStorage.clear()
  happyWindow.localStorage.setItem('tandas.lang', 'es')
  happyWindow.sessionStorage.clear()
  happyWindow.document.body.innerHTML = ''
  happyWindow.document.head.innerHTML = '<meta name="theme-color" content="#f6f8fc">'
  const importInput = happyWindow.document.createElement('input')
  importInput.type = 'file'
  importInput.id = 'import'
  importInput.hidden = true
  happyWindow.document.body.appendChild(importInput)
  happyWindow.location.hash = '#hoy'
  Date.now = () => Date.UTC(2026, 11, 30, 12, 0, 0)
})

afterEach(() => {
  cleanup()
  Date.now = realNow
})

test('Home renders Topic 6 normally (no Extra) and triggers Brasa 100+ EXPLAIN ANALYZE easter egg', () => {
  const now = Date.now()
  const log: Attempt[] = bank.slice(0, 105).map((q, i) => ({
    id: `run01-${q.id}`,
    q: q.id,
    v: q.answer,
    t: now - (105 - i) * 1000,
    run: 'run01',
    exam: false
  }))
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({ log, pins: {}, run: null })
  )

  const { container } = render(<App questions={bank} />)
  expect(container.textContent).toContain('Vistas materializadas')
  expect(container.textContent).not.toContain('Extra')
  expect(container.textContent).toContain('105 / 30')
  expect(container.querySelector('.stack--legend')).not.toBeNull()
  expect(container.querySelector('[data-a="easter-egg"]')).not.toBeNull()
  expect(container.querySelector('.dev-fab')).toBeNull()
  expect(container.querySelector('dialog[open]')).toBeNull()

  fireEvent.click(container.querySelector('[data-a="easter-egg"]')!)
  const opened = container.querySelector('dialog[open]')
  expect(opened?.textContent).toContain('EXPLAIN (ANALYZE, BUFFERS)')
  const term = opened!.querySelector('[role="button"]')!
  fireEvent.click(term)
  expect(opened?.textContent).toContain('105')
  expect(opened?.textContent).toContain('Compartir')
  expect(opened?.textContent).toContain('COMMIT y seguir')
  const viewLogBtn = [...opened!.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Ver EXPLAIN')
  )!
  expect(viewLogBtn).not.toBeUndefined()
  fireEvent.click(viewLogBtn)
  expect(opened?.textContent).toContain('actual rows=105')
  expect(opened?.textContent).toContain('Execution Time: 0.00 ms (pinned in RAM)')
  expect(opened?.textContent).toContain('Volver a tarjeta')
  fireEvent.click(opened!.querySelector('button[aria-label="Cerrar"]')!)
  expect(container.querySelector('dialog[open]')).toBeNull()

  const start = [...container.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Practicar 5 más')
  )
  fireEvent.click(start!)
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(happyWindow.localStorage.getItem('tandas.easter.day')).not.toBeNull()
  expect(container.querySelector('dialog[open]')?.textContent).toContain(
    'EXPLAIN (ANALYZE, BUFFERS)'
  )
  fireEvent.click(container.querySelector('dialog[open] button[aria-label="Cerrar"]')!)

  const resume = [...container.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Continuar')
  )
  fireEvent.click(resume!)
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(container.querySelector('dialog[open]')).toBeNull()
})

test('Syllabus settings filters Parcial 2 (7-12, 249 q.) and preserves progress', () => {
  const now = Date.now()
  const q6 = bank.find((q) => q.chapter === 6)!
  const q7 = bank.find((q) => q.chapter === 7)!
  const log: Attempt[] = [
    { id: `seed1-${q6.id}`, q: q6.id, v: q6.answer, t: now - 2000, run: 'seed1', exam: false },
    { id: `seed1-${q7.id}`, q: q7.id, v: q7.answer, t: now - 1000, run: 'seed1', exam: false }
  ]
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({ log, pins: {}, run: null })
  )

  const { container, getByRole, getByText } = render(<App questions={bank} />)
  fireEvent.click(container.querySelector('.settings-btn')!)

  expect(getByRole('dialog')).not.toBeNull()
  expect(getByText('Listo')).not.toBeNull()
  fireEvent.click(getByRole('radio', { name: /Parcial 2/ }))
  fireEvent.click(getByText('Aplicar temario'))

  const scope = JSON.parse(happyWindow.localStorage.getItem('tandas.scope') ?? '{}') as {
    mode?: string
  }
  expect(scope.mode).toBe('p2')
  expect(container.querySelector('.settings-btn i')).toBeNull()
  expect(container.querySelector('.settings-btn')?.getAttribute('aria-label')).toContain(
    'Parcial 2'
  )
  expect(getByText('Parcial 2').getAttribute('aria-label')).toContain('temas 7–12')
  expect(container.textContent).toContain('1 de 249 vistas')
  expect(container.textContent).not.toContain('Vistas materializadas')

  const stored = JSON.parse(happyWindow.localStorage.getItem('tandas.dbd.2026.1') ?? '{}') as {
    log: Attempt[]
  }
  expect(stored.log.length).toBe(2)
  expect(stored.log[0]?.q).toBe(q6.id)
})

test('SRS scheduling: 3 spaced hits marks retained, wrong resets streak', () => {
  const dayMs = 86400000
  const d0 = Date.UTC(2026, 11, 20, 12, 0, 0)
  Date.now = () => d0 + 5 * dayMs
  const qA = bank[0]!
  const qB = bank[1]!
  const log: Attempt[] = [
    { id: `s1run-${qA.id}`, q: qA.id, v: qA.answer, t: d0, run: 's1run', exam: false },
    { id: `s2run-${qA.id}`, q: qA.id, v: qA.answer, t: d0 + 1 * dayMs, run: 's2run', exam: false },
    { id: `s3run-${qA.id}`, q: qA.id, v: qA.answer, t: d0 + 4 * dayMs, run: 's3run', exam: false },
    { id: `s1run-${qB.id}`, q: qB.id, v: qB.answer, t: d0, run: 's1run', exam: false },
    { id: `s2run-${qB.id}`, q: qB.id, v: qB.answer, t: d0 + 1 * dayMs, run: 's2run', exam: false },
    {
      id: `s3run-${qB.id}`,
      q: qB.id,
      v: (qB.answer + 1) % qB.options.length,
      t: d0 + 4 * dayMs,
      run: 's3run',
      exam: false
    }
  ]
  happyWindow.location.hash = '#progreso'
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({ log, pins: {}, run: null })
  )

  const { container } = render(<App questions={bank} />)
  expect(container.textContent).toContain('Retenidas1')
  expect(container.textContent).toContain('Preguntas vistas2 / 271')
})

test('Corrupted localStorage recovery & v1 import deduplication invariant', async () => {
  const now = Date.now()
  const q1 = bank[0]!
  const validEv: Attempt = {
    id: `abcde-${q1.id}`,
    q: q1.id,
    v: q1.answer,
    t: now - 5000,
    run: 'abcde',
    exam: false
  }
  const badEv = { id: 'bad', q: 9999, v: 0, t: now, run: 'bad', exam: false }
  happyWindow.location.hash = '#progreso'
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({
      log: [validEv, badEv],
      pins: { [String(q1.id)]: { on: true, t: now - 5000 } },
      run: null
    })
  )

  const { container } = render(<App questions={bank} />)
  expect(container.textContent).toContain('Se ha recuperado el progreso válido.')

  const q2 = bank[1]!
  const newEv: Attempt = {
    id: `fghij-${q2.id}`,
    q: q2.id,
    v: q2.answer,
    t: now - 2000,
    run: 'fghij',
    exam: false
  }
  const payload = JSON.stringify({
    version: 1,
    log: [validEv, newEv],
    pins: { [String(q1.id)]: { on: false, t: now - 1000 } }
  })
  const importEl = happyWindow.document.getElementById('import')!
  const fakeFile = new happyWindow.File([payload], 'backup.json', { type: 'application/json' })
  Object.defineProperty(importEl, 'files', { value: [fakeFile], configurable: true })
  fireEvent.change(importEl as unknown as Element)

  await waitFor(() => {
    const merged = JSON.parse(happyWindow.localStorage.getItem('tandas.dbd.2026.1') ?? '{}') as {
      log: Attempt[]
      pins: Record<string, { on: boolean }>
    }
    expect(merged.log.length).toBe(2)
    expect(merged.pins[String(q1.id)]?.on).toBe(false)
  })
})

test('Hash routing switches views and quiz keeps lang="ca" on question/options & lang="es" on explanation', () => {
  const { container, getByText } = render(<App questions={bank} />)
  expect(container.textContent).toContain('Objetivo de hoy')

  act(() => {
    happyWindow.location.hash = '#repaso/fallos'
    happyWindow.dispatchEvent(new happyWindow.Event('hashchange'))
  })
  expect(container.querySelector('h1')?.textContent).toBe('Repaso')
  expect(container.textContent).toContain('Sin fallos pendientes')

  act(() => {
    happyWindow.location.hash = '#simulacro'
    happyWindow.dispatchEvent(new happyWindow.Event('hashchange'))
  })
  expect(container.querySelector('h1')?.textContent).toBe('Simulacro')

  act(() => {
    happyWindow.location.hash = '#progreso'
    happyWindow.dispatchEvent(new happyWindow.Event('hashchange'))
  })
  expect(container.querySelector('h1')?.textContent).toBe('Progreso')

  act(() => {
    happyWindow.location.hash = '#hoy'
    happyWindow.dispatchEvent(new happyWindow.Event('hashchange'))
  })
  fireEvent.click(getByText('Empezar 5 preguntas'))

  const qHeading = container.querySelector('.quiz h1')
  expect(qHeading?.getAttribute('lang')).toBe('ca')
  const firstOpt = container.querySelector('[data-option="0"]')!
  expect(firstOpt.querySelector('b')?.getAttribute('lang')).toBe('ca')

  fireEvent.click(firstOpt)
  expect(container.querySelector('.reason p')?.getAttribute('lang')).toBe('es')

  // Focus mode toggle hides .quiz-top and .quiz-foot
  expect(container.querySelector('.quiz-top')).not.toBeNull()
  fireEvent.click(container.querySelector('.focus-btn')!)
  expect(container.querySelector('.quiz.focused')).not.toBeNull()
  expect(container.querySelector('.quiz-top')).toBeNull()
  expect(container.querySelector('.quiz-foot')).toBeNull()
})

test('Quiz keyboard shortcuts: Z toggles Focus mode and Escape pauses back to Hoy', () => {
  const { container, getByText } = render(<App questions={bank} />)
  fireEvent.click(getByText('Empezar 5 preguntas'))
  expect(container.querySelector('.quiz.focused')).toBeNull()

  fireEvent.keyDown(document, { key: 'z' })
  expect(container.querySelector('.quiz.focused')).not.toBeNull()

  fireEvent.keyDown(document, { key: 'Z' })
  expect(container.querySelector('.quiz.focused')).toBeNull()

  fireEvent.keyDown(document, { key: 'Escape' })
  expect(container.textContent).toContain('Objetivo de hoy')
  expect(container.textContent).toContain('Continuar tanda rápida')
})

test('RecapView preserves manual <details> open/closed state across pin and filter toggles', () => {
  const now = Date.now()
  const qs = bank.slice(0, 2)
  const q0 = qs[0]!
  const q1 = qs[1]!
  const run = {
    id: 'recap1',
    list: [q0.id, q1.id],
    i: 1,
    label: 'Tanda rápida',
    exam: false,
    answers: [q0.answer, (q1.answer + 1) % q1.options.length],
    started: now - 5000
  }
  happyWindow.location.hash = '#resultado'
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({ log: [], pins: {}, run: null, last: run })
  )

  const { container } = render(<App questions={bank} />)
  const solvedCard = container.querySelector(`details[data-q="${q0.id}"]`) as HTMLDetailsElement
  const missedCard = container.querySelector(`details[data-q="${q1.id}"]`) as HTMLDetailsElement
  expect(solvedCard.open).toBe(false)
  expect(missedCard.open).toBe(true)

  // Manually open solved card and pin the missed card; solved card must stay open
  act(() => {
    solvedCard.open = true
    fireEvent(solvedCard, new happyWindow.Event('toggle') as unknown as Event)
  })
  const pinBtn = missedCard.querySelector('button')!
  expect(pinBtn.textContent).toBe('Guardar para repasar')
  fireEvent.click(pinBtn)

  expect(solvedCard.open).toBe(true)
  expect(missedCard.open).toBe(true)
  expect(pinBtn.textContent).toBe('Quitar marca')

  // Manually close missed card; toggle "Solo fallos y blancos" and back; missed stays closed
  act(() => {
    missedCard.open = false
    fireEvent(missedCard, new happyWindow.Event('toggle') as unknown as Event)
  })
  const filterBtn = container.querySelector('.toggle-errors')!
  fireEvent.click(filterBtn)
  fireEvent.click(filterBtn)
  expect(missedCard.open).toBe(false)
  expect(solvedCard.open).toBe(true)
})

test('Language switcher translates the home chrome, persists tandas.lang, and resolves dotted subtopics', () => {
  const { container, getByRole, getByText } = render(<App questions={bank} />)
  fireEvent.click(container.querySelector('.settings-btn')!)
  fireEvent.click(getByRole('radio', { name: 'English' }))
  expect(happyWindow.localStorage.getItem('tandas.lang')).toBe('en')
  expect(getByText("Today's goal")).not.toBeNull()
  expect(document.documentElement.lang).toBe('en')
  fireEvent.click(getByRole('button', { name: 'Close' }))
  fireEvent.click(getByRole('button', { name: /Materialized views/i }))
  expect(getByText('View maintenance')).not.toBeNull()
  expect(container.textContent).not.toContain('sections.6.4')
  fireEvent.click(getByRole('button', { name: 'Close' }))

  fireEvent.click(container.querySelector('.settings-btn')!)
  fireEvent.click(getByRole('radio', { name: 'Català' }))
  expect(getByText("Objectiu d'avui")).not.toBeNull()
  expect(document.documentElement.lang).toBe('ca')
})

test('Trilingual bank packs translate quiz content, lang attributes, subtitle, and Review search', () => {
  const q251 = bank[0]!
  const run = {
    id: 'i18ntest',
    list: [q251.id],
    i: 0,
    label: 'Tanda rápida',
    exam: false,
    answers: [q251.answer],
    started: Date.now()
  }
  happyWindow.localStorage.setItem('tandas.dbd.2026.1', JSON.stringify({ log: [], pins: {}, run }))
  happyWindow.location.hash = '#hoy'

  const { container, getByRole } = render(<App questions={bank} initialPacks={packs} />)

  // Default ES with pack: resume paused run from Hoy
  fireEvent.click(getByRole('button', { name: /Continuar tanda rápida/i }))
  expect(container.querySelector('h1')?.getAttribute('lang')).toBe('es')
  expect(container.querySelector('h1')?.textContent).toBe(packs.es[String(q251.id)]!.question)
  expect(container.querySelector('.reason p')?.getAttribute('lang')).toBe('es')
  expect(container.querySelector('.reason p')?.textContent).toBe(q251.why)
  expect(container.textContent).toContain('6.4 Actualización de vistas · #251')
  expect(container.textContent).toContain('Verdadero')

  // Switch to EN via Settings
  act(() => {
    happyWindow.location.hash = '#hoy'
    happyWindow.dispatchEvent(new happyWindow.HashChangeEvent('hashchange'))
  })
  fireEvent.click(container.querySelector('.settings-btn')!)
  fireEvent.click(getByRole('radio', { name: 'English' }))
  fireEvent.click(getByRole('button', { name: 'Close' }))

  fireEvent.click(getByRole('button', { name: /Resume quick set/i }))
  expect(container.querySelector('h1')?.getAttribute('lang')).toBe('en')
  expect(container.querySelector('h1')?.textContent).toBe(packs.en[String(q251.id)]!.question)
  expect(container.querySelector('.reason p')?.getAttribute('lang')).toBe('en')
  expect(container.querySelector('.reason p')?.textContent).toBe(packs.en[String(q251.id)]!.why)
  expect(container.textContent).toContain('6.4 View maintenance · #251')
  expect(container.textContent).toContain('True')

  // Review search works in EN and still matches original CA PDF text
  act(() => {
    happyWindow.location.hash = '#repaso'
    happyWindow.dispatchEvent(new happyWindow.HashChangeEvent('hashchange'))
  })
  const search = container.querySelector('#find') as HTMLInputElement
  fireEvent.change(search, { target: { value: 'materialized views' } })
  expect(container.querySelectorAll('#review-list details').length).toBeGreaterThan(0)
  fireEvent.change(search, { target: { value: 'vistes materialitzades' } })
  expect(container.querySelectorAll('#review-list details').length).toBeGreaterThan(0)

  // Switch to CA: original Catalan PDF question & options, Catalan explanation
  fireEvent.click(container.querySelector('.settings-btn')!)
  fireEvent.click(getByRole('radio', { name: 'Català' }))
  fireEvent.click(getByRole('button', { name: 'Tanca' }))
  fireEvent.click(getByRole('button', { name: 'Continua' }))
  expect(container.querySelector('h1')?.getAttribute('lang')).toBe('ca')
  expect(container.querySelector('h1')?.textContent).toBe(q251.question)
  expect(container.querySelector('.reason p')?.getAttribute('lang')).toBe('ca')
  expect(container.querySelector('.reason p')?.textContent).toBe(packs.ca[String(q251.id)]!.why)
  expect(container.textContent).toContain('6.4 Actualització de vistes · #251')
  expect(container.textContent).toContain('Cert')
})

test('Finishing a Mock exam or Practice run that crosses 100 daily questions opens the EXPLAIN modal once', () => {
  const now = Date.now()
  // Case 1: Practice run crossing 98 -> 103
  const practiceLog: Attempt[] = bank.slice(0, 98).map((q, i) => ({
    id: `prac0-${q.id}`,
    q: q.id,
    v: q.answer,
    t: now - (98 - i) * 1000,
    run: 'prac0',
    exam: false
  }))
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({ log: practiceLog, pins: {}, run: null })
  )
  happyWindow.location.hash = '#hoy'

  const first = render(<App questions={bank} />)
  const startPractice = [...first.container.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Practicar 5 más')
  )!
  fireEvent.click(startPractice)
  for (let i = 0; i < 5; i++) {
    fireEvent.click(first.container.querySelector('[data-option="0"]')!)
    const advBtn = [...first.container.querySelectorAll('button')].find((b) =>
      /Siguiente|Ver resultado/.test(b.textContent ?? '')
    )!
    fireEvent.click(advBtn)
  }
  expect(first.container.querySelector('dialog[open]')?.textContent).toContain(
    'EXPLAIN (ANALYZE, BUFFERS)'
  )
  first.unmount()

  // Case 2: Mock exam (Simulacro) crossing 99 -> 109 (deterministic Fisher-Yates order)
  happyWindow.localStorage.clear()
  happyWindow.localStorage.setItem('tandas.lang', 'es')
  const examSeedLog: Attempt[] = bank.slice(10, 109).map((q, i) => ({
    id: `exam0-${q.id}`,
    q: q.id,
    v: q.answer,
    t: now - (99 - i) * 1000,
    run: 'exam0',
    exam: false
  }))
  happyWindow.localStorage.setItem(
    'tandas.dbd.2026.1',
    JSON.stringify({ log: examSeedLog, pins: {}, run: null })
  )
  happyWindow.location.hash = '#simulacro'

  const realRandom = Math.random
  Math.random = () => 0.99
  try {
    const second = render(<App questions={bank} />)
    const qty10 = [...second.container.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === '10'
    )
    if (qty10) fireEvent.click(qty10)
    const startExam = [...second.container.querySelectorAll('button')].find((b) =>
      /Empezar 10 preguntas/.test(b.textContent ?? '')
    )!
    fireEvent.click(startExam)
    for (let i = 0; i < 10; i++) {
      fireEvent.click(second.container.querySelector('[data-option="0"]')!)
      const advBtn = [...second.container.querySelectorAll('button')].find((b) =>
        /Siguiente|Corregir/.test(b.textContent ?? '')
      )!
      fireEvent.click(advBtn)
    }
    expect(second.container.querySelector('dialog[open]')?.textContent).toContain(
      'EXPLAIN (ANALYZE, BUFFERS)'
    )
  } finally {
    Math.random = realRandom
  }
})

test('Direct question links survive the first render and a reload', () => {
  happyWindow.location.hash = '#q=428'
  const first = render(<App questions={bank} />)
  expect(first.container.querySelector('[data-q="428"]')).not.toBeNull()
  expect(happyWindow.location.hash).toBe('#q=428')
  first.unmount()
  const second = render(<App questions={bank} />)
  expect(second.container.querySelector('[data-q="428"]')).not.toBeNull()
  fireEvent.change(second.container.querySelector('#find')!, { target: { value: '429' } })
  expect(happyWindow.location.hash).not.toBe('#q=428')
})

test('A blocked storage getter still allows in-memory practice', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Denied', 'SecurityError')
      }
    })
    const { container } = render(<App questions={bank} />)
    fireEvent.click(container.querySelector('.hero button')!)
    fireEvent.click(container.querySelector('[data-option="0"]')!)
    expect(container.querySelector('#verdict')).not.toBeNull()
    expect(container.querySelector('[role=status]')).not.toBeNull()
  } finally {
    Object.defineProperty(globalThis, 'localStorage', descriptor)
  }
})

test('An unknown question shows a recoverable 404, leaving the paused run intact', () => {
  const { container, getByText } = render(<App questions={bank} />)
  fireEvent.click(getByText('Empezar 5 preguntas'))
  const saved = happyWindow.localStorage.getItem('tandas.dbd.2026.1')
  for (const hash of ['#q=999', '#repaso/constructor', '#inexistente']) {
    act(() => {
      happyWindow.location.hash = hash
      happyWindow.dispatchEvent(new happyWindow.Event('hashchange'))
    })
    expect(container.querySelector('h1')?.textContent).toBe('Página no encontrada')
    expect(container.querySelector('a')?.getAttribute('href')).toBe('#hoy')
    expect(happyWindow.location.hash).toBe(hash)
  }
  act(() => {
    happyWindow.location.hash = '#hoy'
    happyWindow.dispatchEvent(new happyWindow.Event('hashchange'))
  })
  expect(container.textContent).toContain('Continuar')
  expect(happyWindow.localStorage.getItem('tandas.dbd.2026.1')).toBe(saved)
})

test('Brasa counts distinct questions across scopes and expires at the next local day', () => {
  const now = Date.now()
  const log = bank
    .slice(0, 100)
    .map((q) => ({ id: 'trial-' + q.id, q: q.id, t: now, v: q.answer, run: 'trial', exam: false }))
  const saved = JSON.stringify({ log, pins: {}, run: null })
  happyWindow.localStorage.setItem('tandas.dbd.2026.1', saved)
  happyWindow.localStorage.setItem('tandas.scope', JSON.stringify({ mode: 'p2' }))
  const { container } = render(<App questions={bank} />)
  expect(container.querySelector('.hero h1')?.textContent).toContain('78 / 30')
  fireEvent.click(container.querySelector('.stack-btn')!)
  expect(container.querySelector('dialog[open]')).not.toBeNull()
  act(() => {
    Date.now = () => now + 86400000
    happyWindow.dispatchEvent(new happyWindow.Event('pageshow'))
  })
  expect(container.querySelector('.hero h1')?.textContent).toContain('0 / 30')
  expect(container.querySelector('dialog[open]')).toBeNull()
  expect(container.querySelector('.stack-btn')).toBeNull()
  expect(happyWindow.localStorage.getItem('tandas.dbd.2026.1')).toBe(saved)
})

test('Missing translations can be retried without resetting the app', async () => {
  let available = false
  const { container, getByText } = render(
    <App questions={bank} loadBankPack={() => Promise.resolve(available ? packs.es : null)} />
  )
  await waitFor(() =>
    expect(container.querySelector('[role=status]')?.textContent).toContain(
      'Traducción no disponible'
    )
  )
  available = true
  fireEvent.click(getByText('Reintentar'))
  await waitFor(() => expect(container.querySelector('[role=status]')).toBeNull())
  fireEvent.click(getByText('Empezar 5 preguntas'))
  await waitFor(() => expect(container.querySelector('.quiz h1')?.getAttribute('lang')).toBe('es'))
})

test('Syllabus shortcut stays visible and compact in all three modes', () => {
  happyWindow.localStorage.setItem('tandas.lang', 'en')
  const { container } = render(<App questions={bank} />)
  for (const [label, mode] of [
    ['All', 'p2'],
    ['Midterm 2', 'custom'],
    ['Custom', 'all']
  ] as const) {
    const button = container.querySelector('main button[aria-label^="Change active syllabus"]')!
    expect(button.textContent).toBe(label)
    expect(button.getAttribute('aria-label')).toContain('topics')
    fireEvent.click(button)
    fireEvent.click(container.querySelector(`dialog [data-mode="${mode}"]`)!)
    fireEvent.click(container.querySelector('dialog .builder-foot button')!)
  }
  expect(
    container.querySelector('main button[aria-label^="Change active syllabus"]')?.textContent
  ).toBe('All')
})
