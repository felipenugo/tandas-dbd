import { test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import type { Attempt, Question } from '../src/types.ts'
import { startApp } from '../src/app.ts'

const bank = JSON.parse(
  readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')
) as Question[]

interface FakeEl {
  tagName: string
  id: string
  className: string
  content: string
  value: string
  textContent: string
  innerHTML: string
  checked: boolean
  disabled: boolean
  open: boolean
  tabIndex: number
  offsetWidth: number
  dataset: Record<string, string>
  files: Array<{ size: number; text: () => Promise<string> }>
  onchange: ((e: unknown) => Promise<void> | void) | null
  classList: {
    _setFrom: (str: string) => void
    add: (...cs: string[]) => void
    remove: (...cs: string[]) => void
    toggle: (c: string, force?: boolean) => boolean
    contains: (c: string) => boolean
  }
  addEventListener: (type: string, fn: (e: unknown) => void) => void
  removeEventListener: (type: string, fn: (e: unknown) => void) => void
  dispatch: (type: string, event?: Record<string, unknown>) => unknown
  setAttribute: (k: string, v: string) => void
  getAttribute: (k: string) => string | null
  focus: () => void
  click: () => void
  insertAdjacentHTML: (_pos: string, html: string) => void
  getBoundingClientRect: () => DOMRect
  scrollIntoView: () => void
  showModal: () => void
  close: () => void
  remove: () => void
  closest: () => null
  querySelector: (sel: string) => FakeEl | null
  querySelectorAll: (sel: string) => FakeEl[]
}

function makeStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => (store.has(k) ? (store.get(k) ?? null) : null),
    setItem: (k: string, v: string) => {
      store.set(String(k), String(v))
    },
    removeItem: (k: string) => {
      store.delete(k)
    },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size
    }
  }
}

function makeFakeEnv({
  hash = '',
  storage = {},
  confirmFn = () => true,
  nowMs = Date.UTC(2026, 11, 30, 12, 0, 0)
}: {
  hash?: string
  storage?: Record<string, string>
  confirmFn?: () => boolean
  nowMs?: number
} = {}) {
  const localStorage = makeStorage(storage)
  const sessionStorage = makeStorage()
  const listeners = new Map<string, Array<(e: unknown) => void>>()
  const docListeners = new Map<string, Array<(e: unknown) => void>>()
  const dialogs: FakeEl[] = []
  let activeEl: FakeEl | null = null

  function makeEl(tag = 'div', attrs: Record<string, string> = {}): FakeEl {
    const elListeners = new Map<string, Array<(e: unknown) => void>>()
    const attrMap = new Map(Object.entries(attrs))
    const classes = new Set<string>()
    const el: FakeEl = {
      tagName: tag.toUpperCase(),
      id: attrs.id || '',
      className: '',
      content: '',
      value: '',
      textContent: '',
      innerHTML: '',
      checked: false,
      disabled: false,
      open: false,
      tabIndex: 0,
      offsetWidth: 100,
      dataset: {},
      files: [],
      onchange: null,
      classList: {
        _setFrom(str: string) {
          classes.clear()
          for (const c of str.split(/\s+/).filter(Boolean)) classes.add(c)
        },
        add: (...cs: string[]) => {
          cs.forEach((c) => classes.add(c))
          el.className = [...classes].join(' ')
        },
        remove: (...cs: string[]) => {
          cs.forEach((c) => classes.delete(c))
          el.className = [...classes].join(' ')
        },
        toggle: (c: string, force?: boolean) => {
          const on = force === undefined ? !classes.has(c) : Boolean(force)
          if (on) classes.add(c)
          else classes.delete(c)
          el.className = [...classes].join(' ')
          return on
        },
        contains: (c: string) => classes.has(c)
      },
      addEventListener(type, fn) {
        if (!elListeners.has(type)) elListeners.set(type, [])
        elListeners.get(type)!.push(fn)
      },
      removeEventListener(type, fn) {
        const arr = elListeners.get(type)
        if (arr)
          elListeners.set(
            type,
            arr.filter((f) => f !== fn)
          )
      },
      dispatch(type, event = {}) {
        const ev = {
          target: el,
          currentTarget: el,
          preventDefault() {},
          stopPropagation() {},
          ...event
        }
        for (const fn of [...(elListeners.get(type) || [])]) fn(ev)
        return ev
      },
      setAttribute(k, v) {
        attrMap.set(k, String(v))
        if (k === 'id') el.id = String(v)
        if (k === 'class') {
          el.className = String(v)
          el.classList._setFrom(v)
        }
        if (k.startsWith('data-')) {
          const dk = k.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
          el.dataset[dk] = String(v)
        }
      },
      getAttribute: (k) => (attrMap.has(k) ? (attrMap.get(k) ?? null) : null),
      focus() {
        activeEl = el
      },
      click() {
        if (typeof el.onchange === 'function') void el.onchange({ target: el })
        el.dispatch('click')
      },
      insertAdjacentHTML(_pos, html) {
        el.innerHTML = html + el.innerHTML
      },
      getBoundingClientRect: () => ({
        top: 0,
        left: 0,
        right: 300,
        bottom: 200,
        width: 300,
        height: 200,
        x: 0,
        y: 0,
        toJSON: () => ({})
      }),
      scrollIntoView() {},
      showModal() {
        el.open = true
      },
      close() {
        el.open = false
        const idx = dialogs.indexOf(el)
        if (idx >= 0) dialogs.splice(idx, 1)
        el.dispatch('close')
      },
      remove() {
        const idx = dialogs.indexOf(el)
        if (idx >= 0) dialogs.splice(idx, 1)
      },
      closest: () => null,
      querySelector: (sel) => findOne(el.innerHTML, sel),
      querySelectorAll: (sel) => findAll(el.innerHTML, sel)
    }
    if (attrs.class) el.setAttribute('class', attrs.class)
    return el
  }

  function parseTagButtons(html: string): FakeEl[] {
    const out: FakeEl[] = []
    const re = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(html))) {
      const btn = makeEl('button')
      const attrStr = m[1] ?? ''
      const aRe = /([\w-]+)(?:="([^"]*)")?/g
      let am: RegExpExecArray | null
      while ((am = aRe.exec(attrStr))) {
        const key = am[1] ?? ''
        if (key === 'disabled') btn.disabled = true
        else btn.setAttribute(key, am[2] ?? '')
      }
      btn.innerHTML = m[2] ?? ''
      btn.textContent = btn.innerHTML.replace(/<[^>]+>/g, '')
      out.push(btn)
    }
    return out
  }

  function findAll(html: string, sel: string): FakeEl[] {
    if (!html) return []
    if (sel === 'button[data-a]')
      return parseTagButtons(html).filter((b) => b.dataset.a !== undefined)
    if (sel === '.scope-grid [role="radio"]') {
      return parseTagButtons(html).filter((b) => b.getAttribute('role') === 'radio')
    }
    if (sel.startsWith('[data-a="') && sel.endsWith('"]')) {
      const val = sel.slice(9, -2)
      return parseTagButtons(html).filter((b) => b.dataset.a === val)
    }
    if (sel.startsWith('[data-s="') && sel.endsWith('"]')) {
      const val = sel.slice(9, -2)
      return parseTagButtons(html).filter((b) => b.dataset.s === val)
    }
    if (sel === '[data-a^="qty:"]') {
      return parseTagButtons(html).filter((b) => (b.dataset.a || '').startsWith('qty:'))
    }
    if (sel === '.theme') return parseTagButtons(html).filter((b) => b.classList.contains('theme'))
    return []
  }

  function findOne(html: string, sel: string): FakeEl | null {
    if (!html) return null
    if (sel === 'main,.quiz') {
      const m = html.match(/<main\b[^>]*class="([^"]*)"/i)
      const el = makeEl('main')
      if (m && m[1]) el.setAttribute('class', m[1])
      return el
    }
    if (sel === '.transfer-status') return makeEl('p', { class: 'transfer-status' })
    if (sel === '.foot') {
      const el = makeEl('div', { class: 'foot' })
      return el
    }
    if (sel === '#feedback')
      return html.includes('id="feedback"') ? makeEl('div', { id: 'feedback' }) : null
    if (sel === '.quiz h1') return html.includes('class="quiz') ? makeEl('h1') : null
    if (sel === '.focus-btn') {
      return parseTagButtons(html).find((b) => b.classList.contains('focus-btn')) || null
    }
    return findAll(html, sel)[0] || null
  }

  const root = makeEl('div', { id: 'app' })
  const importInput = makeEl('input', { id: 'import' })
  const themeMeta = makeEl('meta', { name: 'theme-color' })
  const body = {
    append(node: FakeEl) {
      dialogs.push(node)
    }
  }
  const location = {
    href: 'http://127.0.0.1:8765/' + hash,
    hash
  }
  const history = {
    state: null,
    pushState(_s: unknown, _t: string, url: string) {
      location.href = url
      const i = url.indexOf('#')
      location.hash = i >= 0 ? url.slice(i) : ''
    },
    replaceState(_s: unknown, _t: string, url: string) {
      location.href = url
      const i = url.indexOf('#')
      location.hash = i >= 0 ? url.slice(i) : ''
    }
  }
  const windowObj = {
    scrollY: 0,
    innerHeight: 800,
    matchMedia: () => ({ matches: false }),
    scrollTo() {},
    scrollBy() {},
    addEventListener(type: string, fn: (e: unknown) => void) {
      if (!listeners.has(type)) listeners.set(type, [])
      listeners.get(type)!.push(fn)
    },
    setHash(nextHash: string) {
      location.hash = nextHash
      location.href = 'http://127.0.0.1:8765/' + nextHash
      for (const fn of listeners.get('hashchange') || []) fn({ type: 'hashchange' })
    }
  }

  class FakeElement {}
  class FakeHTMLElement extends FakeElement {}
  class FakeHTMLButtonElement extends FakeHTMLElement {}
  class FakeHTMLInputElement extends FakeHTMLElement {}
  class FakeHTMLDialogElement extends FakeHTMLElement {}

  function attachProto(el: FakeEl, tag: string) {
    if (tag === 'button') Object.setPrototypeOf(el, FakeHTMLButtonElement.prototype)
    else if (tag === 'input') Object.setPrototypeOf(el, FakeHTMLInputElement.prototype)
    else if (tag === 'dialog') Object.setPrototypeOf(el, FakeHTMLDialogElement.prototype)
    else Object.setPrototypeOf(el, FakeHTMLElement.prototype)
    return el
  }

  attachProto(root, 'div')
  attachProto(importInput, 'input')
  attachProto(themeMeta, 'meta')

  const origMakeEl = (tag: string, attrs?: Record<string, string>) =>
    attachProto(makeEl(tag, attrs), tag)

  const documentObj = {
    documentElement: { dataset: {} as Record<string, string> },
    body,
    hidden: false,
    get activeElement() {
      return activeEl || body
    },
    getElementById: (id: string) => (id === 'app' ? root : id === 'import' ? importInput : null),
    querySelector: (sel: string) => {
      if (sel === 'meta[name="theme-color"]') return themeMeta
      if (sel === '.builder[open]' || sel === '.settings-dialog[open]' || sel === 'dialog[open]') {
        return dialogs.find((d) => d.open) || null
      }
      return null
    },
    createElement: (tag: string) => origMakeEl(tag),
    addEventListener(type: string, fn: (e: unknown) => void) {
      if (!docListeners.has(type)) docListeners.set(type, [])
      docListeners.get(type)!.push(fn)
    }
  }

  const makeTargetProxy = (btn: FakeEl) => {
    const proxy = Object.create(FakeElement.prototype) as { closest: (s: string) => FakeEl | null }
    proxy.closest = (s: string) => (s === 'button[data-a]' || s === 'button' ? btn : null)
    return proxy
  }

  function clickAction(action: string): void {
    const btn = root.querySelector(`[data-a="${action}"]`)
    expect(btn).not.toBeNull()
    attachProto(btn!, 'button')
    root.dispatch('click', { target: makeTargetProxy(btn!) })
  }

  function clickDialogSetting(dialog: FakeEl, spec: string): void {
    const btn = dialog.querySelector(`[data-s="${spec}"]`)
    expect(btn).not.toBeNull()
    attachProto(btn!, 'button')
    dialog.dispatch('click', { target: makeTargetProxy(btn!) })
  }

  const realNow = Date.now
  const realURL = globalThis.URL
  const g = globalThis as Record<string, unknown>
  const savedKeys = [
    'window',
    'document',
    'location',
    'history',
    'localStorage',
    'sessionStorage',
    'confirm',
    'scrollY',
    'innerHeight',
    'Element',
    'HTMLElement',
    'HTMLButtonElement',
    'HTMLInputElement',
    'HTMLDialogElement'
  ]
  const orig = Object.fromEntries(savedKeys.map((k) => [k, g[k]]))

  g.window = windowObj
  g.document = documentObj
  g.location = location
  g.history = history
  g.localStorage = localStorage
  g.sessionStorage = sessionStorage
  g.confirm = confirmFn
  g.scrollY = 0
  g.innerHeight = 800
  g.Element = FakeElement
  g.HTMLElement = FakeHTMLElement
  g.HTMLButtonElement = FakeHTMLButtonElement
  g.HTMLInputElement = FakeHTMLInputElement
  g.HTMLDialogElement = FakeHTMLDialogElement
  Date.now = () => nowMs
  g.URL = {
    ...realURL,
    createObjectURL: () => 'blob:mock',
    revokeObjectURL: () => {}
  }

  return {
    root,
    importInput,
    dialogs,
    localStorage,
    window: windowObj,
    clickAction,
    clickDialogSetting,
    restore() {
      Date.now = realNow
      g.URL = realURL
      for (const k of savedKeys) {
        if (orig[k] === undefined) delete g[k]
        else g[k] = orig[k]
      }
    }
  }
}

test('Home renders Topic 6 normally (no Extra) and triggers Turbo 100+ EXPLAIN ANALYZE easter egg', () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0)
  const log: Attempt[] = bank.slice(0, 105).map((q, i) => ({
    id: `run01-${q.id}`,
    q: q.id,
    v: q.answer,
    t: now - (105 - i) * 1000,
    run: 'run01',
    exam: false
  }))
  const env = makeFakeEnv({
    nowMs: now,
    storage: { 'tandas.dbd.2026.1': JSON.stringify({ log, pins: {}, run: null }) }
  })
  try {
    startApp(bank)
    const html = env.root.innerHTML
    expect(html.includes('Vistas materializadas')).toBe(true)
    expect(html.includes('Extra')).toBe(false)
    expect(html.includes('105<span> / 30</span>')).toBe(true)
    expect(html.includes('stack--legend')).toBe(true)
    expect(html.includes('data-a="easter-egg"')).toBe(true)
    expect(env.dialogs.length).toBe(0)

    // Clicking the Turbo 100+ SVG opens EXPLAIN (ANALYZE, BUFFERS) dialog
    env.clickAction('easter-egg')
    expect(env.dialogs.length).toBe(1)
    const dialog = env.dialogs[0]!
    expect(dialog.open).toBe(true)
    expect(dialog.innerHTML.includes('EXPLAIN (ANALYZE, BUFFERS)')).toBe(true)
    expect(dialog.innerHTML.includes('actual rows=105')).toBe(true)
    expect(dialog.innerHTML.includes('COMMIT y seguir')).toBe(true)
    dialog.close()
    expect(env.dialogs.length).toBe(0)

    // Auto-trigger on pause sets tandas.easter.day once per day
    env.clickAction('daily')
    env.clickAction('pause')
    expect(env.dialogs.length).toBe(1)
    expect(env.localStorage.getItem('tandas.easter.day')).not.toBeNull()
    env.dialogs[0]!.close()

    // Second pause same day does NOT reopen automatically
    env.clickAction('resume')
    env.clickAction('pause')
    expect(env.dialogs.length).toBe(0)
  } finally {
    env.restore()
  }
})

test('Syllabus settings filters Parcial 2 (7-12, 249 q.) and preserves progress', () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0)
  const q6 = bank.find((q) => q.chapter === 6)!
  const q7 = bank.find((q) => q.chapter === 7)!
  const log: Attempt[] = [
    { id: `seed1-${q6.id}`, q: q6.id, v: q6.answer, t: now - 2000, run: 'seed1', exam: false },
    { id: `seed1-${q7.id}`, q: q7.id, v: q7.answer, t: now - 1000, run: 'seed1', exam: false }
  ]
  const env = makeFakeEnv({
    nowMs: now,
    storage: { 'tandas.dbd.2026.1': JSON.stringify({ log, pins: {}, run: null }) }
  })
  try {
    startApp(bank)
    env.clickAction('settings')
    const dialog = env.dialogs[0]!
    expect(dialog.open).toBe(true)
    expect(dialog.innerHTML.includes('Parcial 2')).toBe(true)
    env.clickDialogSetting(dialog, 'mode:p2')
    env.clickDialogSetting(dialog, 'apply')

    const scope = JSON.parse(env.localStorage.getItem('tandas.scope') ?? '{}') as { mode?: string }
    expect(scope.mode).toBe('p2')
    expect(env.root.innerHTML.includes('1 de 249 vistas')).toBe(true)
    expect(env.root.innerHTML.includes('Vistas materializadas')).toBe(false)

    const stored = JSON.parse(env.localStorage.getItem('tandas.dbd.2026.1') ?? '{}') as {
      log: Attempt[]
    }
    expect(stored.log.length).toBe(2)
    expect(stored.log[0]?.q).toBe(q6.id)
  } finally {
    env.restore()
  }
})

test('SRS scheduling: 3 spaced hits marks retained, wrong resets streak', () => {
  const dayMs = 86400000
  const d0 = Date.UTC(2026, 11, 20, 12, 0, 0)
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
  const env = makeFakeEnv({
    nowMs: d0 + 5 * dayMs,
    hash: '#progreso',
    storage: { 'tandas.dbd.2026.1': JSON.stringify({ log, pins: {}, run: null }) }
  })
  try {
    startApp(bank)
    const html = env.root.innerHTML
    expect(html.includes('<span>Retenidas</span><b>1</b>')).toBe(true)
    expect(html.includes('<span>Preguntas vistas</span><b>2<span> / 271</span></b>')).toBe(true)
  } finally {
    env.restore()
  }
})

test('Corrupted localStorage recovery & v1 import deduplication invariant', async () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0)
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
  const env = makeFakeEnv({
    nowMs: now,
    hash: '#progreso',
    storage: {
      'tandas.dbd.2026.1': JSON.stringify({
        log: [validEv, badEv],
        pins: { [String(q1.id)]: { on: true, t: now - 5000 } },
        run: null
      })
    }
  })
  try {
    startApp(bank)
    expect(env.root.innerHTML.includes('Se ha recuperado el progreso válido.')).toBe(true)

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
    await env.importInput.onchange?.({
      target: Object.assign(env.importInput, {
        files: [{ size: payload.length, text: () => Promise.resolve(payload) }],
        value: 'backup.json'
      })
    })

    const merged = JSON.parse(env.localStorage.getItem('tandas.dbd.2026.1') ?? '{}') as {
      log: Attempt[]
      pins: Record<string, { on: boolean }>
    }
    expect(merged.log.length).toBe(2)
    expect(merged.pins[String(q1.id)]?.on).toBe(false)
  } finally {
    env.restore()
  }
})

test('Hash routing switches between #hoy, #repaso/fallos, #simulacro, and #progreso', () => {
  const env = makeFakeEnv()
  try {
    startApp(bank)
    expect(env.root.innerHTML.includes('Objetivo de hoy')).toBe(true)

    env.window.setHash('#repaso/fallos')
    expect(env.root.innerHTML.includes('<h1>Repaso</h1>')).toBe(true)
    expect(env.root.innerHTML.includes('Sin fallos pendientes')).toBe(true)

    env.window.setHash('#simulacro')
    expect(env.root.innerHTML.includes('<h1>Simulacro</h1>')).toBe(true)

    env.window.setHash('#progreso')
    expect(env.root.innerHTML.includes('<h1>Progreso</h1>')).toBe(true)

    env.window.setHash('#hoy')
    expect(env.root.innerHTML.includes('Objetivo de hoy')).toBe(true)
  } finally {
    env.restore()
  }
})
