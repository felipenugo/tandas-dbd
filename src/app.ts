import {
  TOPICS,
  SECTION_NAMES,
  GUIDE_DEFAULTS,
  sectionCode,
  buildCatalog
} from './catalog/topics.ts'
import {
  SCOPE_KEY,
  sameList,
  chaptersForMode,
  loadScope as loadStoredScope,
  saveScope as saveStoredScope,
  chapterRangeLabel,
  compactRange,
  scopeSummary as buildScopeSummary
} from './state/scope.ts'
import {
  DB_KEY,
  validChoice,
  validPlan,
  loadDbFromStorage,
  saveDbToStorage,
  mergeImportPayload
} from './state/storage.ts'
import {
  computeProgress,
  getEntry,
  isDue,
  isWrong,
  isSeen,
  totals as computeTotals,
  buildQueue,
  loadStage
} from './state/progress.ts'
import { ico, sliders, brandMark, button, studyStamp, stack } from './ui/icons.ts'
import {
  esc,
  day,
  shortDate,
  id,
  mix,
  normalize,
  countText,
  percentageLabel,
  pct,
  letter
} from './utils/format.ts'
import type {
  ChapterGroup,
  ProgressMap,
  Question,
  QuizPlan,
  QuizRun,
  ReviewFilter,
  ScopeConfig,
  ScopeMode,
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

interface BuilderRow {
  k: number
  total: number
  whole: HTMLInputElement
  row: HTMLButtonElement
  block: HTMLElement
  boxes: HTMLInputElement[]
}

const isScopeMode = (v: string): v is ScopeMode =>
  v === 'all' || v === 'p1' || v === 'p2' || v === 'custom'

const isReviewFilter = (v: string): v is ReviewFilter =>
  v === 'wrong' || v === 'due' || v === 'pins' || v === 'all'

export function startApp(data: readonly Question[]): void {
  // Preferencias visuales
  const themeKey = 'tandas.theme'
  const focusKey = 'tandas.focus'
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

  function themeButton(extra = ''): string {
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

  function focusButton(): string {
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

  // Banco, catálogo de temas y filtro de temario
  const { Q, availableChapters, hasP1, sections, chapterQuestions, chapters, searchIndex } =
    buildCatalog(data)
  const qtyKey = 'tandas.qty'
  let scope: ScopeConfig = loadStoredScope(availableChapters, hasP1)

  const saveScope = (): void => saveStoredScope(scope)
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

  function settingsButton(): string {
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
  let qty = 15
  try {
    const savedQty = Number(sessionStorage.getItem(qtyKey))
    if ([10, 15, 20, 30].includes(savedQty)) qty = savedQty
  } catch {
    /* storage unavailable */
  }

  // Personalización de tandas
  const sizes: ReadonlyArray<number | 'all'> = [5, 10, 20, 'all']
  function readSize(value: string | number, total: number): { amount: number; invalid: boolean } {
    if (!total) return { amount: 0, invalid: false }
    if (value === 'all') return { amount: total, invalid: false }
    const s = String(value)
    const n = /^[0-9]+$/.test(s) ? Number(s) : 0
    return { amount: n, invalid: n < 1 || n > total }
  }

  function chapterRow({ k, parts }: ChapterGroup): string {
    return `<div class="pick-group">
  <label class="whole"><input type="checkbox" data-whole="${k}" aria-label="Todo el tema ${k}. ${TOPICS[k] ?? ''}"></label>
  <button type="button" class="unfold" aria-expanded="false" aria-controls="parts-${k}" data-open="${k}">
   <span class="topic-num">${k}</span><span class="grow">${TOPICS[k] ?? ''}<small class='selection' hidden></small></span>
   <span class="tally"></span>${ico('back')}
  </button>
  <div id="parts-${k}" class="parts" hidden>${parts
    .map(
      (s) => `<label>
   <input type="checkbox" value="${esc(s.code)}" data-part="${k}">
   <span class="part-num">${esc(s.code)}</span><span class="grow" title="${esc(s.title)}">${esc(SECTION_NAMES[s.code] || s.title)}</span>
   <span class="part-n">${s.count}</span></label>`
    )
    .join('')}</div>
 </div>`
  }

  function builderMarkup(visibleChapters: ChapterGroup[], p2Subset: number[]): string {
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

  function updateChapter(group: BuilderRow): number {
    const { boxes, whole, row } = group
    const checked = boxes.filter((el) => el.checked)
    const n = checked.reduce((sum, el) => sum + (sections.get(el.value)?.count ?? 0), 0)
    whole.checked = n === group.total
    whole.indeterminate = n > 0 && n < group.total
    const tally = row.querySelector<HTMLElement>('.tally')
    if (tally) {
      tally.textContent = n ? `${n}/${group.total}` : String(group.total)
      tally.setAttribute('aria-label', `${n} de ${group.total} preguntas seleccionadas`)
    }
    const selection = row.querySelector<HTMLElement>('.selection')
    if (selection) {
      selection.hidden = !whole.indeterminate
      selection.textContent = whole.indeterminate ? checked.map((el) => el.value).join(' · ') : ''
    }
    return n
  }

  function revealGroup(list: HTMLElement, group: BuilderRow, show: boolean): void {
    group.block.hidden = !show
    group.row.setAttribute('aria-expanded', String(show))
    if (!show) return
    const area = list.getBoundingClientRect()
    const parent = group.row.parentElement
    if (!parent) return
    const bounds = parent.getBoundingClientRect()
    if (bounds.bottom > area.bottom || bounds.top < area.top) {
      list.scrollTop += bounds.top - area.top
    }
  }

  function startPlan(dialog: HTMLDialogElement, plan: QuizPlan, amount: number): void {
    const codes = new Set(plan.codes)
    const pool = data.filter((q) => codes.has(sectionCode(q)))
    const first = pool[0]
    if (!first) return
    const singleChapter = pool.every((q) => q.chapter === first.chapter)
    const name = singleChapter
      ? (TOPICS[first.chapter] ?? 'Tanda personalizada')
      : 'Tanda personalizada'
    begin(
      { pool, count: amount, label: name, plan, chapter: singleChapter ? first.chapter : null },
      dialog
    )
  }

  function customize(chapter?: number | null, previous: QuizPlan | undefined = db.plan): void {
    const activeSet = new Set(activeChapters())
    if (chapter != null) activeSet.add(chapter)
    const visibleChapters = chapters.filter((g) => activeSet.has(g.k))
    const visibleKeys = visibleChapters.map((g) => g.k)
    const visibleCodes = new Set(visibleChapters.flatMap((g) => g.parts.map((s) => s.code)))
    const p2Subset = visibleKeys.filter((k) => scope.p2.includes(k))
    const chapterEntry = chapter != null ? chapters.find((g) => g.k === chapter) : undefined
    const preset = chapterEntry
      ? chapterEntry.parts.map((s) => s.code)
      : validPlan(previous, sections, data.length)
        ? previous.codes.filter((c) => visibleCodes.has(c))
        : []
    let size: number | 'all' | 'other' =
      chapter == null && validPlan(previous, sections, data.length) ? previous.size : 5
    const dialog = document.createElement('dialog')
    dialog.className = 'builder'
    dialog.setAttribute('aria-labelledby', 'builder-title')
    dialog.innerHTML = builderMarkup(visibleChapters, p2Subset)
    document.body.append(dialog)
    const inputs = [...dialog.querySelectorAll<HTMLInputElement>('[data-part]')]
    const rows: BuilderRow[] = visibleChapters.map(({ k }) => ({
      k,
      total: chapterQuestions.get(k)?.length ?? 0,
      whole: dialog.querySelector<HTMLInputElement>(`[data-whole="${k}"]`)!,
      row: dialog.querySelector<HTMLButtonElement>(`[data-open="${k}"]`)!,
      block: dialog.querySelector<HTMLElement>('#parts-' + k)!,
      boxes: inputs.filter((el) => Number(el.dataset.part) === k)
    }))
    const entry = dialog.querySelector<HTMLInputElement>('#custom-size')!
    const go = dialog.querySelector<HTMLButtonElement>('[data-a="go"]')!
    const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('.amount button')]
    const list = dialog.querySelector<HTMLElement>('.pick-scroll')!
    const availability = dialog.querySelector<HTMLElement>('#available')!
    const core = dialog.querySelector<HTMLButtonElement>('[data-a="core"]')
    const all = dialog.querySelector<HTMLButtonElement>('[data-a="all"]')!
    const reset = dialog.querySelector<HTMLButtonElement>('[data-a="reset"]')!
    const visibleTotal = rows.reduce((sum, g) => sum + g.total, 0)
    const p2Set = new Set(p2Subset)
    for (const el of inputs) el.checked = preset.includes(el.value)
    if (size !== 'all' && !sizes.includes(size)) {
      entry.value = String(size)
      size = 'other'
    }
    let total = 0

    function updateSize(): number {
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
        const value = b.dataset.a?.split(':')[1] ?? ''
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
    function updateSelection(): void {
      total = rows.reduce((sum, g) => sum + updateChapter(g), 0)
      if (core) {
        core.setAttribute(
          'aria-pressed',
          String(
            rows.every((g) =>
              p2Set.has(g.k) ? g.whole.checked : !g.whole.checked && !g.whole.indeterminate
            )
          )
        )
      }
      all.setAttribute('aria-pressed', String(total === visibleTotal))
      reset.disabled = !total && !entry.value
      updateSize()
    }
    function selectBulk(action: string): void {
      for (const el of inputs) {
        el.checked = action === 'all' || (action === 'core' && p2Set.has(Number(el.dataset.part)))
      }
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
    entry.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        go.click()
      }
    })
    dialog.addEventListener('change', (e: Event) => {
      const target = e.target
      if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return
      const group = rows.find((g) => g.whole === target)
      if (group) for (const box of group.boxes) box.checked = group.whole.checked
      updateSelection()
    })
    dialog.addEventListener('click', (e: MouseEvent) => {
      if (e.target === dialog) {
        const bounds = dialog.getBoundingClientRect()
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        ) {
          dialog.close()
        }
        return
      }
      const btn = e.target instanceof Element ? e.target.closest('button') : null
      if (!btn || btn.disabled) return
      if (btn.dataset.open) {
        const group = rows.find((g) => g.row === btn)
        if (group) revealGroup(list, group, Boolean(group.block.hidden))
        return
      }
      const [action = '', value = ''] = (btn.dataset.a ?? '').split(':')
      if (action === 'close') {
        dialog.close()
        return
      }
      if (action === 'go') {
        const amount = updateSize()
        if (go.disabled) return
        const codes = inputs.filter((el) => el.checked).map((el) => el.value)
        startPlan(dialog, { codes, size: size === 'all' ? 'all' : amount }, amount)
        return
      }
      if (action === 'size') {
        entry.value = ''
        size = value === 'all' ? 'all' : Number(value)
        updateSize()
      } else if (action === 'core' || action === 'all' || action === 'reset') {
        selectBulk(action)
      }
    })
    dialog.addEventListener('close', () => dialog.remove(), { once: true })
    dialog.showModal()
    updateSelection()
    if (chapter != null) {
      const targetRow = rows.find((g) => g.k === chapter)
      if (targetRow) revealGroup(list, targetRow, true)
    } else {
      const partial = rows.filter((g) => g.whole.indeterminate)
      if (partial.length === 1 && partial[0]) revealGroup(list, partial[0], true)
    }
  }

  // Configuración de temario (Todo / Parcial 1 / Parcial 2 / Personalizado)
  function openSettings(): void {
    const draft: ScopeConfig = {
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

    function modeMeta(mode: ScopeMode): { title: string; sub: string; edited: boolean } {
      const avail = chaptersForMode(mode, draft, availableChapters)
      const qCount = avail.reduce((sum, k) => sum + (chapterQuestions.get(k)?.length ?? 0), 0)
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

    function chapterChecklist(targetKey: 'p1' | 'p2' | 'custom'): string {
      const selected = new Set(draft[targetKey])
      return `<div class="scope-list" role="group" aria-label="Temas incluidos">${availableChapters
        .map(
          (k) => `<label class="scope-item">
            <input type="checkbox" data-scope-ch="${k}" data-scope-target="${targetKey}" ${selected.has(k) ? 'checked' : ''}>
            <span class="topic-num">${String(k).padStart(2, '0')}</span>
            <span class="grow">${esc(TOPICS[k] ?? '')}</span>
            <span class="part-n">${chapterQuestions.get(k)?.length ?? 0}</span>
          </label>`
        )
        .join('')}</div>`
    }

    function renderSettings(): void {
      const modes: ScopeMode[] = hasP1 ? ['all', 'p1', 'p2', 'custom'] : ['all', 'p2', 'custom']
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

      const avail = chaptersForMode(draft.mode, draft, availableChapters)
      const qCount = avail.reduce((sum, k) => sum + (chapterQuestions.get(k)?.length ?? 0), 0)
      let panel: string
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

    dialog.addEventListener('change', (e: Event) => {
      const el = e.target
      if (!(el instanceof HTMLInputElement) || !el.dataset.scopeCh) return
      const k = Number(el.dataset.scopeCh)
      const target = el.dataset.scopeTarget
      if (target !== 'p1' && target !== 'p2' && target !== 'custom') return
      const set = new Set(draft[target])
      if (el.checked) set.add(k)
      else set.delete(k)
      draft[target] = [...set].sort((a, b) => a - b)
      renderSettings()
      dialog
        .querySelector<HTMLElement>(`[data-scope-ch="${k}"][data-scope-target="${target}"]`)
        ?.focus({ preventScroll: true })
    })
    dialog.addEventListener('keydown', (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
      const target = e.target
      const radio = target instanceof Element ? target.closest('.scope-grid [role="radio"]') : null
      if (!radio) return
      const radios = [...dialog.querySelectorAll<HTMLElement>('.scope-grid [role="radio"]')]
      const idx = radios.indexOf(radio as HTMLElement)
      if (idx === -1) return
      e.preventDefault()
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
      const next = radios[(idx + step + radios.length) % radios.length]
      const val = next?.dataset.s?.split(':')[1] ?? ''
      if (!isScopeMode(val)) return
      draft.mode = val
      editingDefault = false
      renderSettings()
      dialog.querySelector<HTMLElement>(`[data-s="mode:${val}"]`)?.focus({ preventScroll: true })
    })
    dialog.addEventListener('click', (e: MouseEvent) => {
      if (e.target === dialog) {
        const bounds = dialog.getBoundingClientRect()
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        ) {
          dialog.close()
        }
        return
      }
      const btn = e.target instanceof Element ? e.target.closest('button') : null
      if (!btn || btn.disabled) return
      if (btn.dataset.a === 's-close') {
        dialog.close()
        return
      }
      const spec = btn.dataset.s
      if (!spec) return
      const [action = '', val = ''] = spec.split(':')
      if (action === 'mode' && isScopeMode(val)) {
        draft.mode = val
        editingDefault = false
        renderSettings()
        dialog.querySelector<HTMLElement>(`[data-s="mode:${val}"]`)?.focus({ preventScroll: true })
      } else if (action === 'toggle-edit') {
        editingDefault = !editingDefault
        renderSettings()
        dialog.querySelector<HTMLElement>('[data-s="toggle-edit"]')?.focus({ preventScroll: true })
      } else if (action === 'reset-default' && (val === 'p1' || val === 'p2')) {
        draft[val] = GUIDE_DEFAULTS[val].slice()
        renderSettings()
      } else if (action === 'custom-all') {
        draft.custom = availableChapters.slice()
        renderSettings()
        dialog.querySelector<HTMLElement>('[data-s="custom-clear"]')?.focus({ preventScroll: true })
      } else if (action === 'custom-clear') {
        draft.custom = []
        renderSettings()
        dialog.querySelector<HTMLElement>('[data-s="custom-all"]')?.focus({ preventScroll: true })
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

  // Persistencia y progreso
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

  // Componentes de navegación
  const title = (): string =>
    button(
      `${brandMark} Tandas <span>DBD</span>`,
      'nav:home',
      'brand',
      'aria-label="Tandas DBD · Ir al inicio"'
    )
  const footer = (extra = ''): string =>
    `<footer class="site-foot${extra}"><div class="foot-in"><div class="foot-origin"><span class="foot-brand">Tandas DBD · UPC FIB</span><details class="foot-credit"><summary>Fuentes y créditos</summary><p>Herramienta de estudio independiente para <a href="https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD" target="_blank" rel="noopener noreferrer" lang="ca">Disseny de Bases de Dades</a> de la Facultat d’Informàtica de Barcelona (FIB), Universitat Politècnica de Catalunya (UPC).</p><p><strong>Preguntas y respuestas.</strong> <cite lang="ca">Preguntes test. Disseny de Bases de Dades (DBD)</cite>, 11 de julio de 2026, preguntas 251–521.</p><p><strong>Explicaciones.</strong> Elaboradas con ayuda de IA a partir de las diapositivas de Alberto Abelló Gamazo, temas 6 a 12. Pueden contener errores.</p><p>Gracias a <a href="https://github.com/HugoNienhausen/Aprueba-DBD" target="_blank" rel="noopener noreferrer">Hugo Nienhausen</a> y <a href="https://github.com/joelng25/Aprueba-DBD" target="_blank" rel="noopener noreferrer">Joel Novio</a> por inspirar Tandas con <a href="https://aprueba-dbd-nine.vercel.app/" target="_blank" rel="noopener noreferrer">ApruebaDBD</a>.</p></details></div><div class="foot-right"><span class="foot-author">Por Felipe Núñez</span><div class="foot-links"><a href="https://github.com/felipenugo" target="_blank" rel="noopener noreferrer" aria-label="GitHub de Felipe Núñez"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>GitHub</a><a href="https://www.linkedin.com/in/felipe-nunez-gomez/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn de Felipe Núñez"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>LinkedIn</a></div></div></div></footer>`
  const nav = (): string => {
    const items: ReadonlyArray<readonly [ViewName, 'home' | 'book' | 'test' | 'score', string]> = [
      ['home', 'home', 'Hoy'],
      ['errors', 'book', 'Repaso'],
      ['exam', 'test', 'Simulacro'],
      ['stats', 'score', 'Progreso']
    ]
    return `<nav aria-label="Principal">${items
      .map(([k, i, l]) =>
        button(
          ico(i) + l,
          'nav:' + k,
          view === k ? 'active' : '',
          view === k ? 'aria-current="page"' : ''
        )
      )
      .join('')}</nav>`
  }

  // Todas las entradas a una tanda pasan por la misma comprobación de pausa.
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

  // Inicio
  function scopePill(): string {
    const info = scopeSummary()
    return button(
      `${info.short} · ${info.range}`,
      'settings',
      'scope-pill' + (info.isPartial ? ' filtered' : ''),
      `aria-haspopup="dialog" aria-label="Cambiar temario activo (${info.name}, ${info.rangeText})"`
    )
  }
  function topicList(): string {
    const active = activeChapters()
    const info = scopeSummary()
    return (
      `<div class="subhead"><h2>Temas y subtemas</h2>${info.isPartial ? scopePill() : '<span>Vistas / total</span>'}</div>` +
      active
        .map((k) => {
          const all = chapterQuestions.get(k) ?? []
          const v = all.filter(seen).length
          return button(
            `<span class="code">${String(k).padStart(2, '0')}</span><span class="grow">${TOPICS[k] ?? ''}<span class="track"><i style="width:${all.length ? (100 * v) / all.length : 0}%"></i></span></span><span class="num">${v} / ${all.length}</span>`,
            'chapter:' + k,
            'line',
            'aria-haspopup="dialog" aria-description="Preguntas vistas de este tema. Personalizar tanda."'
          )
        })
        .join('')
    )
  }
  function summary(): string {
    const pool = activePool()
    const active = activeChapters()
    const goal = dailyGoal()
    const ids = [...daily]
    const count = ids.length
    const h = ids.filter((k) => !getEntry(map, k).fail).length
    const left = pool.filter((q) => !seen(q)).length
    const stage = loadStage(count, goal)
    const groupsCount = Math.ceil(goal / 5)
    const dots = Array.from({ length: groupsCount }, (_, i) => {
      const cells = Math.min(5, goal - i * 5)
      return `<span>${Array.from({ length: cells }, (_cell, j) => {
        const r = ids[i * 5 + j]
        return `<i class="${r !== undefined ? (getEntry(map, r).fail ? 'miss' : 'ok') : ''}"></i>`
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
  const groups: Record<ReviewFilter, string> = {
    wrong: 'Fallos',
    due: 'Pendientes',
    pins: 'Guardadas',
    all: 'Historial'
  }
  const reviewFilters: Record<ReviewFilter, (q: Question) => boolean> = {
    wrong,
    due,
    pins: pin,
    all: seen
  }
  const itemsOf = (f: ReviewFilter): Question[] => activePool().filter(reviewFilters[f])
  let query = ''
  function items(): Question[] {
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
  function reviews(): string {
    return `<h1>Repaso</h1>
 <div class="finder"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
 <input id="find" type="search" autocomplete="off" aria-label="Buscar en todo el banco por número, tema, subtema o texto" placeholder="Número, tema o subtema" value="${esc(query)}">
 ${button(ico('close'), 'clear', 'icon', 'aria-label="Borrar búsqueda"')}</div>
 <div id="review-list">${reviewList()}</div>`
  }
  function emptyReview(): string {
    if (query.trim()) {
      const ids = data.map((q) => q.id)
      return `<section class="review-empty">${studyStamp('search')}<h2>Sin resultados</h2><p>Prueba un número (${Math.min(...ids)}–${Math.max(...ids)}) u otra palabra.</p>${button('Borrar búsqueda', 'clear', 'light')}</section>`
    }
    const pool = activePool()
    const seenInScope = pool.filter(seen)
    const next =
      filter === 'due' && seenInScope.length
        ? Math.min(...seenInScope.map((q) => getEntry(map, q.id).due))
        : 0
    const copy: Record<ReviewFilter, readonly [string, string]> = {
      wrong: ['Sin fallos pendientes', 'Errores y blancos aparecen aquí hasta que los aciertes.'],
      due: [
        'Todo al día',
        next
          ? `Próximo repaso el ${shortDate(next)} · ${countText(seenInScope.filter((q) => getEntry(map, q.id).due === next).length, 'pregunta')}`
          : 'Practica hoy para programar tu primer repaso mañana.'
      ],
      pins: ['Sin guardadas', 'Marca preguntas durante una tanda para revisarlas aquí.'],
      all: ['Historial vacío', 'Aquí verás tus respuestas y explicaciones recientes.']
    }
    const [heading, detail] = copy[filter]
    const start = db.run ? '' : button('Empezar 5 preguntas', 'daily', 'light')
    return `<section class="review-empty">${studyStamp(filter)}<h2>${heading}</h2><p>${detail}</p>${start}</section>`
  }
  function reviewList(): string {
    const searching = !!query.trim()
    const qs = items()
    if (!searching) qs.sort((a, b) => getEntry(map, b.id).last - getEntry(map, a.id).last)
    const tabKeys: ReviewFilter[] = ['wrong', 'due', 'pins', 'all']
    const info = searching
      ? `<p role="status">${countText(qs.length, 'resultado')} en todo el banco</p>`
      : `<div class="segments tabs">${tabKeys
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
          const v = getEntry(map, q.id).choice ?? -1
          const section = searching ? ' · ' + esc(SECTION_NAMES[sectionCode(q)] || q.section) : ''
          return `<details data-q="${q.id}"><summary><small>#${q.id} · ${TOPICS[q.chapter] ?? ''}${section}${pin(q) ? ' · Guardada' : ''}</small><span lang="ca">${esc(q.question)}</span></summary>
  ${seen(q) ? solution(q, v, true) : '<p>Sin responder</p>'}
  <div class="review-actions">${button(seen(q) ? 'Reintentar' : 'Practicar', 'single:' + q.id, 'light')}${button(ico('pin', pin(q)) + (pin(q) ? 'Quitar marca' : 'Guardar'), 'mark:' + q.id, 'light')}</div></details>`
        })
        .join('')
    )
  }
  function updateSearch(value: string): void {
    query = value
    clearQuestionLink()
    const target = root.querySelector('#review-list')
    if (target) target.innerHTML = reviewList()
  }
  root.addEventListener('input', (e: Event) => {
    if (e.target instanceof HTMLInputElement && e.target.id === 'find') {
      updateSearch(e.target.value)
    }
  })

  // Simulacro y progreso
  function mockOptions(poolLength: number): number[] {
    const base = [10, 15, 20, 30]
    if (poolLength < 10) return [poolLength]
    return base
  }
  function examPage(): string {
    const pool = activePool()
    const active = activeChapters()
    const opts = mockOptions(pool.length)
    const valid = opts.filter((n) => n <= pool.length)
    if (!valid.includes(qty)) qty = valid[valid.length - 1] ?? pool.length
    return `<h1>Simulacro</h1><p>Mezcla aleatoria (${chapterRangeLabel(active)}). Corrección al terminar.</p><div class="segments">${opts.map((n) => button(n, 'qty:' + n, qty === n ? 'on' : '', `aria-pressed="${qty === n}"${n > pool.length ? ' disabled' : ''}`)).join('')}</div>
 ${button(`Empezar ${qty} preguntas`, 'mock', 'primary')}<div class="note"><h2>Objetivo 10/10</h2>Nota sobre 10 contando aciertos, con blancos aparte y sin penalización.</div>`
  }

  function progressOverview(): string {
    const pool = activePool()
    const active = activeChapters()
    const range = chapterRangeLabel(active)
    const { viewed, total, retained, hits, attempts } = totals(pool)
    const remaining = total - viewed
    const ratio = total ? (100 * viewed) / total : 0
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

  function topicProgress(k: number): string {
    const list = chapterQuestions.get(k) ?? []
    const { viewed, total, hits, attempts, retained } = totals(list)
    const label = TOPICS[k] ?? ''
    const open = button(
      `<span class="topic-index">${String(k).padStart(2, '0')}</span><span>${label}</span>`,
      'chapter:' + k,
      'topic-practice',
      'aria-haspopup="dialog" aria-description="Practicar este tema"'
    )
    return `<tr>
      <th scope="row">${open}</th>
      <td><div class="topic-coverage"><span class="track" aria-hidden="true"><i style="width:${total ? (100 * viewed) / total : 0}%"></i></span>${viewed}/${total}</div></td>
      <td>${pct(hits, attempts)}</td>
      <td>${retained}</td>
    </tr>`
  }

  function recentExams(): string {
    const exams = new Map<string, { hits: number; total: number; time: number }>()
    for (const attempt of db.log) {
      if (!attempt.exam) continue
      const q = Q[attempt.q]
      if (!q) continue
      let exam = exams.get(attempt.run)
      if (!exam) {
        exam = { hits: 0, total: 0, time: attempt.t }
        exams.set(attempt.run, exam)
      }
      exam.total++
      exam.hits += Number(attempt.v === q.answer)
    }
    if (!exams.size) {
      return `<p>Tus 5 últimos simulacros aparecerán aquí.</p>${button(ico('test') + 'Ir a Simulacro', 'nav:exam', 'light exam-shortcut')}`
    }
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

  function stats(): string {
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
  const source = (q: Question): string =>
    `<small>Clave oficial · TestQuestions.pdf · p. ${q.id <= 352 ? 75 : 76}</small>`
  const reason = (q: Question): string =>
    `<div class="reason"><b>Por qué</b><p>${esc(q.why)}</p><small>Explicación IA · Tema ${esc(q.ref)}</small></div>`
  function solution(q: Question, v: number, review = false): string {
    const ok = q.answer === v
    const chosenOpt = review && !ok && v >= 0 ? q.options[v] : undefined
    const chosen = chosenOpt !== undefined ? `<p lang="ca">${esc(chosenOpt)}</p>` : ''
    return `<div class="explain ${ok ? 'right' : 'bad'}"${review ? '' : ' id="verdict"'}>
  <b>${ok ? 'Correcta' : v < 0 ? 'En blanco' : 'Incorrecta · elegiste ' + letter(v)}</b>${chosen}
  <p lang="ca">${ok ? '' : '<strong lang="es">Respuesta correcta · </strong>'}<strong>${letter(q.answer)}.</strong> ${esc(q.options[q.answer] ?? '')}</p>
  ${source(q)}</div>${reason(q)}`
  }
  function marker(q: Question): string {
    return button(
      ico('pin', pin(q)),
      'mark:' + q.id,
      'icon' + (pin(q) ? ' selected' : ''),
      `aria-label="${pin(q) ? 'Quitar marca' : 'Guardar pregunta'}" aria-pressed="${pin(q)}"`
    )
  }
  function question(): string {
    const r = db.run
    if (!r) return summary()
    const qid = r.list[r.i]
    const q = qid !== undefined ? Q[qid] : undefined
    if (!q) return summary()
    const v = r.answers[r.i]
    const done = v !== undefined && !r.exam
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
                   : response === Q[n]?.answer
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
  const misses = (r: QuizRun): Question[] =>
    r.list
      .filter((n, i) => Q[n]?.answer !== r.answers[i])
      .map((n) => Q[n])
      .filter((q): q is Question => Boolean(q))
  function end(): void {
    const r = db.run
    if (!r) return
    if (r.exam) {
      r.list.forEach((q, i) => {
        const ans = r.answers[i]
        if (ans !== undefined) log(r, q, ans)
      })
    }
    db.last = r
    db.run = null
    view = 'result'
    syncHash(true)
    save()
    render()
  }
  function correction(q: Question, v: number): string {
    const ok = v === q.answer
    const options = q.options
      .map((o, j) => {
        const right = j === q.answer
        const chosen = j === v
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
  function recap(): string {
    const r = db.last
    if (!r) return summary()
    const n = r.list.length
    const missed = misses(r).length
    const ok = n - missed
    const blank = r.answers.filter((v) => v === -1).length
    const score = ((10 * ok) / n).toLocaleString('es-ES', { maximumFractionDigits: 2 })
    const prioritizeRetry = missed > 0 && (r.exam || r.label === 'Repaso de fallos' || missed > ok)
    const nextClass = prioritizeRetry ? 'light' : 'primary'
    const next = r.exam
      ? button('Otro simulacro (' + n + ')', 'mock:' + n, nextClass)
      : validPlan(r.plan, sections, data.length)
        ? button('Otra tanda a medida', 'edit-plan', nextClass, 'aria-haspopup="dialog"')
        : r.chapter != null
          ? button('Otra tanda de ' + (TOPICS[r.chapter] ?? ''), 'chapter:' + r.chapter, nextClass)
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
  <div class="bar${n > 30 ? ' many' : ''}" aria-hidden="true">${r.list.map((k, i) => `<i class="${r.answers[i] === -1 ? 'blank' : r.answers[i] === Q[k]?.answer ? 'hit' : 'miss'}"></i>`).join('')}</div>
  <p>${countText(missed - blank, 'error', 'errores')} · ${blank} en blanco${n === 10 ? '' : ' · ' + score + '/10'}</p>
  <div class="result-actions">
    ${mainButtons}${button('Volver a hoy', 'nav:home', 'light')}
  </div>
  <div class="subhead"><h2>Corrección</h2>${missed && ok ? button('Solo fallos y blancos', 'mistakes', 'toggle-errors', 'aria-pressed="false"') : ''}</div>
  ${r.list
    .map((k, i) => {
      const q = Q[k]
      const ans = r.answers[i]
      return q && ans !== undefined ? correction(q, ans) : ''
    })
    .join('')}</section>`
  }
  function log(r: QuizRun, q: number, v: number): void {
    db.log.push({ id: r.id + '-' + q, q, v, t: Date.now(), run: r.id, exam: r.exam })
  }

  // Navegación y eventos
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
    const headerHtml = `<header class="top${quiz ? ' quiz-top' : ''}"><div class="identity">${title()}<div class="id-tools">${!quiz ? settingsButton() : ''}${themeButton()}</div></div>${nav()}</header>`
    const viewRenderers: Record<Exclude<ViewName, 'quiz'>, () => string> = {
      home: summary,
      errors: reviews,
      stats,
      exam: examPage,
      result: recap
    }
    const pageHtml = view === 'quiz' ? summary() : viewRenderers[view]()
    root.innerHTML =
      (msg ? `<p class="notice" role="status">${esc(msg)}</p>` : '') +
      (quiz
        ? (!focusMode ? headerHtml : '') + question() + (!focusMode ? footer(' quiz-foot') : '')
        : `${headerHtml}<main class="${view === 'home' ? 'wide' : view === 'stats' ? 'progress' : ''}">
 ${r && view !== 'home' ? `<div class="resume"><div><b>${esc(r.label)} en pausa</b><small>Pregunta ${r.i + 1} de ${r.list.length}</small></div>${button('Continuar', 'resume', 'resume-go')}${button(ico('close'), 'cancel', 'icon', 'aria-label="Cerrar tanda"')}</div>` : ''}
 ${pageHtml}</main>${footer()}`)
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
      el.outerHTML = themeButton(el.classList.contains('only-m') ? 'only-m' : '')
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
      btn.outerHTML = marker(q)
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
    if (!r.exam) log(r, q, k)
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
        end()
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
    retry: () => begin({ pool: items() }),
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

  // El enlace abre Repaso con la pregunta cerrada. Solo Practicar puede iniciar una tanda.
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
