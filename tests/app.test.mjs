import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'))

function makeStorage(initial = {}) {
  const store = new Map(Object.entries(initial))
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      store.set(String(k), String(v))
    },
    removeItem: (k) => {
      store.delete(k)
    },
    clear: () => store.clear(),
    _dump: () => Object.fromEntries(store.entries())
  }
}

function makeFakeEnv({
  hash = '',
  storage = {},
  confirmFn = () => true,
  nowMs = Date.UTC(2026, 11, 30, 12, 0, 0)
} = {}) {
  const localStorage = makeStorage(storage)
  const sessionStorage = makeStorage()
  const listeners = new Map()
  const docListeners = new Map()
  const dialogs = []
  let activeEl = null
  let savedBlob = null

  function makeClassList(el) {
    const set = new Set()
    const sync = () => {
      el.className = [...set].join(' ')
    }
    return {
      _setFrom(str) {
        set.clear()
        for (const c of String(str || '')
          .split(/\s+/)
          .filter(Boolean))
          set.add(c)
      },
      add: (...cs) => {
        cs.forEach((c) => set.add(c))
        sync()
      },
      remove: (...cs) => {
        cs.forEach((c) => set.delete(c))
        sync()
      },
      toggle: (c, force) => {
        const on = force === undefined ? !set.has(c) : Boolean(force)
        if (on) set.add(c)
        else set.delete(c)
        sync()
        return on
      },
      contains: (c) => set.has(c)
    }
  }

  function makeEl(tag = 'div', attrs = {}) {
    const elListeners = new Map()
    const el = {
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
      children: [],
      files: [],
      attributes: new Map(Object.entries(attrs)),
      addEventListener(type, fn) {
        if (!elListeners.has(type)) elListeners.set(type, [])
        elListeners.get(type).push(fn)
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
        el.attributes.set(k, String(v))
        if (k === 'id') el.id = String(v)
        if (k === 'class') {
          el.className = String(v)
          el.classList._setFrom(v)
        }
        if (k.startsWith('data-')) {
          const dk = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())
          el.dataset[dk] = String(v)
        }
      },
      getAttribute(k) {
        return el.attributes.has(k) ? el.attributes.get(k) : null
      },
      focus() {
        activeEl = el
      },
      click() {
        if (typeof el.onclick === 'function') el.onclick({ target: el })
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
        height: 200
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
      closest() {
        return null
      },
      querySelector(sel) {
        return findOne(el.innerHTML, sel)
      },
      querySelectorAll(sel) {
        return findAll(el.innerHTML, sel)
      }
    }
    el.classList = makeClassList(el)
    if (attrs.class) el.setAttribute('class', attrs.class)
    return el
  }

  function parseTagButtons(html) {
    const out = []
    const re = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi
    let m
    while ((m = re.exec(html))) {
      const btn = makeEl('button')
      const attrStr = m[1]
      const aRe = /([\w-]+)(?:="([^"]*)")?/g
      let am
      while ((am = aRe.exec(attrStr))) {
        if (am[1] === 'disabled') btn.disabled = true
        else btn.setAttribute(am[1], am[2] ?? '')
      }
      btn.innerHTML = m[2]
      btn.textContent = m[2].replace(/<[^>]+>/g, '')
      out.push(btn)
    }
    return out
  }

  function findAll(html, sel) {
    if (!html) return []
    if (sel === 'button[data-a]')
      return parseTagButtons(html).filter((b) => b.dataset.a !== undefined)
    if (sel === '.scope-grid [role="radio"]')
      return parseTagButtons(html).filter((b) => b.getAttribute('role') === 'radio')
    if (sel.startsWith('[data-a="') && sel.endsWith('"]')) {
      const val = sel.slice(9, -2)
      return parseTagButtons(html).filter((b) => b.dataset.a === val)
    }
    if (sel.startsWith('[data-s="') && sel.endsWith('"]')) {
      const val = sel.slice(9, -2)
      return parseTagButtons(html).filter((b) => b.dataset.s === val)
    }
    if (sel === '[data-a^="qty:"]')
      return parseTagButtons(html).filter((b) => (b.dataset.a || '').startsWith('qty:'))
    if (sel === '.theme') return parseTagButtons(html).filter((b) => b.classList.contains('theme'))
    return []
  }

  function findOne(html, sel) {
    if (!html) return null
    if (sel === 'main,.quiz') {
      const m = html.match(/<(main)\b[^>]*class="([^"]*)"/i)
      const el = makeEl('main')
      if (m) el.setAttribute('class', m[2])
      return el
    }
    if (sel === '.transfer-status') return makeEl('p', { class: 'transfer-status' })
    if (sel === '.foot')
      return Object.assign(makeEl('div', { class: 'foot' }), { offsetHeight: 72 })
    if (sel === '#feedback')
      return html.includes('id="feedback"') ? makeEl('div', { id: 'feedback' }) : null
    if (sel === '.quiz h1') return html.includes('class="quiz') ? makeEl('h1') : null
    if (sel === '.focus-btn')
      return parseTagButtons(html).find((b) => b.classList.contains('focus-btn')) || null
    const all = findAll(html, sel)
    return all[0] || null
  }

  const root = makeEl('div', { id: 'app' })
  const importInput = makeEl('input', { id: 'import' })
  const themeMeta = makeEl('meta', { name: 'theme-color' })
  const body = {
    append(node) {
      dialogs.push(node)
    }
  }
  const location = {
    href: 'http://127.0.0.1:8765/' + hash,
    hash
  }
  const history = {
    state: null,
    pushState(_s, _t, url) {
      location.href = url
      const i = url.indexOf('#')
      location.hash = i >= 0 ? url.slice(i) : ''
    },
    replaceState(_s, _t, url) {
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
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, [])
      listeners.get(type).push(fn)
    },
    dispatchStorage(key) {
      for (const fn of listeners.get('storage') || []) fn({ key })
    },
    setHash(nextHash) {
      location.hash = nextHash
      location.href = 'http://127.0.0.1:8765/' + nextHash
      for (const fn of listeners.get('hashchange') || []) fn({ type: 'hashchange' })
    }
  }
  const documentObj = {
    documentElement: { dataset: {} },
    body,
    hidden: false,
    get activeElement() {
      return activeEl || body
    },
    getElementById: (id) => (id === 'app' ? root : id === 'import' ? importInput : null),
    querySelector: (sel) => {
      if (sel === 'meta[name="theme-color"]') return themeMeta
      if (sel === '.builder[open]' || sel === '.settings-dialog[open]' || sel === 'dialog[open]') {
        return dialogs.find((d) => d.open) || null
      }
      return null
    },
    createElement: (tag) => {
      const el = makeEl(tag)
      if (tag === 'a') {
        el.click = () => {
          savedBlob = { download: el.download, href: el.href }
        }
      }
      return el
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, [])
      docListeners.get(type).push(fn)
    }
  }

  function clickAction(action) {
    const btn = root.querySelector(`[data-a="${action}"]`)
    assert.ok(btn, `Action button [data-a="${action}"] should exist`)
    root.dispatch('click', {
      target: {
        closest: (s) => (s === 'button[data-a]' ? btn : null)
      }
    })
  }

  function clickDialogSetting(dialog, spec) {
    const btn = dialog.querySelector(`[data-s="${spec}"]`)
    assert.ok(btn, `Dialog button [data-s="${spec}"] should exist`)
    dialog.dispatch('click', {
      target: {
        closest: (s) => (s === 'button' ? btn : null)
      }
    })
  }

  const realNow = Date.now
  const realURL = globalThis.URL
  const orig = {
    window: globalThis.window,
    document: globalThis.document,
    location: globalThis.location,
    history: globalThis.history,
    localStorage: globalThis.localStorage,
    sessionStorage: globalThis.sessionStorage,
    confirm: globalThis.confirm,
    scrollY: globalThis.scrollY,
    innerHeight: globalThis.innerHeight
  }

  globalThis.window = windowObj
  globalThis.document = documentObj
  globalThis.location = location
  globalThis.history = history
  globalThis.localStorage = localStorage
  globalThis.sessionStorage = sessionStorage
  globalThis.confirm = confirmFn
  globalThis.scrollY = 0
  globalThis.innerHeight = 800
  Date.now = () => nowMs
  globalThis.URL = {
    ...realURL,
    createObjectURL: () => 'blob:mock',
    revokeObjectURL: () => {}
  }

  return {
    root,
    importInput,
    dialogs,
    localStorage,
    sessionStorage,
    window: windowObj,
    location,
    clickAction,
    clickDialogSetting,
    getSavedBlob: () => savedBlob,
    setNow: (ms) => {
      Date.now = () => ms
    },
    restore() {
      Date.now = realNow
      globalThis.URL = realURL
      for (const [k, v] of Object.entries(orig)) {
        if (v === undefined) delete globalThis[k]
        else globalThis[k] = v
      }
    }
  }
}

const { startApp } = await import('../src/app.js')

test('Home renders Topic 6 normally (no Extra) and MVP has no overload/easter egg at 105 answers', () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0)
  const log = bank.slice(0, 105).map((q, i) => ({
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
    assert.ok(html.includes('Vistas materializadas'))
    assert.ok(!html.includes('Extra'))
    assert.ok(html.includes('105<span> / 30</span>'))
    assert.ok(html.includes('stack--goal'))
    assert.ok(!html.includes('stack--overload'))
    assert.ok(!html.includes('stack--critical'))
    assert.ok(!html.includes('stack--legend'))
    assert.ok(!html.includes('easter-egg'))
    assert.equal(env.dialogs.length, 0)
  } finally {
    env.restore()
  }
})

test('Syllabus settings filters Parcial 2 (7-12, 249 q.) and preserves progress', () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0)
  const q6 = bank.find((q) => q.chapter === 6)
  const q7 = bank.find((q) => q.chapter === 7)
  const log = [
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
    const dialog = env.dialogs[0]
    assert.ok(dialog && dialog.open)
    assert.ok(dialog.innerHTML.includes('Parcial 2'))
    env.clickDialogSetting(dialog, 'mode:p2')
    env.clickDialogSetting(dialog, 'apply')

    const scope = JSON.parse(env.localStorage.getItem('tandas.scope'))
    assert.equal(scope.mode, 'p2')
    assert.ok(env.root.innerHTML.includes('1 de 249 vistas'))
    assert.ok(!env.root.innerHTML.includes('Vistas materializadas'))

    // Raw attempt log for Topic 6 is preserved in storage
    const stored = JSON.parse(env.localStorage.getItem('tandas.dbd.2026.1'))
    assert.equal(stored.log.length, 2)
    assert.equal(stored.log[0].q, q6.id)
  } finally {
    env.restore()
  }
})

test('SRS scheduling: 3 spaced hits marks retained, wrong resets streak', () => {
  const dayMs = 86400000
  const d0 = Date.UTC(2026, 11, 20, 12, 0, 0)
  const qA = bank[0]
  const qB = bank[1]
  const log = [
    // qA answered right on day 0, day 1 (+1), day 4 (+3) => streak 3 => retained on day 5
    { id: `s1run-${qA.id}`, q: qA.id, v: qA.answer, t: d0, run: 's1run', exam: false },
    { id: `s2run-${qA.id}`, q: qA.id, v: qA.answer, t: d0 + 1 * dayMs, run: 's2run', exam: false },
    { id: `s3run-${qA.id}`, q: qA.id, v: qA.answer, t: d0 + 4 * dayMs, run: 's3run', exam: false },
    // qB answered right twice, then wrong on day 4 => streak reset to 0, due on day 5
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
    assert.ok(html.includes('<span>Retenidas</span><b>1</b>'))
    assert.ok(html.includes('<span>Preguntas vistas</span><b>2<span> / 271</span></b>'))
  } finally {
    env.restore()
  }
})

test('Corrupted localStorage recovery & v1 import deduplication invariant', async () => {
  const now = Date.UTC(2026, 11, 30, 12, 0, 0)
  const q1 = bank[0]
  const validEv = {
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
    assert.ok(env.root.innerHTML.includes('Se ha recuperado el progreso válido.'))

    // Import same valid event + 1 new event + newer pin toggle off
    const q2 = bank[1]
    const newEv = {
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
    await env.importInput.onchange({
      target: {
        files: [{ size: payload.length, text: async () => payload }],
        value: 'backup.json'
      }
    })

    const merged = JSON.parse(env.localStorage.getItem('tandas.dbd.2026.1'))
    assert.equal(merged.log.length, 2, 'Duplicate attempt id must not be added twice')
    assert.equal(merged.pins[String(q1.id)].on, false, 'Newer pin timestamp must win')
  } finally {
    env.restore()
  }
})

test('Hash routing switches between #hoy, #repaso/fallos, #simulacro, and #progreso', () => {
  const env = makeFakeEnv()
  try {
    startApp(bank)
    assert.ok(env.root.innerHTML.includes('Objetivo de hoy'))

    env.window.setHash('#repaso/fallos')
    assert.ok(env.root.innerHTML.includes('<h1>Repaso</h1>'))
    assert.ok(env.root.innerHTML.includes('Sin fallos pendientes'))

    env.window.setHash('#simulacro')
    assert.ok(env.root.innerHTML.includes('<h1>Simulacro</h1>'))

    env.window.setHash('#progreso')
    assert.ok(env.root.innerHTML.includes('<h1>Progreso</h1>'))

    env.window.setHash('#hoy')
    assert.ok(env.root.innerHTML.includes('Objetivo de hoy'))
  } finally {
    env.restore()
  }
})
