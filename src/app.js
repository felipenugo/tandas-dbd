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
  } catch {
    /* storage unavailable */
  }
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
    const name = focusMode ? 'Salir del modo Focus' : 'Activar modo Focus sin distracciones'
    const svg = `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/><circle cx="12" cy="12" r="${focusMode ? 3.2 : 3.5}"${focusMode ? ' fill="currentColor"' : ''}/></svg>`
    return button(
      svg + '<span class="focus-lbl">Focus</span>',
      'focus',
      'focus-btn' + (focusMode ? ' on' : ''),
      'aria-label="' +
        name +
        '" title="' +
        name +
        '" aria-pressed="' +
        focusMode +
        '" aria-keyshortcuts="Z"'
    )
  }
  // Banco y catálogo de temas (preparado para 0–12).
  const Q = Object.fromEntries(data.map((q) => [q.id, q]))
  const topics = {
    0: 'Introducción',
    1: 'Traducción relacional I',
    2: 'Traducción relacional II',
    3: 'Normalización',
    4: 'DW y OLAP',
    5: 'NoSQL',
    6: 'Vistas materializadas',
    7: 'Diseño físico',
    8: 'Fases de optimización',
    9: 'Selección, orden y proyección',
    10: 'Costes de join',
    11: 'Parámetros y tuning',
    12: 'Transacciones'
  }
  const availableChapters = [...new Set(data.map((q) => q.chapter))].sort((a, b) => a - b)
  const hasP1 = availableChapters.some((k) => k < 6)
  const scopeKey = 'tandas.scope'
  const qtyKey = 'tandas.qty'
  const GUIDE_DEFAULTS = {
    p1: [0, 1, 2, 3, 4, 5, 6],
    p2: [7, 8, 9, 10, 11, 12]
  }
  const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])
  const validChapterList = (arr) =>
    Array.isArray(arr)
      ? [...new Set(arr.filter((n) => Number.isInteger(n) && n >= 0 && n <= 12))].sort(
          (a, b) => a - b
        )
      : null
  let scope = {
    mode: 'all',
    p1: GUIDE_DEFAULTS.p1.slice(),
    p2: GUIDE_DEFAULTS.p2.slice(),
    custom: availableChapters.slice()
  }
  function chaptersForMode(mode, s = scope) {
    if (mode === 'all') return availableChapters.slice()
    const picked = mode === 'p1' ? s.p1 : mode === 'p2' ? s.p2 : s.custom
    return availableChapters.filter((k) => picked.includes(k))
  }
  function loadScope() {
    scope = {
      mode: 'all',
      p1: GUIDE_DEFAULTS.p1.slice(),
      p2: GUIDE_DEFAULTS.p2.slice(),
      custom: availableChapters.slice()
    }
    try {
      const rawScope = JSON.parse(localStorage.getItem(scopeKey))
      if (rawScope && typeof rawScope === 'object' && !Array.isArray(rawScope)) {
        const p1 = validChapterList(rawScope.p1)
        const p2 = validChapterList(rawScope.p2)
        const custom = validChapterList(rawScope.custom)
        if (p1) scope.p1 = p1
        if (p2) scope.p2 = p2
        if (custom) scope.custom = custom
        if (['all', 'p1', 'p2', 'custom'].includes(rawScope.mode)) {
          const allowed = rawScope.mode !== 'p1' || hasP1
          scope.mode =
            allowed && chaptersForMode(rawScope.mode, scope).length ? rawScope.mode : 'all'
        }
      }
    } catch {
      /* storage unavailable */
    }
  }
  loadScope()
  function saveScope() {
    try {
      localStorage.setItem(scopeKey, JSON.stringify(scope))
    } catch {
      /* storage unavailable */
    }
  }
  function activeChapters() {
    const list = chaptersForMode(scope.mode)
    return list.length ? list : availableChapters.slice()
  }
  const activePool = () => {
    const set = new Set(activeChapters())
    return data.filter((q) => set.has(q.chapter))
  }
  const dailyGoal = () => Math.min(30, activePool().length)
  function chapterRangeLabel(list) {
    if (!list.length) return 'sin temas'
    if (list.length === 1) return `tema ${list[0]}`
    const ranges = []
    let start = list[0],
      prev = list[0]
    for (let i = 1; i <= list.length; i++) {
      const cur = list[i]
      if (cur === prev + 1) {
        prev = cur
      } else {
        ranges.push(start === prev ? String(start) : `${start}–${prev}`)
        start = prev = cur
      }
    }
    return 'temas ' + ranges.join(', ')
  }
  function compactRange(list) {
    return chapterRangeLabel(list).replace(/^temas?\s+/, '')
  }
  function scopeSummary() {
    const list = activeChapters()
    const names = {
      all: 'Todo el temario',
      p1: 'Parcial 1',
      p2: 'Parcial 2',
      custom: 'Personalizado'
    }
    const shorts = {
      all: 'Todo',
      p1: 'Parcial 1',
      p2: 'Parcial 2',
      custom: 'Personalizado'
    }
    return {
      mode: scope.mode,
      name: names[scope.mode],
      short: shorts[scope.mode],
      range: compactRange(list),
      rangeText: chapterRangeLabel(list),
      isPartial: scope.mode !== 'all'
    }
  }
  function settingsButton() {
    const info = scopeSummary()
    const name = `Configuración de temario (${info.short} · ${info.range})`
    const gear =
      '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09c-.658.003-1.25.396-1.51 1Z"/></svg>'
    const dot = info.isPartial ? '<i class="scope-dot" aria-hidden="true"></i>' : ''
    return button(
      gear + dot,
      'settings',
      'icon settings-btn' + (info.isPartial ? ' filtered' : ''),
      `aria-label="${name}" title="${name}" aria-haspopup="dialog"`
    )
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
    new Date(d * 86400000).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC'
    })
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
  try {
    const savedQty = Number(sessionStorage.getItem(qtyKey))
    if ([10, 15, 20, 30].includes(savedQty)) qty = savedQty
  } catch {
    /* storage unavailable */
  }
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
    if (!sections.has(code))
      sections.set(code, { code, chapter: q.chapter, title: q.section, count: 0 })
    sections.get(code).count++
  }
  const chapterQuestions = new Map(
    availableChapters.map((k) => [k, data.filter((q) => q.chapter === k)])
  )
  const chapters = availableChapters.map((k) => ({
    k,
    parts: [...sections.values()].filter((s) => s.chapter === k)
  }))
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
   <span class="topic-num">${k}</span><span class="grow">${topics[k]}<small class='selection' hidden></small></span>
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
  function builderMarkup(visibleChapters, p2Subset) {
    const showP2Btn = p2Subset.length > 0 && p2Subset.length < visibleChapters.length
    return `<div class="builder-head">
  <h2 id="builder-title">Personalizar tanda</h2>${button(ico('close'), 'close', 'icon', 'aria-label="Cerrar" autofocus')}
 </div>
 <div class="bulk">${showP2Btn ? button(`Parcial 2 (${compactRange(p2Subset)})`, 'core', '', `aria-label="Seleccionar solo los temas de Parcial 2: ${compactRange(p2Subset)}"`) : ''}${button('Todos', 'all', '', 'aria-label="Seleccionar todos los temas visibles"') + button('Limpiar', 'reset')}</div>
 <div class="pick-scroll" role="group" aria-label="Temas y subtemas">${visibleChapters.map(chapterRow).join('')}</div>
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
    if (bounds.bottom > area.bottom || bounds.top < area.top)
      list.scrollTop += bounds.top - area.top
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
    const activeSet = new Set(activeChapters())
    if (chapter != null) activeSet.add(chapter)
    const visibleChapters = chapters.filter((g) => activeSet.has(g.k))
    const visibleKeys = visibleChapters.map((g) => g.k)
    const visibleCodes = new Set(visibleChapters.flatMap((g) => g.parts.map((s) => s.code)))
    const p2Subset = visibleKeys.filter((k) => scope.p2.includes(k))
    const preset = chapter
      ? chapters.find((g) => g.k === chapter).parts.map((s) => s.code)
      : validPlan(previous)
        ? previous.codes.filter((c) => visibleCodes.has(c))
        : []
    let size = !chapter && validPlan(previous) ? previous.size : 5
    const dialog = document.createElement('dialog')
    dialog.className = 'builder'
    dialog.setAttribute('aria-labelledby', 'builder-title')
    dialog.innerHTML = builderMarkup(visibleChapters, p2Subset)
    document.body.append(dialog)
    const find = (s) => dialog.querySelector(s)
    const inputs = [...dialog.querySelectorAll('[data-part]')]
    const rows = visibleChapters.map(({ k }) => ({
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
    const visibleTotal = rows.reduce((sum, g) => sum + g.total, 0)
    const p2Set = new Set(p2Subset)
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
      if (core)
        core.setAttribute(
          'aria-pressed',
          String(
            rows.every((g) =>
              p2Set.has(g.k) ? g.whole.checked : !g.whole.checked && !g.whole.indeterminate
            )
          )
        )
      all.setAttribute('aria-pressed', String(total === visibleTotal))
      reset.disabled = !total && !entry.value
      updateSize()
    }
    function selectBulk(action) {
      for (const el of inputs)
        el.checked = action === 'all' || (action === 'core' && p2Set.has(Number(el.dataset.part)))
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
  // Configuración de temario (Todo / Parcial 1 / Parcial 2 / Personalizado)
  function openSettings() {
    const draft = {
      mode: scope.mode,
      p1: scope.p1.slice(),
      p2: scope.p2.slice(),
      custom: scope.custom.slice()
    }
    let editingDefault = false
    const dialog = document.createElement('dialog')
    dialog.className = 'builder settings-dialog'
    dialog.setAttribute('aria-labelledby', 'settings-title')
    document.body.append(dialog)

    function modeMeta(mode) {
      const avail = chaptersForMode(mode, draft)
      const qCount = avail.reduce((sum, k) => sum + chapterQuestions.get(k).length, 0)
      if (mode === 'all') {
        return {
          title: 'Todo',
          sub: `${compactRange(availableChapters)} · ${data.length} preg.`,
          edited: false
        }
      }
      if (mode === 'p1' || mode === 'p2') {
        return {
          title: mode === 'p1' ? 'Parcial 1' : 'Parcial 2',
          sub: avail.length ? `${compactRange(avail)} · ${qCount} preg.` : 'Sin temas cargados',
          edited: !sameList(draft[mode], GUIDE_DEFAULTS[mode])
        }
      }
      return {
        title: 'Personalizado',
        sub: avail.length ? `${compactRange(avail)} · ${qCount} preg.` : 'Elige temas',
        edited: false
      }
    }

    function chapterChecklist(targetKey) {
      const selected = new Set(draft[targetKey])
      return `<div class="scope-list" role="group" aria-label="Temas incluidos">${availableChapters
        .map(
          (k) => `<label class="scope-item">
            <input type="checkbox" data-scope-ch="${k}" data-scope-target="${targetKey}" ${selected.has(k) ? 'checked' : ''}>
            <span class="topic-num">${String(k).padStart(2, '0')}</span>
            <span class="grow">${esc(topics[k])}</span>
            <span class="part-n">${chapterQuestions.get(k).length}</span>
          </label>`
        )
        .join('')}</div>`
    }

    function renderSettings() {
      const modes = hasP1 ? ['all', 'p1', 'p2', 'custom'] : ['all', 'p2', 'custom']
      const gridClass = modes.length === 3 ? 'scope-grid cols-3' : 'scope-grid'
      const cards = modes
        .map((m) => {
          const meta = modeMeta(m)
          const active = draft.mode === m
          return `<button type="button" role="radio" aria-checked="${active}" class="scope-card${active ? ' on' : ''}" data-s="mode:${m}">
            <b>${meta.title}${meta.edited ? '<span class="scope-badge">Editado</span>' : ''}</b>
            <small>${meta.sub}</small>
          </button>`
        })
        .join('')

      const avail = chaptersForMode(draft.mode, draft)
      const qCount = avail.reduce((sum, k) => sum + chapterQuestions.get(k).length, 0)
      let panel
      if (draft.mode === 'all') {
        panel = `<p class="scope-summary-text">Todos los temas activos. Cambiar de filtro conserva tu progreso.</p>`
      } else if (draft.mode === 'p1' || draft.mode === 'p2') {
        const keyName = draft.mode
        const label = keyName === 'p1' ? 'Parcial 1' : 'Parcial 2'
        const isEdited = !sameList(draft[keyName], GUIDE_DEFAULTS[keyName])
        panel = `<div class="scope-panel">
          <div class="scope-panel-head">
            <b>${label}: ${avail.length ? chapterRangeLabel(avail) : 'sin temas disponibles'}</b>
            <button type="button" class="scope-link" data-s="toggle-edit" aria-expanded="${editingDefault}">${editingDefault ? 'Ocultar edición' : 'Editar por defecto'}</button>
          </div>
          ${
            editingDefault
              ? `${chapterChecklist(keyName)}
                 <div class="scope-panel-foot">
                   <small>Adapta los temas si cambia la guía.</small>
                   ${isEdited ? `<button type="button" class="scope-link" data-s="reset-default:${keyName}">Restaurar guía oficial</button>` : ''}
                 </div>`
              : ''
          }
        </div>`
      } else {
        const allSelected = availableChapters.every((k) => draft.custom.includes(k))
        panel = `<div class="scope-panel">
          <div class="scope-panel-head">
            <b>Temas visibles</b>
            <button type="button" class="scope-link" data-s="${allSelected ? 'custom-clear' : 'custom-all'}">${allSelected ? 'Limpiar' : 'Todos'}</button>
          </div>
          ${chapterChecklist('custom')}
        </div>`
      }

      const invalid = !avail.length
      dialog.innerHTML = `<div class="builder-head">
          <h2 id="settings-title">Configuración de temario</h2>${button(ico('close'), 's-close', 'icon', 'aria-label="Cerrar" autofocus')}
        </div>
        <div class="pick-scroll settings-scroll">
          <div class="${gridClass}" role="radiogroup" aria-label="Modo de temario">${cards}</div>
          ${panel}
        </div>
        <div class="builder-foot">
          <div class="subhead"><b>Activos</b><span role="status" class="${invalid ? 'scope-err' : ''}">${invalid ? 'Elige al menos 1 tema disponible' : `${countText(avail.length, 'tema')} · ${countText(qCount, 'pregunta')}`}</span></div>
          <button type="button" class="primary" data-s="apply" ${invalid ? 'disabled' : ''}>Aplicar temario</button>
        </div>`
    }

    dialog.addEventListener('change', (e) => {
      const el = e.target
      if (!el.dataset.scopeCh) return
      const k = Number(el.dataset.scopeCh)
      const target = el.dataset.scopeTarget
      const set = new Set(draft[target])
      if (el.checked) set.add(k)
      else set.delete(k)
      draft[target] = [...set].sort((a, b) => a - b)
      renderSettings()
      dialog
        .querySelector(`[data-scope-ch="${k}"][data-scope-target="${target}"]`)
        ?.focus({ preventScroll: true })
    })
    dialog.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
      const radio = e.target.closest('.scope-grid [role="radio"]')
      if (!radio) return
      const radios = [...dialog.querySelectorAll('.scope-grid [role="radio"]')]
      const idx = radios.indexOf(radio)
      if (idx === -1) return
      e.preventDefault()
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
      const next = radios[(idx + step + radios.length) % radios.length]
      const val = next.dataset.s.split(':')[1]
      draft.mode = val
      editingDefault = false
      renderSettings()
      dialog.querySelector(`[data-s="mode:${val}"]`)?.focus({ preventScroll: true })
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
      if (btn.dataset.a === 's-close') return dialog.close()
      const spec = btn.dataset.s
      if (!spec) return
      const [action, val] = spec.split(':')
      if (action === 'mode') {
        draft.mode = val
        editingDefault = false
        renderSettings()
        dialog.querySelector(`[data-s="mode:${val}"]`)?.focus({ preventScroll: true })
      } else if (action === 'toggle-edit') {
        editingDefault = !editingDefault
        renderSettings()
        dialog.querySelector('[data-s="toggle-edit"]')?.focus({ preventScroll: true })
      } else if (action === 'reset-default') {
        draft[val] = GUIDE_DEFAULTS[val].slice()
        renderSettings()
      } else if (action === 'custom-all') {
        draft.custom = availableChapters.slice()
        renderSettings()
        dialog.querySelector('[data-s="custom-clear"]')?.focus({ preventScroll: true })
      } else if (action === 'custom-clear') {
        draft.custom = []
        renderSettings()
        dialog.querySelector('[data-s="custom-all"]')?.focus({ preventScroll: true })
      } else if (action === 'apply') {
        scope = {
          mode: draft.mode,
          p1: draft.p1.slice(),
          p2: draft.p2.slice(),
          custom: draft.custom.slice()
        }
        saveScope()
        dialog.close()
        render()
      }
    })
    dialog.addEventListener('close', () => dialog.remove(), { once: true })
    renderSettings()
    dialog.showModal()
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
  const validPin = (k, p) =>
    /^\d{3}$/.test(k) && Q[k] && p && typeof p.on === 'boolean' && validTime(p.t)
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
  function loadDbFromStorage() {
    db.log = []
    db.pins = {}
    db.run = null
    delete db.last
    delete db.plan
    let msg = ''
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
          msg = 'Se ha recuperado el progreso válido. Algunos datos estaban dañados.'
      }
    } catch {
      msg = 'No se ha podido leer el progreso local. Puedes importar una copia en Progreso.'
    }
    return msg
  }
  notice = loadDbFromStorage()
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
    indexedCount = 0,
    indexedScopeKey = ''
  function refreshProgress() {
    const scopeKeyNow = activeChapters().join(',')
    if (
      indexedLog === db.log &&
      indexedCount === db.log.length &&
      indexedScopeKey === scopeKeyNow &&
      current === day(Date.now())
    )
      return
    indexedLog = db.log
    indexedCount = db.log.length
    indexedScopeKey = scopeKeyNow
    const activeSet = new Set(activeChapters())
    current = day(Date.now())
    map = {}
    daily = new Set()
    for (const q of data)
      map[q.id] = { n: 0, hits: 0, streak: 0, last: -1, due: 0, fail: false, first: null }
    for (const a of db.log) {
      const q = Q[a.q]
      if (!q) continue
      const s = map[a.q],
        d = day(a.t),
        ok = a.v === q.answer
      if (activeSet.has(q.chapter) && d === current) daily.add(q.id)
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
  function loadStage(count, goal = 30) {
    return count >= goal ? 'goal' : 'normal'
  }
  function stack(count, goal = 30) {
    const stage = loadStage(count, goal)
    const step = Math.max(1, goal) / 6
    const starPath = (cx, cy, r) => {
      const k = +(r * 0.31).toFixed(1)
      return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`
    }
    const palettes = {
      normal: ['#4a70b5', '#5f86ce', '#739ae2', '#86adef', '#a0c8ff', '#c6dfff'],
      goal: ['#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55']
    }
    const topCap = '#ffbf90'
    const yBase = 92
    const levels = palettes[stage]
      .map((c, i) => {
        const y = yBase - i * 12,
          lit = stage === 'goal' || count >= Math.ceil((i + 1) * step)
        const bodyFill = stage === 'normal' ? (lit ? '#ff8b55' : c) : c
        const topFill = stage === 'normal' ? (lit ? topCap : c) : i === 5 ? topCap : c
        const led2 = stage === 'goal' ? '#76e3bd' : lit ? '#fff' : '#142746'
        return `<g transform="translate(0 ${y})"><path d="M34 0v9a38 11.5 0 0 0 76 0V0" fill="${bodyFill}" stroke="#142746" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="72" cy="0" rx="38" ry="11.5" fill="${topFill}" stroke="#142746" stroke-width="1.5"/><circle cx="95.5" cy="13.2" r="1.9" fill="#142746"/><circle cx="102.2" cy="10.8" r="1.9" fill="${led2}"/></g>`
      })
      .join('')

    // Órbitas reales tipo Saturno: mitad trasera antes de los discos, mitad frontal después.
    let orbitBack = ''
    let orbitFront
    const primaryBack = 'M136 74A64 22 0 0 0 8 74'
    const primaryFront = 'M8 74A64 22 0 0 0 136 74'

    if (stage === 'normal') {
      orbitFront = `<g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="4" stroke-linecap="round" opacity="0.38"/><path d="${primaryFront}" fill="none" stroke="#f1faf9" stroke-width="1.8" stroke-linecap="round"/><circle cx="116" cy="90" r="4.2" fill="#ff9562" stroke="#142746" stroke-width="1.1"/></g>`
    } else {
      orbitBack = `<g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ffe5c4" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/></g>`
      orbitFront = `<g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="4.4" stroke-linecap="round" opacity="0.4"/><path d="${primaryFront}" fill="none" stroke="#ffe5c4" stroke-width="2.1" stroke-linecap="round"/><circle class="stack-node" cx="116" cy="90" r="4.3" fill="#ff9562" stroke="#142746" stroke-width="1.1"/></g>`
    }

    const stars = `<path class="stack-spark" d="${starPath(120, 16, 9)}${starPath(17, 56, 6)}" fill="#ff9562"/>`

    return `<svg class="stack stack--${stage}" aria-hidden="true" viewBox="0 0 144 124">${orbitBack}${levels}${orbitFront}${stars}</svg>`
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
      `${brandMark} Tandas <span>DBD</span>`,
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
        button(
          ico(i) + l,
          'nav:' + k,
          view === k ? 'active' : '',
          view === k ? 'aria-current="page"' : ''
        )
      )
      .join('')}</nav>`
  // Todas las entradas a una tanda pasan por la misma comprobación de pausa.
  function canReplaceRun() {
    return (
      !db.run ||
      confirm('Hay una tanda en pausa. ¿Sustituirla? Se conservarán los intentos corregidos.')
    )
  }
  function begin(
    { pool, count = 5, label = 'Repaso', exam = false, random = false, plan = null },
    dialog = null
  ) {
    if (!pool.length || !canReplaceRun()) return
    dialog?.close()
    const chosen = exam || random ? mix(pool).slice(0, count) : queue(pool, count)
    db.run = {
      list: chosen.map((q) => q.id),
      i: 0,
      label,
      exam,
      answers: [],
      started: Date.now(),
      id: id()
    }
    if (plan) {
      db.plan = plan
      db.run.plan = plan
    }
    view = 'quiz'
    save()
    render()
  }
  // Inicio
  function scopePill() {
    const info = scopeSummary()
    return button(
      `${info.short} · ${info.range}`,
      'settings',
      'scope-pill' + (info.isPartial ? ' filtered' : ''),
      `aria-haspopup="dialog" aria-label="Cambiar temario activo (${info.name}, ${info.rangeText})"`
    )
  }
  function topicList() {
    const active = activeChapters()
    const info = scopeSummary()
    return (
      `<div class="subhead"><h2>Temas y subtemas</h2>${info.isPartial ? scopePill() : '<span>Vistas / total</span>'}</div>` +
      active
        .map((k) => {
          const all = chapterQuestions.get(k),
            v = all.filter(seen).length
          return button(
            `<span class="code">${String(k).padStart(2, '0')}</span><span class="grow">${topics[k]}<span class="track"><i style="width:${(100 * v) / all.length}%"></i></span></span><span class="num">${v} / ${all.length}</span>`,
            'chapter:' + k,
            'line',
            'aria-haspopup="dialog" aria-description="Preguntas vistas de este tema. Personalizar tanda."'
          )
        })
        .join('')
    )
  }
  function summary() {
    const pool = activePool(),
      active = activeChapters(),
      goal = dailyGoal(),
      ids = [...daily],
      count = ids.length,
      h = ids.filter((k) => !map[k].fail).length,
      left = pool.filter((q) => !seen(q)).length,
      stage = loadStage(count, goal)
    const groupsCount = Math.ceil(goal / 5)
    const dots = Array.from({ length: groupsCount }, (_, i) => {
      const cells = Math.min(5, goal - i * 5)
      return `<span>${Array.from({ length: cells }, (_cell, j) => {
        const r = ids[i * 5 + j]
        return `<i class="${r ? (map[r].fail ? 'miss' : 'ok') : ''}"></i>`
      }).join('')}</span>`
    }).join('')
    const statusLine = !count
      ? `Meta diaria · ${chapterRangeLabel(active)}.`
      : `${countText(h, 'correcta')} · ${count - h} por corregir`
    return `<div class="grid"><section><div class="hero${stage !== 'normal' ? ' ' + stage : ''}"><div class="subhead"><b>Objetivo de hoy</b><time>${new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</time></div>
 <div class="meter"><h1>${count}<span> / ${goal}</span></h1>${stack(count, goal)}</div><div aria-hidden="true" class="dots">${dots}</div>
 <p>${statusLine}</p>
 ${button(ico('play', true) + (db.run ? `Continuar ${esc(db.run.label.toLowerCase())} (${db.run.i + 1}/${db.run.list.length})` : count >= goal ? 'Practicar 5 más' : 'Empezar 5 preguntas'), db.run ? 'resume' : 'daily', 'primary')}
 ${button(sliders + 'Personalizar tanda', 'customize', 'customize', 'aria-haspopup="dialog"')}
 ${db.run ? `<div class="hero-sub">${button('Descartar tanda en pausa', 'cancel', 'ghost')}</div>` : ''}</div>
 <div class="quick">${button(ico('loop') + `<span>Para hoy<small>${countText(pool.filter(due).length, 'repaso')}</small></span>`, 'filter:due')}${button(ico('pin') + `<span>Guardadas<small>${countText(pool.filter(pin).length, 'pregunta')}</small></span>`, 'filter:pins')}</div>
 <div class="note"><h2>${pool.length - left} de ${pool.length} vistas</h2><p>${left ? '15 nuevas al día; después fallos y repasos pendientes.' : 'Temario recorrido. Consigue dos simulacros perfectos y justifica cada duda.'}</p></div></section><section>${topicList()}</section></div>`
  }
  // Repaso y búsqueda
  const groups = { wrong: 'Fallos', due: 'Pendientes', pins: 'Guardadas', all: 'Historial' }
  const reviewFilters = { wrong, due, pins: pin, all: seen }
  const itemsOf = (f) => activePool().filter(reviewFilters[f])
  let query = ''
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
  const catalog = data.map((q) => [
    q,
    normalize(
      [topics[q.chapter], sectionNames[sectionCode(q)], q.section, q.question, ...q.options].join(
        ' '
      )
    )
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
 <input id="find" type="search" autocomplete="off" aria-label="Buscar en todo el banco por número, tema, subtema o texto" placeholder="Número, tema o subtema" value="${esc(query)}">
 ${button(ico('close'), 'clear', 'icon', 'aria-label="Borrar búsqueda"')}</div>
 <div id="review-list">${reviewList()}</div>`
  }
  // La insignia identifica la lista vacía. El texto y la fecha se leen también sin el SVG.
  function studyStamp(kind) {
    const symbol = {
      wrong: '<path d="M52 54l5 5 9-10" stroke-width="2.6" stroke-linecap="round"/>',
      due: '<path d="M59 46v8l5 3" stroke-width="2.6" stroke-linecap="round"/>',
      pins: '<path d="M54 47h10v15l-5-3-5 3z" stroke-width="2.4" stroke-linecap="round"/>',
      all: '<path d="M56 47.5l9 6.5-9 6.5z" stroke-width="2.4" stroke-linecap="round"/>',
      search:
        '<circle cx="57.5" cy="52.5" r="5" stroke-width="2.4"/><path d="M61.4 56.4l4.1 4.1" stroke-width="2.6" stroke-linecap="round"/>'
    }[kind]
    return `<svg class="study-stamp" viewBox="0 0 84 78" aria-hidden="true" fill="none">
      <g stroke="#142746" stroke-width="1.8" stroke-linejoin="round">
        <path d="M12 19v31a24 8 0 0 0 48 0V19" fill="#739ae2"/>
        <path d="M12 19v20a24 8 0 0 0 48 0V19" fill="#86adef"/>
        <path d="M12 19v10a24 8 0 0 0 48 0V19" fill="#a0c8ff"/>
        <ellipse cx="36" cy="19" rx="24" ry="8" fill="#c6dfff"/>
        <circle cx="59" cy="54" r="15" fill="#ff9562"/>
        ${symbol}
      </g>
      <path d="M68 1l2.4 6.6L77 10l-6.6 2.4L68 19l-2.4-6.6L59 10l6.6-2.4zM7 46l1.5 4.5L13 52l-4.5 1.5L7 58l-1.5-4.5L1 52l4.5-1.5z" fill="#ff8753"/>
    </svg>`
  }
  function emptyReview() {
    if (query.trim()) {
      const ids = data.map((q) => q.id)
      return `<section class="review-empty">${studyStamp('search')}<h2>Sin resultados</h2><p>Prueba un número (${Math.min(...ids)}–${Math.max(...ids)}) u otra palabra.</p>${button('Borrar búsqueda', 'clear', 'light')}</section>`
    }
    const pool = activePool()
    const seenInScope = pool.filter(seen)
    const next =
      filter === 'due' && seenInScope.length
        ? Math.min(...seenInScope.map((q) => map[q.id].due))
        : 0
    const [title, detail] = {
      wrong: ['Sin fallos pendientes', 'Errores y blancos aparecen aquí hasta que los aciertes.'],
      due: [
        'Todo al día',
        next
          ? `Próximo repaso el ${shortDate(next)} · ${countText(seenInScope.filter((q) => map[q.id].due === next).length, 'pregunta')}`
          : 'Practica hoy para programar tu primer repaso mañana.'
      ],
      pins: ['Sin guardadas', 'Marca preguntas durante una tanda para revisarlas aquí.'],
      all: ['Historial vacío', 'Aquí verás tus respuestas y explicaciones recientes.']
    }[filter]
    const start = db.run ? '' : button('Empezar 5 preguntas', 'daily', 'light')
    return `<section class="review-empty">${studyStamp(filter)}<h2>${title}</h2><p>${detail}</p>${start}</section>`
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
    return (
      info +
      (qs.length
        ? button('Practicar ' + countText(Math.min(qs.length, 5), 'pregunta'), 'retry', 'primary')
        : emptyReview()) +
      qs
        .map((q) => {
          const v = map[q.id].choice
          const section = searching ? ' · ' + esc(sectionNames[sectionCode(q)] || q.section) : ''
          return `<details data-q="${q.id}"><summary><small>#${q.id} · ${topics[q.chapter]}${section}${pin(q) ? ' · Guardada' : ''}</small><span lang="ca">${esc(q.question)}</span></summary>
  ${seen(q) ? solution(q, v, true) : '<p>Sin responder</p>'}
  <div class="review-actions">${button(seen(q) ? 'Reintentar' : 'Practicar', 'single:' + q.id, 'light')}${button(ico('pin', pin(q)) + (pin(q) ? 'Quitar marca' : 'Guardar'), 'mark:' + q.id, 'light')}</div></details>`
        })
        .join('')
    )
  }
  function updateSearch(value) {
    query = value
    clearQuestionLink()
    root.querySelector('#review-list').innerHTML = reviewList()
  }
  root.addEventListener('input', (e) => {
    if (e.target.id === 'find') updateSearch(e.target.value)
  })
  // Simulacro y progreso
  function mockOptions(poolLength) {
    const base = [10, 15, 20, 30]
    if (poolLength < 10) return [poolLength]
    return base
  }
  function examPage() {
    const pool = activePool(),
      active = activeChapters(),
      opts = mockOptions(pool.length)
    const valid = opts.filter((n) => n <= pool.length)
    if (!valid.includes(qty)) qty = valid[valid.length - 1] || pool.length
    return `<h1>Simulacro</h1><p>Mezcla aleatoria (${chapterRangeLabel(active)}). Corrección al terminar.</p><div class="segments">${opts.map((n) => button(n, 'qty:' + n, qty === n ? 'on' : '', `aria-pressed="${qty === n}"${n > pool.length ? ' disabled' : ''}`)).join('')}</div>
 ${button(`Empezar ${qty} preguntas`, 'mock', 'primary')}<div class="note"><h2>Objetivo 10/10</h2>Nota sobre 10 contando aciertos, con blancos aparte y sin penalización.</div>`
  }
  // El resumen y el desglose comparten el temario activo.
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
    const pool = activePool(),
      active = activeChapters(),
      range = chapterRangeLabel(active),
      { viewed, total, retained, hits, attempts } = totals(pool)
    const remaining = total - viewed
    const ratio = (100 * viewed) / total
    const percent = percentageLabel(viewed, total)
    const caption = remaining ? `${remaining} por ver` : 'Banco completado'
    const label = range.charAt(0).toUpperCase() + range.slice(1)
    return `<section class="overview" aria-label="Resumen de ${range}">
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
          <small>${label} · ${caption}</small>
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
      `<span class="topic-index">${String(k).padStart(2, '0')}</span><span>${label}</span>`,
      'chapter:' + k,
      'topic-practice',
      'aria-haspopup="dialog" aria-description="Practicar este tema"'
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
      return `<p>Tus 5 últimos simulacros aparecerán aquí.</p>${button(ico('test') + 'Ir a Simulacro', 'nav:exam', 'light exam-shortcut')}`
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
    const active = activeChapters()
    const info = scopeSummary()
    return `<div class="progress-title"><h1>Progreso</h1>
      <div class="progress-actions">${info.isPartial ? scopePill() : ''}${db.last ? button(ico('book') + 'Última corrección', 'last', 'light last-review') : ''}</div>
    </div>
    ${progressOverview()}
    <div class="progress-body">
      <section>
        <h2 id="topics-title">Progreso por tema</h2>
        <p>Pulsa un tema para practicarlo.</p>
        <table aria-labelledby="topics-title">
          <thead><tr><th scope="col">Tema</th><th scope="col">Vistas</th><th scope="col">Acierto</th><th scope="col" aria-label="Retenidas">Ret<span class="ret-long">enidas</span><span class="ret-short">.</span></th></tr></thead>
          <tbody>${active.map(topicProgress).join('')}</tbody>
        </table>
      </section>
      <div class="progress-side">
        <section><h2>Últimos simulacros</h2>${recentExams()}</section>
        <section><h2>Pasar a otro dispositivo</h2>
          <p>Exporta e importa una copia JSON. Los intentos se combinan sin duplicados.</p>
          <div class="quick">${button(ico('download') + 'Exportar', 'export', 'light')}${button(ico('upload') + 'Importar', 'import', 'light')}</div>
          <p role="status" class="transfer-status"></p><small>La tanda en pausa no se incluye en la copia.</small>
        </section>
      </div>
    </div>
 <details><summary>Fuentes y método</summary><p>TestQuestions.pdf · FIB, 11/07/2026. Claves oficiales en pp. 75–76. Las explicaciones en castellano son propias, elaboradas con IA a partir de las transparencias numeradas. Comprueba los matices con la teoría.</p><p>La meta y el acierto global cuentan las preguntas de los temas activos en tu configuración (${chapterRangeLabel(active)}). Repetir una pregunta no suma otra a la meta diaria. Un error o blanco reinicia la secuencia. Tras un acierto se programa el siguiente repaso en 1, 3, 7 y después 14 días. Los intentos anticipados no adelantan el intervalo. Una pregunta se considera retenida tras tres aciertos espaciados mientras siga al día. Puedes cambiar el temario en cualquier momento sin perder tu historial.</p></details>`
  }
  // Pregunta, respuestas y corrección
  const letter = (n) => (n < 0 ? 'En blanco' : String.fromCharCode(65 + n))
  const source = (q) =>
    `<small>Clave oficial · TestQuestions.pdf · p. ${q.id <= 352 ? 75 : 76}</small>`
  const reason = (q) =>
    `<div class="reason"><b>Por qué</b><p>${esc(q.why)}</p><small>Explicación IA · Tema ${esc(q.ref)}</small></div>`
  function solution(q, v, review = false) {
    const ok = q.answer === v
    const chosen = review && !ok && v >= 0 ? `<p lang="ca">${esc(q.options[v])}</p>` : ''
    return `<div class="explain ${ok ? 'right' : 'bad'}"${review ? '' : ' id="verdict"'}>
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
      'aria-label="Inicio" title="Volver al inicio y guardar la tanda (Esc)" aria-keyshortcuts="Escape"'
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
 <div class="options">${q.options.map((o, i) => button(`<span>${letter(i)}</span><b lang="ca">${esc(o)}</b>${done && q.answer === i ? ico('yes') : done && v === i ? ico('close') : ''}`, 'answer:' + i, done ? (i === q.answer ? 'correct' : i === v ? 'incorrect' : 'dim') : v === i ? 'picked' : '', done ? 'disabled' : `aria-pressed="${v === i}" aria-keyshortcuts="${letter(i)} ${i + 1}"`)).join('')}</div>
 <small class="q-meta">TestQuestions.pdf · p. ${q.page} · ${r.exam ? 'Simulacro' : 'Práctica'}</small>
 ${done ? `<div id="feedback" aria-live="polite">${solution(q, v)}</div>` : ''}
 <div class="foot">${r.exam && r.i > 0 ? button('Anterior', 'prev', 'light', 'aria-keyshortcuts="ArrowLeft"') : ''}${!done ? button(v === -1 ? 'En blanco' : 'Dejar en blanco', 'answer:-1', v === -1 ? 'picked light' : 'light', `title="Dejar en blanco (tecla 0)" aria-keyshortcuts="0" aria-pressed="${v === -1}"`) : ''}
 ${done || r.exam ? button(r.i + 1 === r.list.length ? (r.exam ? 'Corregir' : 'Ver resultado') : 'Siguiente', 'next', 'primary', `aria-keyshortcuts="ArrowRight Enter" ${v == null ? 'disabled' : done ? 'aria-describedby="verdict"' : ''}`) : ''}</div></main>`
  }
  const misses = (r) => r.list.filter((n, i) => Q[n].answer !== r.answers[i]).map((n) => Q[n])
  function end() {
    const r = db.run
    if (r.exam) r.list.forEach((q, i) => log(r, q, r.answers[i]))
    db.last = r
    db.run = null
    view = 'result'
    syncHash(true)
    save()
    render()
  }
  function correction(q, v) {
    const ok = v === q.answer
    const options = q.options
      .map((o, j) => {
        const right = j === q.answer,
          chosen = j === v
        const label = right
          ? chosen
            ? 'Tu respuesta · Correcta'
            : 'Correcta'
          : chosen
            ? 'Tu respuesta'
            : ''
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
    const prioritizeRetry = missed > 0 && (r.exam || r.label === 'Repaso de fallos' || missed > ok)
    const nextClass = prioritizeRetry ? 'light' : 'primary'
    const next = r.exam
      ? button('Otro simulacro (' + n + ')', 'mock:' + n, nextClass)
      : validPlan(r.plan)
        ? button('Otra tanda a medida', 'edit-plan', nextClass, 'aria-haspopup="dialog"')
        : r.chapter
          ? button('Otra tanda de ' + topics[r.chapter], 'chapter:' + r.chapter, nextClass)
          : button('Otra tanda de 5', 'daily', nextClass)
    const retry =
      blank === 0
        ? 'Repetir fallos'
        : blank === missed
          ? 'Repetir preguntas en blanco'
          : 'Repetir fallos y blancos'
    const retryBtn = missed
      ? button(
          ico('loop') + retry + ' (' + missed + ')',
          'redo',
          prioritizeRetry ? 'primary' : 'secondary-retry'
        )
      : ''
    const mainButtons = prioritizeRetry ? retryBtn + next : next + retryBtn
    return `<section class="summary"><small>${esc(r.label)} · ${shortDate(day(r.started))}</small>
  <h1>${ok} / ${n} ${ok === 1 ? 'acierto' : 'aciertos'}</h1>
  <div class="bar${n > 30 ? ' many' : ''}" aria-hidden="true">${r.list.map((k, i) => `<i class="${r.answers[i] === -1 ? 'blank' : r.answers[i] === Q[k].answer ? 'hit' : 'miss'}"></i>`).join('')}</div>
  <p>${countText(missed - blank, 'error', 'errores')} · ${blank} en blanco${n === 10 ? '' : ' · ' + score + '/10'}</p>
  <div class="result-actions">
    ${mainButtons}${button('Volver a hoy', 'nav:home', 'light')}
  </div>
  <div class="subhead"><h2>Corrección</h2>${missed && ok ? button('Solo fallos y blancos', 'mistakes', 'toggle-errors', 'aria-pressed="false"') : ''}</div>
  ${r.list.map((k, i) => correction(Q[k], r.answers[i])).join('')}</section>`
  }
  function log(r, q, v) {
    db.log.push({ id: r.id + '-' + q, q, v, t: Date.now(), run: r.id, exam: r.exam })
  }
  // Navegación y eventos
  function render(keep = false, direction = '') {
    clearQuestionLink()
    if (view !== 'quiz' || !db.run) refreshProgress()
    const y = scrollY,
      quiz = view === 'quiz' && !!db.run,
      r = db.run
    if (view === 'quiz' && !r) view = 'home'
    const action = keep && document.activeElement?.dataset.a
    const opened = keep
      ? [...root.querySelectorAll('details[open][data-q]')].map((d) => d.dataset.q)
      : []
    const msg =
      (!safe ? 'El navegador no permite guardar el progreso. Exporta tus intentos. ' : '') + notice
    const headerHtml = `<header class="top${quiz ? ' quiz-top' : ''}"><div class="identity">${title()}<div class="id-tools">${!quiz ? settingsButton() : ''}${themeButton()}</div></div>${nav()}</header>`
    root.innerHTML =
      (msg ? `<p class="notice" role="status">${esc(msg)}</p>` : '') +
      (quiz
        ? (!focusMode ? headerHtml : '') + question() + (!focusMode ? footer(' quiz-foot') : '')
        : `${headerHtml}<main class="${view === 'home' ? 'wide' : view === 'stats' ? 'progress' : ''}">
 ${r && view !== 'home' ? `<div class="resume"><div><b>${esc(r.label)} en pausa</b><small>Pregunta ${r.i + 1} de ${r.list.length}</small></div>${button('Continuar', 'resume', 'resume-go')}${button(ico('close'), 'cancel', 'icon', 'aria-label="Cerrar tanda"')}</div>` : ''}
 ${{ home: summary, errors: reviews, stats: stats, exam: examPage, result: recap }[view]()}</main>${footer()}`)
    if (opened.length)
      opened.forEach((q) => root.querySelector(`details[data-q="${q}"]`)?.setAttribute('open', ''))
    const mainNode = root.querySelector('main,.quiz')
    mainNode.id = 'contenido'
    mainNode.tabIndex = -1
    if (!quiz || !focusMode)
      root.insertAdjacentHTML(
        'afterbegin',
        '<a class="skip" href="#contenido">Saltar al contenido</a>'
      )
    if (direction) mainNode.classList.add(direction)
    if (action)
      [...root.querySelectorAll('button[data-a]')]
        .find((el) => el.dataset.a === action && el.offsetWidth)
        ?.focus({ preventScroll: true })
    if (!keep || document.activeElement === document.body) mainNode.focus({ preventScroll: true })
    notice = ''
    window.scrollTo(0, keep ? y : 0)
  }

  const filterSlugs = { wrong: 'fallos', due: 'pendientes', pins: 'guardadas', all: 'historial' }
  const slugFilters = Object.fromEntries(Object.entries(filterSlugs).map(([k, v]) => [v, k]))
  function routeHash() {
    if (view === 'errors') return '#repaso/' + (filterSlugs[filter] || 'fallos')
    if (view === 'exam') return '#simulacro'
    if (view === 'stats') return '#progreso'
    if (view === 'result') return '#resultado'
    return '#hoy'
  }
  function syncHash(replace = false) {
    if (view === 'quiz') return
    const next = routeHash()
    if (location.hash === next) return
    try {
      const url = location.href.split('#')[0] + next
      if (replace) history.replaceState(history.state, '', url)
      else history.pushState(history.state, '', url)
    } catch {
      /* history unavailable */
    }
  }
  function navigate(destination, push = true) {
    if (destination !== 'errors') query = ''
    view = destination
    if (push && destination !== 'quiz') syncHash()
    render()
  }
  function toggleTheme(btn) {
    dark = !dark
    paintTheme()
    try {
      localStorage.setItem(themeKey, dark ? 'dark' : 'light')
    } catch {
      /* storage unavailable */
    }
    const idx = [...root.querySelectorAll('.theme')].indexOf(btn)
    root
      .querySelectorAll('.theme')
      .forEach(
        (el) => (el.outerHTML = themeButton(el.classList.contains('only-m') ? 'only-m' : ''))
      )
    root.querySelectorAll('.theme')[Math.max(0, idx)]?.focus({ preventScroll: true })
  }
  function toggleFocus() {
    const top = root.querySelector('.quiz h1').getBoundingClientRect().top
    focusMode = !focusMode
    try {
      localStorage.setItem(focusKey, focusMode ? '1' : '0')
    } catch {
      /* storage unavailable */
    }
    // render conserva la acción enfocada. El atajo Z nunca debe robarle Enter a Siguiente.
    render(true)
    if (scrollY)
      window.scrollBy(0, root.querySelector('.quiz h1').getBoundingClientRect().top - top)
    root.querySelector('.focus-btn').classList.add('changed')
  }
  function setMockSize(k) {
    qty = k
    try {
      sessionStorage.setItem(qtyKey, String(k))
    } catch {
      /* storage unavailable */
    }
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
      const mark = root.querySelector(`[data-a="mark:${k}"]`)
      mark.focus({ preventScroll: true })
      if (pin(Q[k])) mark.classList.add('changed')
      if (!safe) render(true)
      return
    }
    if (view === 'errors' && filter === 'pins' && !query.trim() && !pin(Q[k])) {
      // Si desaparece la fila, continuar en su vecina, o en Guardadas si era la última.
      const row = btn.closest('details')
      const neighbor = row.nextElementSibling?.dataset.q || row.previousElementSibling?.dataset.q
      render(true)
      root
        .querySelector(
          neighbor ? `details[data-q="${neighbor}"] summary` : '[data-a="filter:pins"]'
        )
        .focus()
      return
    }
    if (view === 'errors' || !safe) return render(true)
    btn.textContent = pin(Q[k]) ? 'Quitar marca' : 'Guardar para repasar'
    return
  }
  function answer(k, focusNext = true) {
    const r = db.run
    if (!r) return
    const q = r.list[r.i]
    if (!validChoice(q, k) || (!r.exam && r.answers[r.i] != null)) return
    r.answers[r.i] = k
    if (!r.exam) log(r, q, k)
    save()
    render(true)
    if (focusNext) root.querySelector('[data-a="next"]')?.focus({ preventScroll: true })
    const f = document.getElementById('feedback')
    if (f) {
      // Mostrar la corrección y el bloque Por qué por encima del pie fijo.
      const rect = f.getBoundingClientRect()
      const available = innerHeight - root.querySelector('.foot').offsetHeight
      const offset = Math.min(rect.top - 16, rect.bottom - available + 16)
      if (offset > 0) window.scrollBy(0, Math.ceil(offset))
      f.classList.add('revealed')
    } else root.querySelector('.options .picked')?.classList.add('changed')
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
      new Blob([JSON.stringify({ version: 1, log: db.log, pins: db.pins })], {
        type: 'application/json'
      })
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
    daily: () => begin({ pool: activePool(), label: 'Tanda rápida' }),
    settings: openSettings,
    customize: () => customize(),
    chapter: (value) => customize(Number(value)),
    'edit-plan': () => customize(null, db.last.plan),
    single: (value) => begin({ pool: [Q[value]] }),
    mock(value) {
      const pool = activePool()
      const count = Math.min(Number(value) || qty, pool.length)
      begin({ pool, count, label: 'Simulacro', exam: true })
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
      if (view === 'errors') {
        root.querySelector('#find').value = ''
        syncHash(true)
        updateSearch('')
        root.querySelector(`[data-a="filter:${value}"]`).focus({ preventScroll: true })
        return
      }
      navigate('errors')
    },
    pause() {
      navigate('home')
    },
    resume: () => navigate('quiz'),
    cancel() {
      if (!confirm('¿Cerrar la tanda? Se conservan las respuestas ya corregidas.')) return
      db.run = null
      save()
      render()
    },
    mark: (value, btn) => togglePin(Number(value), btn),
    answer: (value, _btn, e) => answer(Number(value), !e || e.detail === 0),
    prev: () => move(-1),
    next: () => move(1),
    export: exportProgress,
    import: () => document.getElementById('import').click()
  }
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-a]')
    if (!btn || btn.disabled) return
    const [action, value] = btn.dataset.a.split(':')
    if (Object.hasOwn(actions, action)) actions[action](value, btn, e)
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
    if (
      !document.hidden &&
      current !== day(Date.now()) &&
      !document.querySelector('.builder[open]')
    )
      render(true)
  })
  // El enlace abre Repaso con la pregunta cerrada. Solo Practicar puede iniciar una tanda.
  function linkedQuestion() {
    const number = location.hash.match(/^#q=(\d{3})$/)?.[1]
    return Q[number] ? number : null
  }
  function clearQuestionLink() {
    const number = linkedQuestion()
    if (!number || (view === 'errors' && query === number)) return
    // Al recargar tras salir de Repaso no se vuelve a una búsqueda antigua.
    try {
      history.replaceState(history.state, '', location.href.split('#')[0])
    } catch {
      /* history unavailable */
    }
  }
  function openQuestionLink() {
    const number = linkedQuestion()
    if (!number) return false
    document.querySelector('.builder[open]')?.close()
    query = number
    navigate('errors', false)
    return true
  }
  function applyHashRoute() {
    if (openQuestionLink()) return true
    const raw = location.hash.toLowerCase()
    if (!raw || raw === '#' || raw === '#hoy') {
      if (view !== 'home') navigate('home', false)
      return false
    }
    const repasoMatch = raw.match(/^#repaso(?:\/([a-z]+))?$/)
    if (repasoMatch) {
      if (repasoMatch[1] && slugFilters[repasoMatch[1]]) filter = slugFilters[repasoMatch[1]]
      query = ''
      navigate('errors', false)
      return true
    }
    if (raw === '#simulacro') {
      navigate('exam', false)
      return true
    }
    if (raw === '#progreso') {
      navigate('stats', false)
      return true
    }
    if (raw === '#resultado') {
      navigate(db.last ? 'result' : 'home', false)
      return true
    }
    return false
  }
  window.addEventListener('storage', (e) => {
    if (e.key === null || e.key === key) {
      loadDbFromStorage()
      indexedLog = null
      if (view === 'quiz' && !db.run) view = 'home'
      if (view === 'result' && !db.last) view = 'home'
      render(true)
      return
    }
    if (e.key === scopeKey) {
      loadScope()
      indexedScopeKey = ''
      if (!document.querySelector('.settings-dialog[open]')) render(true)
      return
    }
    if (e.key === themeKey) {
      const saved = localStorage.getItem(themeKey)
      if (saved) dark = saved === 'dark'
      paintTheme()
      render(true)
    }
  })
  window.addEventListener('hashchange', applyHashRoute)
  if (!applyHashRoute()) render()
}
