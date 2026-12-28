export function startApp(data) {
  // Preferencias visuales
  const themeKey = 'tandas.theme',
    focusKey = 'tandas.focus'
  let dark = window.matchMedia('(prefers-color-scheme: dark)').matches,
    focusMode = false
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved) dark = saved === 'dark'
    focusMode = localStorage.getItem(focusKey) === '1'
  } catch {}
  function paintTheme() {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#0c1422' : '#f6f8fc'
  }
  paintTheme()
  function themeButton(extra = '') {
    const name = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
    const symbol = dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
      : '<path d="M20.7 14.3A9 9 0 0 1 9.7 3.3a9 9 0 1 0 11 11Z"/>'
    return button(
      '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
        symbol +
        '</svg>',
      'theme',
      'icon theme' + (extra ? ' ' + extra : ''),
      'aria-label="' + name + '" title="' + name + '"'
    )
  }
  function focusButton() {
    const name = focusMode
      ? 'Salir del modo Focus (tecla Z)'
      : 'Activar modo Focus sin distracciones (tecla Z)'
    const svg = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M3 8V5a2 2 0 0 1 2-2h3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="${focusMode ? 1 : 0.65}"/><path d="M7.5 11v4.2a4.5 1.7 0 0 0 9 0V11" fill="${focusMode ? '#ff8b55' : '#5f86ce'}" stroke="#142746" stroke-width="1.25"/><ellipse cx="12" cy="11" rx="4.5" ry="1.7" fill="${focusMode ? '#ffbf90' : '#a0c8ff'}" stroke="#142746" stroke-width="1.25"/><path d="M18.5 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="${focusMode ? '#ff9562' : '#86adef'}"/></svg>`
    return button(
      svg + '<span class="focus-lbl">Focus</span>',
      'focus',
      'focus-btn' + (focusMode ? ' on' : ''),
      'aria-label="' + name + '" title="' + name + '" aria-pressed="' + focusMode + '"'
    )
  }
  // Banco y catálogo. El tema 6 es práctica extra y no suma a la meta diaria.
  const main = data.filter((q) => q.chapter > 6),
    Q = Object.fromEntries(data.map((q) => [q.id, q]))
  const topics = {
    6: 'Vistas materializadas',
    7: 'Diseño físico',
    8: 'Fases de optimización',
    9: 'Selección, orden y proyección',
    10: 'Costes de join',
    11: 'Parámetros y tuning',
    12: 'Transacciones'
  }
  const key = 'tandas.dbd.2026.1',
    root = document.getElementById('app')
  const esc = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  const day = (t) => {
    const d = new Date(t)
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
  }
  const shortDate = (d) =>
    new Date(d * 86400000).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
  const db = { log: [], pins: {}, run: null }
  let view = 'home',
    current = day(Date.now()),
    map = {},
    daily = new Set(),
    notice = '',
    safe = true,
    filter = 'wrong',
    qty = 15
  // Los identificadores y los recuentos se derivan del banco cargado.
  const sectionNames = {
    6.4: 'Actualización de vistas',
    6.5: 'Reescritura de consultas',
    6.6: 'Selección de vistas materializadas',
    6.7: 'Ejemplo de selección de vistas',
    7.1: 'Tareas, criterios y dificultades',
    7.2: 'Catálogo',
    7.3: 'Estructuras de acceso',
    7.4: 'Tamaño de las estructuras',
    7.5: 'Costes de acceso',
    7.6: 'Elección de índices',
    8.1: 'Fases de optimización',
    8.2: 'Optimización semántica',
    8.3: 'Optimización sintáctica',
    8.4: 'Reglas de equivalencia',
    8.5: 'Optimización física',
    9.1: 'Resultados intermedios',
    9.2: 'Selección',
    9.3: 'Ordenación',
    9.4: 'Proyección',
    10.1: 'Estructura agrupada',
    10.2: 'Nested Loops',
    10.3: 'Hash Join',
    10.4: 'Sort-Match',
    10.5: 'Pipelining',
    11.1: 'Tablespaces',
    11.2: 'Parámetros',
    11.3: 'Índices de mapa de bits',
    11.4: 'Tuning',
    11.5: 'Ejemplo de selección de índices',
    12.1: 'Aislamiento',
    12.2: 'Control de concurrencia multiversión',
    12.3: 'Atomicidad y durabilidad',
    12.4: 'Transaction Chopping',
    12.5: 'Arquitecturas alternativas del gestor de transacciones'
  }
  const sectionCode = (q) => q.section.split(' ')[0]
  const sections = new Map()
  for (const q of data) {
    const code = sectionCode(q)
    if (!sections.has(code)) sections.set(code, { code, chapter: q.chapter, title: q.section, count: 0 })
    sections.get(code).count++
  }
  const chapterOrder = [7, 8, 9, 10, 11, 12, 6]
  const chapterQuestions = new Map(chapterOrder.map((k) => [k, data.filter((q) => q.chapter === k)]))
  const chapters = Object.keys(topics)
    .map(Number)
    .map((k) => ({ k, parts: [...sections.values()].filter((s) => s.chapter === k) }))
  function validPlan(p) {
    return (
      p &&
      Array.isArray(p.codes) &&
      p.codes.length > 0 &&
      p.codes.length <= sections.size &&
      new Set(p.codes).size === p.codes.length &&
      p.codes.every((c) => sections.has(c)) &&
      (p.size === 'all' || (Number.isInteger(p.size) && p.size >= 1 && p.size <= data.length))
    )
  }
  // Personalización. El plan guarda los códigos y una cantidad exacta o "all".
  const sizes = [5, 10, 20, 'all']
  function readSize(value, total) {
    if (!total) return { amount: 0, invalid: false }
    if (value === 'all') return { amount: total, invalid: false }
    const n = /^[0-9]+$/.test(value) ? Number(value) : 0
    return { amount: n, invalid: n < 1 || n > total }
  }

  const sliders =
    '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>'
  function chapterRow({ k, parts }) {
    return `<div class="pick-group">
  <label class="whole"><input type="checkbox" data-whole="${k}" aria-label="Todo el tema ${k}. ${topics[k]}"></label>
  <button type="button" class="unfold" aria-expanded="false" aria-controls="parts-${k}" data-open="${k}">
   <span class="topic-num">${k}</span><span class="grow">${topics[k]}${k === 6 ? '<small>Extra · fuera de la meta diaria</small>' : ''}<small class='selection' hidden></small></span>
   <span class="tally"></span>${ico('back')}
  </button>
  <div id="parts-${k}" class="parts" hidden>${parts
    .map(
      (s) => `<label>
   <input type="checkbox" value="${esc(s.code)}" data-part="${k}">
   <span class="part-num">${esc(s.code)}</span><span class="grow" title="${esc(s.title)}">${esc(sectionNames[s.code] || s.title)}</span>
   <span class="part-n">${s.count}</span></label>`
    )
    .join('')}</div>
 </div>`
  }
  function builderMarkup() {
    return `<div class="builder-head">
  <h2 id="builder-title">Personalizar tanda</h2>${button(ico('close'), 'close', 'icon', 'aria-label="Cerrar" autofocus')}
 </div>
 <div class="bulk">${button('Temas 7–12', 'core', '', 'aria-label="Seleccionar los temas 7 a 12"') + button('Todos', 'all', '', 'aria-label="Seleccionar todos los temas"') + button('Limpiar', 'reset')}</div>
 <div class="pick-scroll" role="group" aria-label="Temas y subtemas">${chapters.map(chapterRow).join('')}</div>
 <div class="builder-foot">
  <div class="subhead"><b>Preguntas</b><span id="available" role="status"></span></div>
  <div class="amount" role="group" aria-label="Número de preguntas">
   ${sizes.map((n) => button(n === 'all' ? 'Todas' : n, 'size:' + n)).join('')}
   <input type="text" inputmode="numeric" enterkeyhint="done" id="custom-size" placeholder="Otra" aria-label="Otra cantidad" aria-describedby="available" autocomplete="off">
  </div>
  ${button('Elige al menos un subtema', 'go', 'primary')}
 </div>`
  }
  function updateChapter(group) {
    const { boxes, whole, row } = group
    const checked = boxes.filter((el) => el.checked)
    const n = checked.reduce((sum, el) => sum + sections.get(el.value).count, 0)
    whole.checked = n === group.total
    whole.indeterminate = n > 0 && n < group.total
    const tally = row.querySelector('.tally')
    tally.textContent = n ? `${n}/${group.total}` : group.total
    tally.setAttribute('aria-label', `${n} de ${group.total} preguntas seleccionadas`)
    const selection = row.querySelector('.selection')
    selection.hidden = !whole.indeterminate
    selection.textContent = whole.indeterminate ? checked.map((el) => el.value).join(' · ') : ''
    return n
  }
  function revealGroup(list, group, show) {
    group.block.hidden = !show
    group.row.setAttribute('aria-expanded', String(show))
    if (!show) return
    const area = list.getBoundingClientRect()
    const bounds = group.row.parentElement.getBoundingClientRect()
    if (bounds.bottom > area.bottom || bounds.top < area.top) list.scrollTop += bounds.top - area.top
  }
  function startPlan(dialog, plan, amount) {
    const codes = new Set(plan.codes)
    const pool = data.filter((q) => codes.has(sectionCode(q)))
    const name = pool.every((q) => q.chapter === pool[0].chapter)
      ? topics[pool[0].chapter]
      : 'Tanda personalizada'
    begin({ pool, count: amount, label: name, plan }, dialog)
  }
  function customize(chapter, previous = db.plan) {
    const preset = chapter
      ? chapters.find((g) => g.k === chapter).parts.map((s) => s.code)
      : validPlan(previous)
        ? previous.codes
        : []
    let size = !chapter && validPlan(previous) ? previous.size : 5
    const dialog = document.createElement('dialog')
    dialog.className = 'builder'
    dialog.setAttribute('aria-labelledby', 'builder-title')
    dialog.innerHTML = builderMarkup()
    document.body.append(dialog)
    const find = (s) => dialog.querySelector(s)
    const inputs = [...dialog.querySelectorAll('[data-part]')]
    const rows = chapters.map(({ k }) => ({
      k,
      total: chapterQuestions.get(k).length,
      whole: find(`[data-whole="${k}"]`),
      row: find(`[data-open="${k}"]`),
      block: find('#parts-' + k),
      boxes: inputs.filter((el) => Number(el.dataset.part) === k)
    }))
    const entry = find('#custom-size'),
      go = find('[data-a="go"]')
    const buttons = [...dialog.querySelectorAll('.amount button')]
    const list = find('.pick-scroll')
    const availability = find('#available')
    const core = find('[data-a="core"]'),
      all = find('[data-a="all"]'),
      reset = find('[data-a="reset"]')
    for (const el of inputs) el.checked = preset.includes(el.value)
    if (!sizes.includes(size)) {
      entry.value = String(size)
      size = 'other'
    }
    let total = 0

    function updateSize() {
      // Si quedan menos preguntas que el botón elegido, "Todas" pasa a ser la selección real.
      if (total && typeof size === 'number' && size > total) size = 'all'
      const { amount, invalid } = readSize(size === 'other' ? entry.value.trim() : size, total)
      entry.setAttribute('aria-invalid', String(invalid))
      entry.disabled = !total
      availability.textContent = invalid
        ? total === 1
          ? 'Solo hay 1 disponible'
          : `Elige entre 1 y ${total}`
        : countText(total, 'disponible')
      for (const b of buttons) {
        const value = b.dataset.a.split(':')[1]
        b.disabled = !total || (value !== 'all' && Number(value) > total)
        b.setAttribute('aria-pressed', String(!!total && value === String(size)))
      }
      go.disabled = !total || invalid
      go.textContent = !total
        ? 'Selecciona un tema o subtema'
        : invalid
          ? 'Revisa la cantidad'
          : 'Empezar ' + countText(amount, 'pregunta')
      return amount
    }
    function updateSelection() {
      total = rows.reduce((sum, g) => sum + updateChapter(g), 0)
      core.setAttribute(
        'aria-pressed',
        String(rows.every((g) => (g.k === 6 ? !g.whole.checked && !g.whole.indeterminate : g.whole.checked)))
      )
      all.setAttribute('aria-pressed', String(total === data.length))
      reset.disabled = !total && !entry.value
      updateSize()
    }
    function selectBulk(action) {
      for (const el of inputs) el.checked = action === 'all' || (action === 'core' && el.dataset.part !== '6')
      if (action === 'reset') {
        entry.value = ''
        size = 5
      }
      updateSelection()
    }
    entry.addEventListener('input', () => {
      size = 'other'
      updateSize()
    })
    entry.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        go.click()
      }
    })
    dialog.addEventListener('change', (e) => {
      if (e.target.type !== 'checkbox') return
      const group = rows.find((g) => g.whole === e.target)
      if (group) for (const box of group.boxes) box.checked = group.whole.checked
      updateSelection()
    })
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        const bounds = dialog.getBoundingClientRect()
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        )
          dialog.close()
        return
      }
      const btn = e.target.closest('button')
      if (!btn || btn.disabled) return
      if (btn.dataset.open) {
        const group = rows.find((g) => g.row === btn)
        return revealGroup(list, group, group.block.hidden)
      }
      const [action, value] = btn.dataset.a.split(':')
      if (action === 'close') return dialog.close()
      if (action === 'go') {
        const amount = updateSize()
        if (go.disabled) return
        const codes = inputs.filter((el) => el.checked).map((el) => el.value)
        return startPlan(dialog, { codes, size: size === 'all' ? 'all' : amount }, amount)
      }
      if (action === 'size') {
        entry.value = ''
        size = value === 'all' ? 'all' : Number(value)
        updateSize()
      } else if (['core', 'all', 'reset'].includes(action)) selectBulk(action)
    })
    dialog.addEventListener('close', () => dialog.remove(), { once: true })
    dialog.showModal()
    updateSelection()
    if (chapter)
      revealGroup(
        list,
        rows.find((g) => g.k === chapter),
        true
      )
    else {
      const partial = rows.filter((g) => g.whole.indeterminate)
      if (partial.length === 1) revealGroup(list, partial[0], true)
    }
  }
  // Persistencia. Las copias v1 solo contienen intentos y marcas.

  const validTime = (t) => Number.isSafeInteger(t) && t > 0 && t <= Date.now() + 86400000
  const validId = (s) => typeof s === 'string' && /^[a-z0-9]{5,32}$/.test(s)
  const validChoice = (n, v) =>
    Number.isInteger(n) && !!Q[n] && Number.isInteger(v) && v >= -1 && v < Q[n].options.length
  const validEvent = (a) =>
    a &&
    validChoice(a.q, a.v) &&
    validTime(a.t) &&
    validId(a.run) &&
    a.id === a.run + '-' + a.q &&
    typeof a.exam === 'boolean'
  const validPin = (k, p) => /^\d{3}$/.test(k) && Q[k] && p && typeof p.on === 'boolean' && validTime(p.t)
  function validRun(r, complete = false) {
    if (
      !r ||
      !validId(r.id) ||
      !validTime(r.started) ||
      typeof r.label !== 'string' ||
      typeof r.exam !== 'boolean'
    )
      return false
    if (!Array.isArray(r.list) || !Array.isArray(r.answers) || !Number.isInteger(r.i)) return false
    const n = r.list.length
    return (
      n > 0 &&
      n <= (r.exam ? 30 : data.length) &&
      r.i >= 0 &&
      r.i < n &&
      new Set(r.list).size === n &&
      r.list.every((k) => Number.isInteger(k) && Q[k]) &&
      (r.chapter == null || (Number.isInteger(r.chapter) && !!topics[r.chapter])) &&
      r.answers.length >= (complete ? n : r.i) &&
      r.answers.length <= (r.exam ? n : r.i + 1) &&
      r.answers.every((v, i) => validChoice(r.list[i], v))
    )
  }
  try {
    const raw = JSON.parse(localStorage.getItem(key))
    if (raw !== null) {
      if (typeof raw !== 'object' || Array.isArray(raw)) throw Error()
      const history = Array.isArray(raw.log) ? raw.log : []
      const pins = Object.entries(raw.pins || {})
      db.log = history.filter(validEvent)
      db.pins = Object.fromEntries(pins.filter(([k, p]) => validPin(k, p)))
      if (validPlan(raw.plan)) db.plan = raw.plan
      if (validRun(raw.run)) db.run = raw.run
      if (validRun(raw.last, true)) db.last = raw.last
      if (
        !Array.isArray(raw.log) ||
        db.log.length !== history.length ||
        Object.keys(db.pins).length !== pins.length ||
        (raw.run && !db.run) ||
        (raw.last && !db.last)
      )
        notice = 'Se ha recuperado el progreso válido. Algunos datos estaban dañados.'
    }
  } catch {
    notice = 'No se ha podido leer el progreso local. Puedes importar una copia en Progreso.'
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(db))
      safe = true
    } catch {
      safe = false
    }
  }
  // Recorrer el historial solo al cambiar de día, añadir intentos o importar.
  // Durante una tanda, la corrección consulta la pregunta actual directamente.
  let indexedLog = null,
    indexedCount = 0
  function refreshProgress() {
    if (indexedLog === db.log && indexedCount === db.log.length && current === day(Date.now())) return
    indexedLog = db.log
    indexedCount = db.log.length
    current = day(Date.now())
    map = {}
    daily = new Set()
    for (const q of data) map[q.id] = { n: 0, hits: 0, streak: 0, last: -1, due: 0, fail: false, first: null }
    for (const a of db.log) {
      const q = Q[a.q]
      if (!q) continue
      const s = map[a.q],
        d = day(a.t),
        ok = a.v === q.answer
      if (q.chapter !== 6 && d === current) daily.add(q.id)
      if (!s.n) s.first = d
      s.n++
      s.hits += Number(ok)
      s.fail = !ok
      if (!ok) {
        s.streak = 0
        s.due = d + 1
      } else if (d >= s.due && d !== s.last) {
        s.streak++
        s.due = d + [1, 3, 7, 14][Math.min(3, s.streak - 1)]
      }
      s.last = d
      s.choice = a.v
    }
  }
  const good = (q) => map[q.id].streak >= 3 && !due(q)
  const due = (q) => map[q.id].n && map[q.id].due <= current
  const wrong = (q) => map[q.id].fail
  const seen = (q) => map[q.id].n > 0
  const pin = (q) => db.pins[q.id]?.on
  // Evitar que el redondeo anuncie un pleno antes del último acierto.
  function percentageLabel(n, total) {
    const value = Math.round((100 * n) / total)
    if (value === 100 && n < total) return '&gt;99'
    if (value === 0 && n > 0) return '&lt;1'
    return value
  }
  const pct = (hits, attempts) => (attempts ? percentageLabel(hits, attempts) + ' %' : '—')
  function mix(arr) {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  function queue(pool, n) {
    refreshProgress()
    const fresh = [...daily].filter((k) => map[k].first === current).length
    const rank = (q) => {
      const s = map[q.id]
      if (s.last === current) return 9
      if (!s.n && fresh < 15) return 0
      if (due(q) && wrong(q)) return 1
      if (due(q)) return 2
      if (!s.n) return 3
      return 4 + Math.min(s.streak, 4)
    }
    return mix(pool)
      .sort((a, b) => rank(a) - rank(b) || map[a.id].due - map[b.id].due)
      .slice(0, n)
  }
  // Componentes compartidos
  function stack(count) {
    const colors = ['#4a70b5', '#5f86ce', '#739ae2', '#86adef', '#a0c8ff', '#c6dfff']
    const levels = colors
      .map((c, i) => {
        const y = 85 - i * 12,
          lit = count >= (i + 1) * 5
        return `<g transform="translate(0 ${y})"><path d="M27 0v9a39 12 0 0 0 78 0V0" fill="${lit ? '#ff8b55' : c}" stroke="#142746" stroke-width="1.5"/><ellipse cx="66" cy="0" rx="39" ry="12" fill="${lit ? '#ffbf90' : c}" stroke="#142746" stroke-width="1.5"/><circle cx="90" cy="13" r="2" fill="#13243e"/><circle cx="97" cy="10.5" r="2" fill="${lit ? '#fff' : '#13243e'}"/></g>`
      })
      .join('')
    return `<svg class="stack" aria-hidden="true" viewBox="0 0 138 114">${levels}<path d="M111 12l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM14 54l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ff9562"/><path d="M7 95C24 123 78 106 116 58C125 46 124 38 116 35" fill="none" stroke="#f1faf9" stroke-width="1.8" stroke-linecap="round"/><circle cx="110" cy="65" r="4.2" fill="#ff9966"/></svg>`
  }
  const countText = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
  const paths = {
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    upload: 'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
    home: 'M3 11 12 3 21 11V21H15V14H9V21H3Z',
    back: 'M15 6L9 12L15 18',
    pin: 'M6 3H18V21L12 17 6 21Z',
    score: 'M4 20V12M12 20V4M20 20V8',
    book: 'M12 6C10 4 5 4 2 5V19C5 18 10 18 12 20C14 18 19 18 22 19V5C19 4 14 4 12 6V20',
    close: 'M5 5L19 19M19 5L5 19',
    yes: 'M4 12L9 17 20 6',
    test: 'M7 5H4V22H20V5H17M9 2H15V7H9ZM8 12H16M8 16H13',
    play: 'M7 4L20 12 7 20Z',
    loop: 'M4 7A9 9 0 1 1 3 16M4 2V8H10'
  }
  function ico(k, fill = false) {
    return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
  }
  const brandMark = `<svg class="brand-mark" aria-hidden="true" width="32" height="32" viewBox="0 0 128 128"><defs><linearGradient id="br-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1a3154"/><stop offset="100%" stop-color="#0d192b"/></linearGradient><linearGradient id="br-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e4f1ff"/><stop offset="100%" stop-color="#b4d4ff"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#br-bg)"/><g stroke="#0f203a" stroke-width="2.2" stroke-linejoin="round"><g transform="translate(0 90)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#4a70b5"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#4a70b5"/></g><g transform="translate(0 78.5)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#5f86ce"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#5f86ce"/></g><g transform="translate(0 67)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#739ae2"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#739ae2"/></g><g transform="translate(0 55.5)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#86adef"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#86adef"/></g><g transform="translate(0 44)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#a0c8ff"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#a0c8ff"/></g><g transform="translate(0 32.5)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#c6dfff"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="url(#br-top)"/></g></g><path d="M103 10l3.2 9.3 9.3 3.2-9.3 3.2-3.2 9.3-3.2-9.3-9.3-3.2 9.3-3.2zM16.5 52l2.2 6.3 6.3 2.2-6.3 2.2-2.2 6.3-2.2-6.3-6.3-2.2 6.3-2.2z" fill="#ff9562"/><path d="M14 92C28 119 78 103 111 58C118 48 117 41 110 39" fill="none" stroke="#f5fbff" stroke-width="3.4" stroke-linecap="round"/><circle cx="99.6" cy="71.8" r="5" fill="#ff9562"/></svg>`
  const button = (s, action, cl = '', attrs = '') =>
    `<button type="button" class="${cl}" data-a="${action}" ${attrs}>${s}</button>`
  const title = () =>
    button(
      `${brandMark} Tandas<span>DBD</span>`,
      'nav:home',
      'brand',
      'aria-label="Tandas DBD · Ir al inicio"'
    )
  const footer = (extra = '') =>
    `<footer class="site-foot${extra}"><div class="foot-in"><div class="foot-origin"><span class="foot-brand">Tandas DBD · UPC FIB</span><details class="foot-credit"><summary>Fuentes y créditos</summary><p>Herramienta de estudio independiente para <a href="https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD" target="_blank" rel="noopener noreferrer" lang="ca">Disseny de Bases de Dades</a> de la Facultat d’Informàtica de Barcelona (FIB), Universitat Politècnica de Catalunya (UPC).</p><p><strong>Preguntas y respuestas.</strong> <cite lang="ca">Preguntes test. Disseny de Bases de Dades (DBD)</cite>, 11 de julio de 2026, preguntas 251–521.</p><p><strong>Explicaciones.</strong> Elaboradas con ayuda de IA a partir de las diapositivas de Alberto Abelló Gamazo, temas 6 a 12. Pueden contener errores.</p><p>Gracias a <a href="https://github.com/HugoNienhausen/Aprueba-DBD" target="_blank" rel="noopener noreferrer">Hugo Nienhausen</a> y <a href="https://github.com/joelng25/Aprueba-DBD" target="_blank" rel="noopener noreferrer">Joel Novio</a> por inspirar Tandas con <a href="https://aprueba-dbd-nine.vercel.app/" target="_blank" rel="noopener noreferrer">ApruebaDBD</a>.</p></details></div><div class="foot-right"><span class="foot-author">Por Felipe Núñez</span><div class="foot-links"><a href="https://github.com/felipenugo" target="_blank" rel="noopener noreferrer" aria-label="GitHub de Felipe Núñez"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>GitHub</a><a href="https://www.linkedin.com/in/felipe-nunez-gomez/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn de Felipe Núñez"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>LinkedIn</a></div></div></div></footer>`
  const nav = () =>
    `<nav aria-label="Principal">${[
      ['home', 'home', 'Hoy'],
      ['errors', 'book', 'Repaso'],
      ['exam', 'test', 'Simulacro'],
      ['stats', 'score', 'Progreso']
    ]
      .map(([k, i, l]) =>
        button(ico(i) + l, 'nav:' + k, view === k ? 'active' : '', view === k ? 'aria-current="page"' : '')
      )
      .join('')}</nav>`
  // Todas las entradas a una tanda pasan por la misma comprobación de pausa.
  function canReplaceRun() {
    return !db.run || confirm('Hay una tanda en pausa. ¿Sustituirla? Se conservarán los intentos corregidos.')
  }
  function begin(
    { pool, count = 5, label = 'Repaso', exam = false, random = false, plan = null },
    dialog = null
  ) {
    if (!pool.length || !canReplaceRun()) return
    dialog?.close()
    const chosen = exam || random ? mix(pool).slice(0, count) : queue(pool, count)
    db.run = { list: chosen.map((q) => q.id), i: 0, label, exam, answers: [], started: Date.now(), id: id() }
    if (plan) {
      db.plan = plan
      db.run.plan = plan
    }
    view = 'quiz'
    save()
    render()
  }
  // Inicio
  function topicList() {
    return (
      `<div class="subhead"><h2>Temas y subtemas</h2><span>Vistas / total</span></div>` +
      chapterOrder
        .map((k) => {
          const all = chapterQuestions.get(k),
            v = all.filter(seen).length
          return button(
            `<span class="code">${String(k).padStart(2, '0')}</span><span class="grow">${topics[k]}${k === 6 ? '<small>Extra · fuera de la meta</small>' : ''}<span class="track"><i style="width:${(100 * v) / all.length}%"></i></span></span><span class="num">${v} / ${all.length}</span>`,
            'chapter:' + k,
            'line',
            `aria-haspopup="dialog" aria-label="Personalizar ${topics[k]}, ${v} de ${all.length} vistas"`
          )
        })
        .join('')
    )
  }
  function summary() {
    const ids = [...daily],
      h = ids.filter((k) => !map[k].fail).length
    const left = main.filter((q) => !seen(q)).length
    const dots = Array.from(
      { length: 6 },
      (_, i) =>
        `<span>${Array.from({ length: 5 }, (_cell, j) => {
          const r = ids[i * 5 + j]
          return `<i class="${r ? (map[r].fail ? 'miss' : 'ok') : ''}"></i>`
        }).join('')}</span>`
    ).join('')
    return `<div class="grid"><section><div class="hero"><div class="subhead"><b>Objetivo de hoy</b><time>${new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</time></div>
 <div class="meter"><h1>${ids.length}<span> / 30</span></h1>${stack(ids.length)}</div><div aria-hidden="true" class="dots">${dots}</div>
 <p>${!ids.length ? '30 preguntas distintas de los temas 7–12.' : `${countText(h, 'correcta')} · ${ids.length - h} por corregir${ids.length >= 30 ? ' · Meta alcanzada' : ''}`}</p>
 ${button(ico('play', true) + (db.run ? `Continuar ${esc(db.run.label.toLowerCase())} (${db.run.i + 1}/${db.run.list.length})` : ids.length >= 30 ? 'Practicar 5 más' : 'Empezar 5 preguntas'), db.run ? 'resume' : 'daily', 'primary')}
 ${button(sliders + 'Personalizar tanda', 'customize', 'customize', 'aria-haspopup="dialog"')}
 ${db.run ? `<div class="hero-sub">${button('Descartar tanda en pausa', 'cancel', 'ghost')}</div>` : ''}</div>
 <div class="quick">${button(ico('loop') + `<span>Para hoy<small>${countText(data.filter(due).length, 'repaso')}</small></span>`, 'filter:due')}${button(ico('pin') + `<span>Guardadas<small>${countText(data.filter(pin).length, 'pregunta')}</small></span>`, 'filter:pins')}</div>
 <div class="note"><h2>${main.length - left} de ${main.length} vistas</h2><p>${left ? 'Prioriza 15 nuevas al día. Después recupera fallos y preguntas que toca repasar.' : 'Ya recorriste el banco. Busca dos simulacros perfectos distintos y justifica tus dudas.'}</p></div></section><section>${topicList()}</section></div>`
  }
  // Repaso y búsqueda
  const groups = { wrong: 'Fallos', due: 'Pendientes', pins: 'Guardadas', all: 'Historial' }
  const reviewFilters = { wrong, due, pins: pin, all: seen }
  const itemsOf = (f) => data.filter(reviewFilters[f])
  let query = ''
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
  const catalog = data.map((q) => [
    q,
    normalize([topics[q.chapter], q.section, q.question, ...q.options].join(' '))
  ])
  function items() {
    const term = normalize(query)
    if (!term) return itemsOf(filter)
    const number = term.match(/^#?\s*(\d{3})$/)
    if (number) return Q[number[1]] ? [Q[number[1]]] : []
    const words = term.split(/\s+/)
    return catalog.filter(([, text]) => words.every((w) => text.includes(w))).map(([q]) => q)
  }
  function reviews() {
    return `<h1>Repaso</h1>
 <div class="finder"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
 <input id="find" type="search" autocomplete="off" aria-label="Buscar en todo el banco por número, tema o texto" placeholder="Número, tema o texto" value="${esc(query)}">
 ${button(ico('close'), 'clear', 'icon', 'aria-label="Borrar búsqueda"')}</div>
 <div id="review-list">${reviewList()}</div>`
  }
  function reviewList() {
    const searching = !!query.trim(),
      qs = items()
    if (!searching) qs.sort((a, b) => map[b.id].last - map[a.id].last)
    const info = searching
      ? `<p role="status">${countText(qs.length, 'resultado')} en todo el banco</p>`
      : `<div class="segments tabs">${Object.keys(groups)
          .map((k) =>
            button(
              `${groups[k]}<span class="seg-n">${itemsOf(k).length}</span>`,
              'filter:' + k,
              k === filter ? 'on' : '',
              `aria-pressed="${filter === k}"`
            )
          )
          .join('')}</div>`
    const empty = searching
      ? 'Prueba con un número del 251 al 521 o con otra palabra.'
      : {
          wrong: 'Aquí aparecerán los errores y los blancos de tu último intento en cada pregunta.',
          due: 'Todo al día. El primer repaso llega mañana si practicas hoy.',
          pins: 'Guarda una pregunta con el marcador durante la tanda.',
          all: 'Empieza una tanda para registrar tus respuestas.'
        }[filter]
    return (
      info +
      (qs.length
        ? button('Practicar ' + countText(Math.min(qs.length, 5), 'pregunta'), 'retry', 'primary')
        : '<p class="note">' + empty + '</p>') +
      qs
        .map((q) => {
          const v = map[q.id].choice
          return `<details data-q="${q.id}"><summary><small>#${q.id} · ${topics[q.chapter]}${pin(q) ? ' · Guardada' : ''}</small><span lang="ca">${esc(q.question)}</span></summary>
  ${seen(q) ? solution(q, v, true) : '<p>Sin responder</p>'}
  <div class="review-actions">${button(seen(q) ? 'Reintentar' : 'Practicar', 'single:' + q.id, 'light')}${button(ico('pin', pin(q)) + (pin(q) ? 'Quitar marca' : 'Guardar'), 'mark:' + q.id, 'light')}</div></details>`
        })
        .join('')
    )
  }
  function updateSearch(value) {
    query = value
    root.querySelector('#review-list').innerHTML = reviewList()
  }
  root.addEventListener('input', (e) => {
    if (e.target.id === 'find') updateSearch(e.target.value)
  })
  // Simulacro y progreso
  function examPage() {
    return `<h1>Simulacro</h1><p>Mezcla aleatoria de los temas 7–12. Corrige al terminar y revisa pregunta por pregunta.</p><div class="segments">${[10, 15, 20, 30].map((n) => button(n, 'qty:' + n, qty === n ? 'on' : '', `aria-pressed="${qty === n}"`)).join('')}</div>
 ${button(`Empezar ${qty} preguntas`, 'mock', 'primary')}<div class="note"><h2>Objetivo 10/10</h2>Cuenta los aciertos sobre el total, con los blancos aparte. Es una medida de práctica. No se aplica una penalización de examen sin confirmar.</div>`
  }
  // El resumen y el detalle comparten denominadores. Solo el desglose incluye el tema 6.
  function totals(pool) {
    let viewed = 0,
      retained = 0,
      attempts = 0,
      hits = 0
    for (const q of pool) {
      const entry = map[q.id]
      if (seen(q)) viewed++
      if (good(q)) retained++
      attempts += entry.n
      hits += entry.hits
    }
    return { viewed, retained, hits, attempts, total: pool.length }
  }

  function progressOverview() {
    const { viewed, total, retained, hits, attempts } = totals(main)
    const remaining = total - viewed
    const ratio = (100 * viewed) / total
    const percent = percentageLabel(viewed, total)
    const caption = remaining ? `${remaining} por ver` : 'Banco completado'
    return `<section class="overview" aria-label="Resumen de los temas 7 a 12">
      <div class="coverage">
        <div class="coverage-ring" aria-hidden="true">
          <svg viewBox="0 0 100 100" fill="none" stroke-width="8">
            <circle cx="50" cy="50" r="44" stroke="var(--ring-track)"/>
            ${viewed ? `<circle cx="50" cy="50" r="44" stroke="var(--orange)" pathLength="100" stroke-dasharray="${ratio} 100" transform="rotate(-90 50 50)"/>` : ''}
          </svg>
          <strong>${percent}<span>%</span></strong>
        </div>
        <div class="metric">
          <span>Preguntas vistas</span><b>${viewed}<span> / ${total}</span></b>
          <small>Temas 7–12 · ${caption}</small>
        </div>
      </div>
      <div class="metric">
        <span>Acierto global</span><b>${pct(hits, attempts)}</b>
        <small>${attempts ? `${hits} de ${countText(attempts, 'intento')}` : 'Sin intentos'}</small>
      </div>
      <div class="metric">
        <span>Retenidas</span><b>${retained}</b>
        <small>Con 3 aciertos espaciados</small>
      </div>
    </section>`
  }

  function topicProgress(k) {
    const { viewed, total, hits, attempts, retained } = totals(chapterQuestions.get(k))
    const label = topics[k]
    const open = button(
      `<span class="topic-index">${String(k).padStart(2, '0')}</span><span>${label}${k === 6 ? '<small>Extra</small>' : ''}</span>`,
      'chapter:' + k,
      'topic-practice',
      `aria-haspopup="dialog" aria-label="Practicar ${label}"`
    )
    return `<tr>
      <th scope="row">${open}</th>
      <td><div class="topic-coverage"><span class="track" aria-hidden="true"><i style="width:${(100 * viewed) / total}%"></i></span>${viewed}/${total}</div></td>
      <td>${pct(hits, attempts)}</td>
      <td>${retained}</td>
    </tr>`
  }

  function recentExams() {
    const exams = new Map()
    for (const attempt of db.log) {
      if (!attempt.exam) continue
      const { run, q, v, t } = attempt
      if (!exams.has(run)) exams.set(run, { hits: 0, total: 0, time: t })
      const exam = exams.get(run)
      exam.total++
      exam.hits += Number(v === Q[q].answer)
    }
    if (!exams.size)
      return `<p>Aquí verás las notas de tus cinco últimos simulacros.</p>${button(ico('test') + 'Ir a Simulacro', 'nav:exam', 'light exam-shortcut')}`
    const rows = [...exams.values()]
      .slice(-5)
      .reverse()
      .map(({ hits, total, time }) => {
        const score = ((10 * hits) / total).toLocaleString('es-ES', { maximumFractionDigits: 2 })
        const date = new Date(time)
        return `<li><time datetime="${date.toISOString()}">${shortDate(day(time))}<small>${date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</small></time>
        <span>${hits}/${total} aciertos</span><b class="${hits === total ? 'perfect' : ''}">${score}<span>/10</span></b></li>`
      })
    return `<ol class="exam-list">${rows.join('')}</ol>`
  }

  function stats() {
    return `<div class="progress-title"><h1>Progreso</h1>
      ${db.last ? button(ico('book') + 'Última corrección', 'last', 'light last-review') : ''}
    </div>
    ${progressOverview()}
    <div class="progress-body">
      <section>
        <h2 id="topics-title">Progreso por tema</h2>
        <p>Selecciona un tema para practicar sus preguntas.</p>
        <table aria-labelledby="topics-title">
          <thead><tr><th scope="col">Tema</th><th scope="col">Vistas</th><th scope="col">Acierto</th><th scope="col" aria-label="Retenidas">Ret<span class="ret-long">enidas</span><span class="ret-short">.</span></th></tr></thead>
          <tbody>${chapterOrder.map(topicProgress).join('')}</tbody>
        </table>
      </section>
      <div class="progress-side">
        <section><h2>Últimos simulacros</h2>${recentExams()}</section>
        <section><h2>Pasar a otro dispositivo</h2>
          <p>Exporta tus intentos y marcas e importa la copia en el otro navegador. Se combinan sin duplicados.</p>
          <div class="quick">${button(ico('download') + 'Exportar', 'export', 'light')}${button(ico('upload') + 'Importar', 'import', 'light')}</div>
          <p role="status" class="transfer-status"></p><small>La tanda en pausa y la última corrección se quedan en este navegador.</small>
        </section>
      </div>
    </div>
 <details><summary>Fuentes y método</summary><p>TestQuestions.pdf · FIB, 11/07/2026. Claves oficiales en pp. 75–76. Las explicaciones en castellano son propias, elaboradas con IA a partir de las transparencias numeradas. Comprueba los matices con la teoría.</p><p>La meta cuenta preguntas distintas del banco principal. Repetir una no suma otra. Un error o blanco reinicia la secuencia. Tras un acierto se programa el siguiente repaso en 1, 3, 7 y después 14 días. Los intentos anticipados no adelantan el intervalo. El acierto global cuenta todos los intentos de los temas 7–12, incluidos los blancos. Una pregunta se considera retenida tras tres aciertos espaciados mientras siga al día. El tema 6 se muestra aparte.</p></details>`
  }
  // Pregunta, respuestas y corrección
  const letter = (n) => (n < 0 ? 'En blanco' : String.fromCharCode(65 + n))
  const source = (q) => `<small>Clave oficial · TestQuestions.pdf · p. ${q.id <= 352 ? 75 : 76}</small>`
  const reason = (q) =>
    `<div class="reason"><b>Por qué</b><p>${esc(q.why)}</p><small>Explicación IA · Tema ${esc(q.ref)}</small></div>`
  function solution(q, v, review = false) {
    const ok = q.answer === v
    const chosen = review && !ok && v >= 0 ? `<p lang="ca">${esc(q.options[v])}</p>` : ''
    return `<div class="explain ${ok ? 'right' : 'bad'}">
  <b>${ok ? 'Correcta' : v < 0 ? 'En blanco' : 'Incorrecta · elegiste ' + letter(v)}</b>${chosen}
  <p lang="ca">${ok ? '' : '<strong lang="es">Respuesta correcta · </strong>'}<strong>${letter(q.answer)}.</strong> ${esc(q.options[q.answer])}</p>
  ${source(q)}</div>${reason(q)}`
  }
  function marker(q) {
    return button(
      ico('pin', pin(q)),
      'mark:' + q.id,
      'icon' + (pin(q) ? ' selected' : ''),
      `aria-label="${pin(q) ? 'Quitar marca' : 'Guardar pregunta'}" aria-pressed="${!!pin(q)}"`
    )
  }
  function question() {
    const r = db.run,
      q = Q[r.list[r.i]],
      v = r.answers[r.i],
      done = v !== undefined && !r.exam
    const back = button(
      ico('back') + 'Inicio',
      'pause',
      focusMode ? 'light' : 'light only-m',
      'aria-label="Inicio" title="Volver al inicio (se guarda tu progreso)"'
    )
    const left = back + (focusMode ? '' : `<span class="quiz-lbl only-d">${esc(r.label)}</span>`)
    return `<main class="quiz${focusMode ? ' focused' : ''}"><header><div class="q-left">${left}</div><b>${r.i + 1} / ${r.list.length}</b><div class="tools">${focusButton()}${themeButton(focusMode ? '' : 'only-m')}${marker(q)}</div></header>
 ${
   r.list.length > 30
     ? `<div class="bar long-run" aria-hidden="true"><i style="width:${(100 * (r.i + 1)) / r.list.length}%"></i></div>`
     : `<div class="bar" aria-hidden="true">${r.list
         .map((n, i) => {
           const response = r.answers[i]
           const state =
             response == null
               ? ''
               : response === -1
                 ? 'blank'
                 : r.exam
                   ? 'past'
                   : response === Q[n].answer
                     ? 'hit'
                     : 'miss'
           return `<i class="${state}${i === r.i ? ' here' : ''}"></i>`
         })
         .join('')}</div>`
 }
 <small class="q-meta">${esc(q.section)} · #${q.id}</small><h1 lang="ca">${esc(q.question)}</h1>
 <div class="options">${q.options.map((o, i) => button(`<span>${letter(i)}</span><b lang="ca">${esc(o)}</b>${done && q.answer === i ? ico('yes') : done && v === i ? ico('close') : ''}`, 'answer:' + i, done ? (i === q.answer ? 'correct' : i === v ? 'incorrect' : 'dim') : v === i ? 'picked' : '', done ? 'disabled' : `aria-pressed="${v === i}"`)).join('')}</div>
 <small class="q-meta">TestQuestions.pdf · p. ${q.page} · ${r.exam ? 'Simulacro' : 'Práctica'}</small>
 ${done ? `<div id="feedback" aria-live="polite">${solution(q, v)}</div>` : ''}
 <div class="foot">${r.exam && r.i > 0 ? button('Anterior', 'prev', 'light') : ''}${!done ? button(v === -1 ? 'En blanco' : 'Dejar en blanco', 'answer:-1', v === -1 ? 'picked light' : 'light', `title="Dejar en blanco (tecla 0)" aria-pressed="${v === -1}"`) : ''}
 ${done || r.exam ? button(r.i + 1 === r.list.length ? (r.exam ? 'Corregir' : 'Ver resultado') : 'Siguiente', 'next', 'primary', v == null ? 'disabled' : '') : ''}</div></main>`
  }
  const misses = (r) => r.list.filter((n, i) => Q[n].answer !== r.answers[i]).map((n) => Q[n])
  function end() {
    const r = db.run
    if (r.exam) r.list.forEach((q, i) => log(r, q, r.answers[i]))
    db.last = r
    db.run = null
    view = 'result'
    save()
    render()
  }
  function correction(q, v) {
    const ok = v === q.answer
    const options = q.options
      .map((o, j) => {
        const right = j === q.answer,
          chosen = j === v
        const label = right ? (chosen ? 'Tu respuesta · Correcta' : 'Correcta') : chosen ? 'Tu respuesta' : ''
        return `<p class="recap-choice ${right ? 'hit' : chosen ? 'miss' : ''}"><b>${letter(j)}.</b>
    <span>${label ? `<small>${label}</small>` : ''}<span lang="ca">${esc(o)}</span></span>
    ${right ? ico('yes') : chosen ? ico('close') : ''}</p>`
      })
      .join('')
    return `<details data-q="${q.id}" ${ok ? 'class="solved"' : 'open'}>
  <summary><small class="${ok ? 'hit' : 'miss'}">#${q.id} · ${ok ? 'Acierto' : v === -1 ? 'En blanco' : 'Error'} · p. ${q.page}</small>
  <span lang="ca">${esc(q.question)}</span></summary>
  ${options}${source(q)}${reason(q)}
  ${button(pin(q) ? 'Quitar marca' : 'Guardar para repasar', 'mark:' + q.id, 'light')}</details>`
  }
  function recap() {
    const r = db.last
    if (!r) return summary()
    const n = r.list.length,
      missed = misses(r).length,
      ok = n - missed,
      blank = r.answers.filter((v) => v === -1).length
    const score = ((10 * ok) / n).toLocaleString('es-ES', { maximumFractionDigits: 2 })
    const again = missed ? 'light' : 'primary'
    const next = r.exam
      ? button('Otro simulacro (' + n + ')', 'mock:' + n, again)
      : validPlan(r.plan)
        ? button('Otra tanda a medida', 'edit-plan', again, 'aria-haspopup="dialog"')
        : r.chapter
          ? button('Otra tanda de ' + topics[r.chapter], 'chapter:' + r.chapter, again)
          : button('Otra tanda de 5', 'daily', again)
    const retry =
      blank === 0
        ? 'Repetir fallos'
        : blank === missed
          ? 'Repetir preguntas en blanco'
          : 'Repetir fallos y blancos'
    return `<section class="summary"><small>${esc(r.label)} · ${shortDate(day(r.started))}</small>
  <h1>${ok} / ${n} ${ok === 1 ? 'acierto' : 'aciertos'}</h1>
  <div class="bar${n > 30 ? ' many' : ''}" aria-hidden="true">${r.list.map((k, i) => `<i class="${r.answers[i] === -1 ? 'blank' : r.answers[i] === Q[k].answer ? 'hit' : 'miss'}"></i>`).join('')}</div>
  <p>${countText(missed - blank, 'error', 'errores')} · ${blank} en blanco${n === 10 ? '' : ' · ' + score + '/10'}</p>
  <div class="result-actions">
    ${missed ? button(ico('loop') + retry + ' (' + missed + ')', 'redo', 'primary') : ''}
    ${next}${button('Volver a hoy', 'nav:home', 'light')}
  </div>
  <div class="subhead"><h2>Corrección</h2>${missed && ok ? button('Solo fallos y blancos', 'mistakes', 'toggle-errors', 'aria-pressed="false"') : ''}</div>
  ${r.list.map((k, i) => correction(Q[k], r.answers[i])).join('')}</section>`
  }
  function log(r, q, v) {
    db.log.push({ id: r.id + '-' + q, q, v, t: Date.now(), run: r.id, exam: r.exam })
  }
  // Navegación y eventos
  function render(keep = false, direction = '') {
    if (view !== 'quiz' || !db.run) refreshProgress()
    const y = scrollY,
      quiz = view === 'quiz' && !!db.run,
      r = db.run
    if (view === 'quiz' && !r) view = 'home'
    const action = keep && document.activeElement?.dataset.a
    const opened = keep ? [...root.querySelectorAll('details[open][data-q]')].map((d) => d.dataset.q) : []
    const msg = (!safe ? 'El navegador no permite guardar el progreso. Exporta tus intentos. ' : '') + notice
    const headerHtml = `<header class="top${quiz ? ' quiz-top' : ''}"><div class="identity">${title()}${themeButton()}</div>${nav()}</header>`
    root.innerHTML =
      (msg ? `<p class="notice" role="status">${esc(msg)}</p>` : '') +
      (quiz
        ? (!focusMode ? headerHtml : '') + question() + (!focusMode ? footer(' quiz-foot') : '')
        : `${headerHtml}<main class="${view === 'home' ? 'wide' : view === 'stats' ? 'progress' : ''}">
 ${r && view !== 'home' ? `<div class="resume"><div><b>${esc(r.label)} en pausa</b><small>Pregunta ${r.i + 1} de ${r.list.length}</small></div>${button('Continuar', 'resume', 'primary')}${button(ico('close'), 'cancel', 'icon', 'aria-label="Cerrar tanda"')}</div>` : ''}
 ${{ home: summary, errors: reviews, stats: stats, exam: examPage, result: recap }[view]()}</main>${footer()}`)
    if (opened.length)
      opened.forEach((q) => root.querySelector(`details[data-q="${q}"]`)?.setAttribute('open', ''))
    const mainNode = root.querySelector('main,.quiz')
    mainNode.id = 'contenido'
    mainNode.tabIndex = -1
    if (!quiz || !focusMode)
      root.insertAdjacentHTML('afterbegin', '<a class="skip" href="#contenido">Saltar al contenido</a>')
    if (direction) mainNode.classList.add(direction)
    if (action)
      [...root.querySelectorAll('button[data-a]')]
        .find((el) => el.dataset.a === action && el.offsetWidth)
        ?.focus({ preventScroll: true })
    if (!keep || document.activeElement === document.body) mainNode.focus({ preventScroll: true })
    notice = ''
    window.scrollTo(0, keep ? y : 0)
  }

  function navigate(destination) {
    if (destination !== 'errors') query = ''
    view = destination
    render()
  }
  function toggleTheme(btn) {
    dark = !dark
    paintTheme()
    try {
      localStorage.setItem(themeKey, dark ? 'dark' : 'light')
    } catch {}
    const idx = [...root.querySelectorAll('.theme')].indexOf(btn)
    root
      .querySelectorAll('.theme')
      .forEach((el) => (el.outerHTML = themeButton(el.classList.contains('only-m') ? 'only-m' : '')))
    root.querySelectorAll('.theme')[Math.max(0, idx)]?.focus({ preventScroll: true })
  }
  function toggleFocus() {
    focusMode = !focusMode
    try {
      localStorage.setItem(focusKey, focusMode ? '1' : '0')
    } catch {}
    // render conserva la acción enfocada. El atajo Z nunca debe robarle Enter a Siguiente.
    render(true)
  }
  function setMockSize(k) {
    qty = k
    root.querySelectorAll('[data-a^="qty:"]').forEach((el) => {
      const selected = el.dataset.a === 'qty:' + k
      el.classList.toggle('on', selected)
      el.setAttribute('aria-pressed', String(selected))
    })
    root.querySelector('[data-a="mock"]').textContent = 'Empezar ' + qty + ' preguntas'
  }
  function togglePin(k, btn) {
    db.pins[k] = { on: !pin(Q[k]), t: Date.now() }
    save()
    if (view === 'quiz') {
      btn.outerHTML = marker(Q[k])
      root.querySelector(`[data-a="mark:${k}"]`).focus({ preventScroll: true })
      if (!safe) render(true)
      return
    }
    if (view === 'errors' || !safe) return render(true)
    btn.textContent = pin(Q[k]) ? 'Quitar marca' : 'Guardar para repasar'
    return
  }
  function answer(k) {
    const r = db.run
    if (!r) return
    const q = r.list[r.i]
    if (!validChoice(q, k) || (!r.exam && r.answers[r.i] != null)) return
    r.answers[r.i] = k
    if (!r.exam) log(r, q, k)
    save()
    render(true)
    root.querySelector('[data-a="next"]')?.focus({ preventScroll: true })
    const f = document.getElementById('feedback')
    if (f) {
      f.classList.add('revealed')
      if (f.getBoundingClientRect().top > innerHeight - 210) f.scrollIntoView({ block: 'start' })
    }
    return
  }
  function move(step) {
    const r = db.run
    if (!r) return
    if (step === -1 && (!r.exam || r.i === 0)) return
    if (step === 1) {
      if (r.answers[r.i] == null) return
      if (r.i === r.list.length - 1) return end()
    }
    r.i += step
    save()
    render(false, step === 1 ? 'forward' : 'backward')
  }
  function showTransferStatus(message) {
    const status = root.querySelector('.transfer-status')
    if (!status) return
    status.textContent = message
    status.scrollIntoView({ block: 'nearest' })
  }
  function exportProgress() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, log: db.log, pins: db.pins })], { type: 'application/json' })
    )
    const el = document.createElement('a')
    el.href = url
    el.download = 'tandas-dbd-' + Date.now() + '.json'
    el.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    showTransferStatus('Descarga de la copia iniciada.')
  }
  const actions = {
    theme: (_, btn) => toggleTheme(btn),
    focus: toggleFocus,
    nav: navigate,
    daily: () => begin({ pool: main, label: 'Tanda rápida' }),
    customize: () => customize(),
    chapter: (value) => customize(Number(value)),
    'edit-plan': () => customize(null, db.last.plan),
    single: (value) => begin({ pool: [Q[value]] }),
    mock(value) {
      const count = Number(value) || qty
      begin({ pool: main, count, label: 'Simulacro', exam: true })
      if (view === 'quiz') qty = count
    },
    qty: (value) => setMockSize(Number(value)),
    clear() {
      const input = root.querySelector('#find')
      input.value = ''
      updateSearch('')
      input.focus()
    },
    mistakes(_, btn) {
      const only = btn.closest('.summary').classList.toggle('errors-only')
      btn.setAttribute('aria-pressed', String(only))
      btn.textContent = only ? 'Ver todas' : 'Solo fallos y blancos'
    },
    last: () => navigate('result'),
    redo() {
      const pool = misses(db.last)
      begin({ pool, count: pool.length, label: 'Repaso de fallos', random: true })
    },
    retry: () => begin({ pool: items() }),
    filter(value) {
      query = ''
      filter = value
      navigate('errors')
    },
    pause: () => navigate('home'),
    resume: () => navigate('quiz'),
    cancel() {
      if (!confirm('¿Cerrar la tanda? Se conservan las respuestas ya corregidas.')) return
      db.run = null
      save()
      render()
    },
    mark: (value, btn) => togglePin(Number(value), btn),
    answer: (value) => answer(Number(value)),
    prev: () => move(-1),
    next: () => move(1),
    export: exportProgress,
    import: () => document.getElementById('import').click()
  }
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-a]')
    if (!btn || btn.disabled) return
    const [action, value] = btn.dataset.a.split(':')
    if (Object.hasOwn(actions, action)) actions[action](value, btn)
  })

  document.getElementById('import').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      if (file.size > 5e6) throw Error()
      const obj = JSON.parse(await file.text())
      if (
        obj.version !== 1 ||
        !Array.isArray(obj.log) ||
        !obj.pins ||
        Array.isArray(obj.pins) ||
        typeof obj.pins !== 'object'
      )
        throw Error()

      const events = new Map(db.log.map((a) => [a.id, a]))
      for (const a of obj.log) {
        if (!validEvent(a)) throw Error()
        if (!events.has(a.id))
          events.set(a.id, { id: a.id, q: a.q, t: a.t, v: a.v, run: a.run, exam: a.exam })
      }
      const pins = { ...db.pins }
      for (const [k, item] of Object.entries(obj.pins)) {
        if (!validPin(k, item)) throw Error()
        if (!pins[k] || pins[k].t < item.t) pins[k] = { on: item.on, t: item.t }
      }
      notice = `Intentos añadidos: ${events.size - db.log.length}.`
      db.pins = pins
      db.log = [...events.values()].sort((a, b) => a.t - b.t)
      save()
    } catch {
      notice = 'No se ha podido leer esta copia. Usa un archivo exportado desde Tandas.'
    }
    e.target.value = ''
    const message = notice
    notice = ''
    render(true)
    showTransferStatus(message)
  }
  function shortcut(pressed, target) {
    if (/^[a-g]$/.test(pressed)) return 'answer:' + (pressed.charCodeAt(0) - 97)
    if (/^[0-7]$/.test(pressed)) return 'answer:' + (Number(pressed) - 1)
    if (pressed === 'enter' && !target.closest('button,summary,a')) return 'next'
    return { escape: 'pause', z: 'focus', arrowleft: 'prev', arrowright: 'next' }[pressed]
  }
  document.addEventListener('keydown', (e) => {
    if (view !== 'quiz' || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    if (e.repeat) {
      if (e.key === 'Enter') e.preventDefault()
      return
    }
    const action = shortcut(e.key.toLowerCase(), e.target)
    if (!action) return
    const el = root.querySelector(`[data-a="${action}"]`)
    if (el && !el.disabled) {
      e.preventDefault()
      el.click()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && current !== day(Date.now()) && !document.querySelector('.builder[open]'))
      render(true)
  })
  render()
}
