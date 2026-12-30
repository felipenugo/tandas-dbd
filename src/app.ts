import { buildCatalog } from './catalog/topics.ts'
import {
  SCOPE_KEY,
  chaptersForMode,
  loadScope as loadStoredScope,
  saveScope as saveStoredScope,
  scopeSummary as buildScopeSummary
} from './state/scope.ts'
import {
  DB_KEY,
  validChoice,
  loadDbFromStorage,
  saveDbToStorage,
  mergeImportPayload
} from './state/storage.ts'
import {
  computeProgress,
  isDue,
  isWrong,
  isSeen,
  totals as computeTotals,
  buildQueue
} from './state/progress.ts'
import { button, ico } from './ui/icons.ts'
import { day, esc, id, mix, normalize } from './utils/format.ts'
import { openBuilderDialog } from './views/builder.ts'
import { maybeTriggerEasterEgg as triggerEasterEgg, openEasterEggDialog } from './views/easter.ts'
import { renderExamPage } from './views/exam.ts'
import { renderHome } from './views/home.ts'
import { renderMarker, renderQuestion } from './views/quiz.ts'
import { renderRecap } from './views/recap.ts'
import { renderReviewList, renderReviews } from './views/review.ts'
import { openSettingsDialog } from './views/settings.ts'
import {
  renderFooter,
  renderNav,
  renderSettingsButton,
  renderThemeButton,
  renderTitle
} from './views/shell.ts'
import { renderStats } from './views/stats.ts'
import type {
  ProgressMap,
  Question,
  QuizPlan,
  QuizRun,
  ReviewFilter,
  ScopeConfig,
  StoredDb,
  ViewName
} from './types.ts'

interface BeginOptions {
  pool: readonly Question[]
  count?: number
  label?: string
  exam?: boolean
  random?: boolean
  plan?: QuizPlan | null
  chapter?: number | null
}

const isReviewFilter = (v: string): v is ReviewFilter =>
  v === 'wrong' || v === 'due' || v === 'pins' || v === 'all'

export function startApp(data: readonly Question[]): void {
  const themeKey = 'tandas.theme'
  const focusKey = 'tandas.focus'
  const qtyKey = 'tandas.qty'

  let dark = window.matchMedia('(prefers-color-scheme: dark)').matches
  let focusMode = false
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved) dark = saved === 'dark'
    focusMode = localStorage.getItem(focusKey) === '1'
  } catch {
    /* storage unavailable */
  }
  function paintTheme(): void {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = dark ? '#0c1422' : '#f6f8fc'
  }
  paintTheme()

  const { Q, availableChapters, hasP1, sections, chapterQuestions, chapters, searchIndex } =
    buildCatalog(data)
  let scope: ScopeConfig = loadStoredScope(availableChapters, hasP1)

  const activeChapters = (): number[] => {
    const list = chaptersForMode(scope.mode, scope, availableChapters)
    return list.length ? list : availableChapters.slice()
  }
  const activePool = (): Question[] => {
    const set = new Set(activeChapters())
    return data.filter((q) => set.has(q.chapter))
  }
  const dailyGoal = (): number => Math.min(30, activePool().length)
  const scopeSummary = () => buildScopeSummary(scope, activeChapters())

  const rootEl = document.getElementById('app')
  if (!rootEl) throw new Error('Missing #app root element')
  const root: HTMLElement = rootEl
  const db: StoredDb = { log: [], pins: {}, run: null }

  let view: ViewName = 'home'
  let current = day(Date.now())
  let map: ProgressMap = {}
  let daily = new Set<number>()
  let notice = ''
  let safe = true
  let filter: ReviewFilter = 'wrong'
  let query = ''
  let qty = 15
  try {
    const savedQty = Number(sessionStorage.getItem(qtyKey))
    if ([10, 15, 20, 30].includes(savedQty)) qty = savedQty
  } catch {
    /* storage unavailable */
  }

  notice = loadDbFromStorage(db, Q, sections, data.length)
  function save(): void {
    safe = saveDbToStorage(db)
  }

  let indexedLog: readonly unknown[] | null = null
  let indexedCount = 0
  let indexedScopeKey = ''
  function refreshProgress(): void {
    const active = activeChapters()
    const scopeKeyNow = active.join(',')
    const today = day(Date.now())
    if (
      indexedLog === db.log &&
      indexedCount === db.log.length &&
      indexedScopeKey === scopeKeyNow &&
      current === today
    ) {
      return
    }
    indexedLog = db.log
    indexedCount = db.log.length
    indexedScopeKey = scopeKeyNow
    const next = computeProgress(data, Q, db.log, active, today)
    map = next.map
    daily = next.daily
    current = next.current
  }

  const due = (q: Question): boolean => isDue(q, map, current)
  const wrong = (q: Question): boolean => isWrong(q, map)
  const seen = (q: Question): boolean => isSeen(q, map)
  const pin = (q: Question): boolean => Boolean(db.pins[String(q.id)]?.on)
  const totals = (pool: readonly Question[]) => computeTotals(pool, map, current)
  const queue = (pool: readonly Question[], n: number): Question[] => {
    refreshProgress()
    return buildQueue(pool, n, map, daily, current)
  }

  const reviewFilters: Record<ReviewFilter, (q: Question) => boolean> = {
    wrong,
    due,
    pins: pin,
    all: seen
  }
  const itemsOf = (f: ReviewFilter): Question[] => activePool().filter(reviewFilters[f])
  function reviewItems(): Question[] {
    const term = normalize(query)
    if (!term) return itemsOf(filter)
    const numberMatch = term.match(/^#?\s*(\d{3})$/)?.[1]
    if (numberMatch) {
      const q = Q[Number(numberMatch)]
      return q ? [q] : []
    }
    const words = term.split(/\s+/)
    return searchIndex.filter(([, text]) => words.every((w) => text.includes(w))).map(([q]) => q)
  }
  const reviewCtx = () => ({
    data,
    pool: activePool(),
    filter,
    query,
    hasRun: Boolean(db.run),
    map,
    items: reviewItems(),
    countFor: (f: ReviewFilter) => itemsOf(f).length,
    isSeen: seen,
    isPinned: pin
  })

  function updateSearch(value: string): void {
    query = value
    clearQuestionLink()
    const target = root.querySelector('#review-list')
    if (target) target.innerHTML = renderReviewList(reviewCtx())
  }
  root.addEventListener('input', (e: Event) => {
    if (e.target instanceof HTMLInputElement && e.target.id === 'find') {
      updateSearch(e.target.value)
    }
  })

  function homeHtml(): string {
    return renderHome({
      pool: activePool(),
      activeChapters: activeChapters(),
      goal: dailyGoal(),
      daily,
      map,
      run: db.run,
      info: scopeSummary(),
      chapterQuestions,
      isDue: due,
      isSeen: seen,
      isPinned: pin
    })
  }

  function examHtml(): string {
    const result = renderExamPage({
      poolLength: activePool().length,
      activeChapters: activeChapters(),
      qty
    })
    qty = result.qty
    return result.html
  }

  function statsHtml(): string {
    return renderStats({
      pool: activePool(),
      activeChapters: activeChapters(),
      info: scopeSummary(),
      hasLast: Boolean(db.last),
      log: db.log,
      Q,
      chapterQuestions,
      totalsFor: totals
    })
  }

  function recapHtml(): string {
    if (!db.last) return homeHtml()
    return renderRecap({
      run: db.last,
      Q,
      sections,
      totalQuestions: data.length,
      isPinned: pin
    })
  }

  function canReplaceRun(): boolean {
    return (
      !db.run ||
      confirm('Hay una tanda en pausa. ¿Sustituirla? Se conservarán los intentos corregidos.')
    )
  }

  function begin(
    {
      pool,
      count = 5,
      label = 'Repaso',
      exam = false,
      random = false,
      plan = null,
      chapter = null
    }: BeginOptions,
    dialog: HTMLDialogElement | null = null
  ): void {
    if (!pool.length || !canReplaceRun()) return
    dialog?.close()
    const chosen = exam || random ? mix(pool).slice(0, count) : queue(pool, count)
    const run: QuizRun = {
      list: chosen.map((q) => q.id),
      i: 0,
      label,
      exam,
      answers: [],
      started: Date.now(),
      id: id()
    }
    if (chapter != null) run.chapter = chapter
    if (plan) {
      db.plan = plan
      run.plan = plan
    }
    db.run = run
    view = 'quiz'
    save()
    render()
  }

  function customize(chapter?: number | null, previous: QuizPlan | undefined = db.plan): void {
    openBuilderDialog({
      data,
      chapters,
      chapterQuestions,
      sections,
      activeChapters: activeChapters(),
      scope,
      chapter,
      previous,
      onStart: (opts, dialog) => begin(opts, dialog)
    })
  }

  function openSettings(): void {
    openSettingsDialog({
      scope,
      availableChapters,
      hasP1,
      totalQuestions: data.length,
      chapterQuestions,
      onApply: (next) => {
        scope = next
        saveStoredScope(scope)
        render()
      }
    })
  }

  function openEasterEgg(): void {
    refreshProgress()
    openEasterEggDialog({ daily, map, goal: dailyGoal(), currentDay: current })
  }

  function maybeTriggerEasterEgg(): void {
    refreshProgress()
    triggerEasterEgg({ daily, map, goal: dailyGoal(), currentDay: current })
  }

  const misses = (r: QuizRun): Question[] =>
    r.list
      .filter((n, i) => Q[n]?.answer !== r.answers[i])
      .map((n) => Q[n])
      .filter((q): q is Question => Boolean(q))

  function logAttempt(r: QuizRun, q: number, v: number): void {
    db.log.push({ id: r.id + '-' + q, q, v, t: Date.now(), run: r.id, exam: r.exam })
  }

  function endRun(): void {
    const r = db.run
    if (!r) return
    if (r.exam) {
      r.list.forEach((q, i) => {
        const ans = r.answers[i]
        if (ans !== undefined) logAttempt(r, q, ans)
      })
    }
    db.last = r
    db.run = null
    view = 'result'
    syncHash(true)
    save()
    render()
    maybeTriggerEasterEgg()
  }

  function render(keep = false, direction = ''): void {
    clearQuestionLink()
    if (view !== 'quiz' || !db.run) refreshProgress()
    const y = scrollY
    const quiz = view === 'quiz' && !!db.run
    const r = db.run
    if (view === 'quiz' && !r) view = 'home'
    const activeEl = document.activeElement
    const action = keep && activeEl instanceof HTMLElement ? activeEl.dataset.a : undefined
    const opened = keep
      ? [...root.querySelectorAll<HTMLElement>('details[open][data-q]')].map(
          (d) => d.dataset.q ?? ''
        )
      : []
    const msg =
      (!safe ? 'El navegador no permite guardar el progreso. Exporta tus intentos. ' : '') + notice
    const headerHtml = `<header class="top${quiz ? ' quiz-top' : ''}"><div class="identity">${renderTitle()}<div class="id-tools">${!quiz ? renderSettingsButton(scopeSummary()) : ''}${renderThemeButton(dark)}</div></div>${renderNav(view)}</header>`
    const viewRenderers: Record<Exclude<ViewName, 'quiz'>, () => string> = {
      home: homeHtml,
      errors: () => renderReviews(reviewCtx()),
      stats: statsHtml,
      exam: examHtml,
      result: recapHtml
    }
    const pageHtml = view === 'quiz' ? homeHtml() : viewRenderers[view]()
    root.innerHTML =
      (msg ? `<p class="notice" role="status">${esc(msg)}</p>` : '') +
      (quiz && r
        ? (!focusMode ? headerHtml : '') +
          renderQuestion({ run: r, Q, dark, focusMode, isPinned: pin }) +
          (!focusMode ? renderFooter(' quiz-foot') : '')
        : `${headerHtml}<main class="${view === 'home' ? 'wide' : view === 'stats' ? 'progress' : ''}">
 ${r && view !== 'home' ? `<div class="resume"><div><b>${esc(r.label)} en pausa</b><small>Pregunta ${r.i + 1} de ${r.list.length}</small></div>${button('Continuar', 'resume', 'resume-go')}${button(ico('close'), 'cancel', 'icon', 'aria-label="Cerrar tanda"')}</div>` : ''}
 ${pageHtml}</main>${renderFooter()}`)
    for (const qid of opened) {
      if (qid) root.querySelector(`details[data-q="${qid}"]`)?.setAttribute('open', '')
    }
    const mainNode = root.querySelector<HTMLElement>('main,.quiz')
    if (mainNode) {
      mainNode.id = 'contenido'
      mainNode.tabIndex = -1
      if (direction) mainNode.classList.add(direction)
    }
    if (!quiz || !focusMode) {
      root.insertAdjacentHTML(
        'afterbegin',
        '<a class="skip" href="#contenido">Saltar al contenido</a>'
      )
    }
    if (action) {
      ;[...root.querySelectorAll<HTMLButtonElement>('button[data-a]')]
        .find((el) => el.dataset.a === action && el.offsetWidth)
        ?.focus({ preventScroll: true })
    }
    if (mainNode && (!keep || document.activeElement === document.body)) {
      mainNode.focus({ preventScroll: true })
    }
    notice = ''
    window.scrollTo(0, keep ? y : 0)
  }

  const filterSlugs: Record<ReviewFilter, string> = {
    wrong: 'fallos',
    due: 'pendientes',
    pins: 'guardadas',
    all: 'historial'
  }
  const slugFilters: Record<string, ReviewFilter> = Object.fromEntries(
    Object.entries(filterSlugs).map(([k, v]) => [v, k as ReviewFilter])
  )
  function routeHash(): string {
    if (view === 'errors') return '#repaso/' + filterSlugs[filter]
    if (view === 'exam') return '#simulacro'
    if (view === 'stats') return '#progreso'
    if (view === 'result') return '#resultado'
    return '#hoy'
  }
  function syncHash(replace = false): void {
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
  function navigate(destination: ViewName, push = true): void {
    if (destination !== 'errors') query = ''
    view = destination
    if (push && destination !== 'quiz') syncHash()
    render()
  }
  function toggleTheme(btn: HTMLButtonElement): void {
    dark = !dark
    paintTheme()
    try {
      localStorage.setItem(themeKey, dark ? 'dark' : 'light')
    } catch {
      /* storage unavailable */
    }
    const idx = [...root.querySelectorAll<HTMLButtonElement>('.theme')].indexOf(btn)
    root.querySelectorAll('.theme').forEach((el) => {
      el.outerHTML = renderThemeButton(dark, el.classList.contains('only-m') ? 'only-m' : '')
    })
    root.querySelectorAll<HTMLButtonElement>('.theme')[Math.max(0, idx)]?.focus({
      preventScroll: true
    })
  }
  function toggleFocus(): void {
    const h1 = root.querySelector<HTMLElement>('.quiz h1')
    if (!h1) return
    const top = h1.getBoundingClientRect().top
    focusMode = !focusMode
    try {
      localStorage.setItem(focusKey, focusMode ? '1' : '0')
    } catch {
      /* storage unavailable */
    }
    render(true)
    const nextH1 = root.querySelector<HTMLElement>('.quiz h1')
    if (scrollY && nextH1) window.scrollBy(0, nextH1.getBoundingClientRect().top - top)
    root.querySelector('.focus-btn')?.classList.add('changed')
  }
  function setMockSize(k: number): void {
    qty = k
    try {
      sessionStorage.setItem(qtyKey, String(k))
    } catch {
      /* storage unavailable */
    }
    root.querySelectorAll<HTMLElement>('[data-a^="qty:"]').forEach((el) => {
      const selected = el.dataset.a === 'qty:' + k
      el.classList.toggle('on', selected)
      el.setAttribute('aria-pressed', String(selected))
    })
    const mockBtn = root.querySelector('[data-a="mock"]')
    if (mockBtn) mockBtn.textContent = 'Empezar ' + qty + ' preguntas'
  }
  function togglePin(k: number, btn: HTMLButtonElement): void {
    const q = Q[k]
    if (!q) return
    db.pins[String(k)] = { on: !pin(q), t: Date.now() }
    save()
    if (view === 'quiz') {
      btn.outerHTML = renderMarker(q, pin(q))
      const mark = root.querySelector<HTMLElement>(`[data-a="mark:${k}"]`)
      mark?.focus({ preventScroll: true })
      if (pin(q)) mark?.classList.add('changed')
      if (!safe) render(true)
      return
    }
    if (view === 'errors' && filter === 'pins' && !query.trim() && !pin(q)) {
      const row = btn.closest('details')
      const next = row?.nextElementSibling
      const prev = row?.previousElementSibling
      const neighbor =
        (next instanceof HTMLElement ? next.dataset.q : undefined) ||
        (prev instanceof HTMLElement ? prev.dataset.q : undefined)
      render(true)
      root
        .querySelector<HTMLElement>(
          neighbor ? `details[data-q="${neighbor}"] summary` : '[data-a="filter:pins"]'
        )
        ?.focus()
      return
    }
    if (view === 'errors' || !safe) {
      render(true)
      return
    }
    btn.textContent = pin(q) ? 'Quitar marca' : 'Guardar para repasar'
  }
  function answer(k: number, focusNext = true): void {
    const r = db.run
    if (!r) return
    const q = r.list[r.i]
    if (q === undefined || !validChoice(q, k, Q) || (!r.exam && r.answers[r.i] != null)) return
    r.answers[r.i] = k
    if (!r.exam) logAttempt(r, q, k)
    save()
    render(true)
    if (focusNext)
      root.querySelector<HTMLElement>('[data-a="next"]')?.focus({ preventScroll: true })
    const f = document.getElementById('feedback')
    if (f) {
      const rect = f.getBoundingClientRect()
      const foot = root.querySelector<HTMLElement>('.foot')
      const available = innerHeight - (foot?.offsetHeight ?? 0)
      const offset = Math.min(rect.top - 16, rect.bottom - available + 16)
      if (offset > 0) window.scrollBy(0, Math.ceil(offset))
      f.classList.add('revealed')
    } else root.querySelector('.options .picked')?.classList.add('changed')
  }
  function move(step: -1 | 1): void {
    const r = db.run
    if (!r) return
    if (step === -1 && (!r.exam || r.i === 0)) return
    if (step === 1) {
      if (r.answers[r.i] == null) return
      if (r.i === r.list.length - 1) {
        endRun()
        return
      }
    }
    r.i += step
    save()
    render(false, step === 1 ? 'forward' : 'backward')
  }
  function showTransferStatus(message: string): void {
    const status = root.querySelector('.transfer-status')
    if (!status) return
    status.textContent = message
    status.scrollIntoView({ block: 'nearest' })
  }
  function exportProgress(): void {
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

  const actions: Record<string, (value: string, btn: HTMLButtonElement, e: MouseEvent) => void> = {
    theme: (_, btn) => toggleTheme(btn),
    focus: toggleFocus,
    nav: (value) => {
      if (
        value === 'home' ||
        value === 'errors' ||
        value === 'exam' ||
        value === 'stats' ||
        value === 'quiz' ||
        value === 'result'
      ) {
        navigate(value)
      }
    },
    daily: () => begin({ pool: activePool(), label: 'Tanda rápida' }),
    settings: openSettings,
    'easter-egg': openEasterEgg,
    customize: () => customize(),
    chapter: (value) => customize(Number(value)),
    'edit-plan': () => customize(null, db.last?.plan),
    single: (value) => {
      const q = Q[Number(value)]
      if (q) begin({ pool: [q] })
    },
    mock(value) {
      const pool = activePool()
      const count = Math.min(Number(value) || qty, pool.length)
      begin({ pool, count, label: 'Simulacro', exam: true })
      if (view === 'quiz') qty = count
    },
    qty: (value) => setMockSize(Number(value)),
    clear() {
      const input = root.querySelector<HTMLInputElement>('#find')
      if (!input) return
      input.value = ''
      updateSearch('')
      input.focus()
    },
    mistakes(_, btn) {
      const summaryEl = btn.closest('.summary')
      if (!summaryEl) return
      const only = summaryEl.classList.toggle('errors-only')
      btn.setAttribute('aria-pressed', String(only))
      btn.textContent = only ? 'Ver todas' : 'Solo fallos y blancos'
    },
    last: () => navigate('result'),
    redo() {
      if (!db.last) return
      const pool = misses(db.last)
      begin({ pool, count: pool.length, label: 'Repaso de fallos', random: true })
    },
    retry: () => begin({ pool: reviewItems() }),
    filter(value) {
      if (!isReviewFilter(value)) return
      query = ''
      filter = value
      if (view === 'errors') {
        const input = root.querySelector<HTMLInputElement>('#find')
        if (input) input.value = ''
        syncHash(true)
        updateSearch('')
        root.querySelector<HTMLElement>(`[data-a="filter:${value}"]`)?.focus({
          preventScroll: true
        })
        return
      }
      navigate('errors')
    },
    pause() {
      navigate('home')
      maybeTriggerEasterEgg()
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
    import: () => document.getElementById('import')?.click()
  }

  root.addEventListener('click', (e: MouseEvent) => {
    const btn = e.target instanceof Element ? e.target.closest('button[data-a]') : null
    if (!(btn instanceof HTMLButtonElement) || btn.disabled) return
    const [action = '', value = ''] = (btn.dataset.a ?? '').split(':')
    const handler = Object.hasOwn(actions, action) ? actions[action] : undefined
    if (handler) handler(value, btn, e)
  })

  const importEl = document.getElementById('import')
  if (importEl) {
    importEl.onchange = async (e: Event) => {
      const target = e.target
      if (!(target instanceof HTMLInputElement)) return
      const file = target.files?.[0]
      if (!file) return
      try {
        if (file.size > 5e6) throw Error('File too large')
        const obj: unknown = JSON.parse(await file.text())
        const merged = mergeImportPayload(obj, db, Q)
        notice = `Intentos añadidos: ${merged.added}.`
        db.pins = merged.pins
        db.log = merged.log
        save()
      } catch {
        notice = 'No se ha podido leer esta copia. Usa un archivo exportado desde Tandas.'
      }
      target.value = ''
      const message = notice
      notice = ''
      render(true)
      showTransferStatus(message)
    }
  }

  function shortcut(pressed: string, target: EventTarget | null): string | undefined {
    if (/^[a-g]$/.test(pressed)) return 'answer:' + (pressed.charCodeAt(0) - 97)
    if (/^[0-7]$/.test(pressed)) return 'answer:' + (Number(pressed) - 1)
    if (pressed === 'enter' && !(target instanceof Element && target.closest('button,summary,a'))) {
      return 'next'
    }
    const keys: Record<string, string> = {
      escape: 'pause',
      z: 'focus',
      arrowleft: 'prev',
      arrowright: 'next'
    }
    return keys[pressed]
  }
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (view !== 'quiz' || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    if (e.repeat) {
      if (e.key === 'Enter') e.preventDefault()
      return
    }
    const action = shortcut(e.key.toLowerCase(), e.target)
    if (!action) return
    const el = root.querySelector<HTMLButtonElement>(`[data-a="${action}"]`)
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
    ) {
      render(true)
    }
  })

  function linkedQuestion(): string | null {
    const number = location.hash.match(/^#q=(\d{3})$/)?.[1]
    return number && Q[Number(number)] ? number : null
  }
  function clearQuestionLink(): void {
    const number = linkedQuestion()
    if (!number || (view === 'errors' && query === number)) return
    try {
      history.replaceState(history.state, '', location.href.split('#')[0])
    } catch {
      /* history unavailable */
    }
  }
  function openQuestionLink(): boolean {
    const number = linkedQuestion()
    if (!number) return false
    const openDialog = document.querySelector('.builder[open]')
    if (openDialog instanceof HTMLDialogElement) openDialog.close()
    query = number
    navigate('errors', false)
    return true
  }
  function applyHashRoute(): boolean {
    if (openQuestionLink()) return true
    const raw = location.hash.toLowerCase()
    if (!raw || raw === '#' || raw === '#hoy') {
      if (view !== 'home') navigate('home', false)
      return false
    }
    const repasoMatch = raw.match(/^#repaso(?:\/([a-z]+))?$/)
    if (repasoMatch) {
      const slug = repasoMatch[1]
      const mapped = slug ? slugFilters[slug] : undefined
      if (mapped) filter = mapped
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

  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key === null || e.key === DB_KEY) {
      loadDbFromStorage(db, Q, sections, data.length)
      indexedLog = null
      if (view === 'quiz' && !db.run) view = 'home'
      if (view === 'result' && !db.last) view = 'home'
      render(true)
      return
    }
    if (e.key === SCOPE_KEY) {
      scope = loadStoredScope(availableChapters, hasP1)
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
