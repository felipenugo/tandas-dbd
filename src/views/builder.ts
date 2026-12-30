import { SECTION_NAMES, sectionCode, TOPICS } from '../catalog/topics.ts'
import { compactRange } from '../state/scope.ts'
import { validPlan } from '../state/storage.ts'
import { button, ico } from '../ui/icons.ts'
import { countText, esc } from '../utils/format.ts'
import type { ChapterGroup, Question, QuizPlan, ScopeConfig, SectionInfo } from '../types.ts'

interface BuilderRow {
  k: number
  total: number
  whole: HTMLInputElement
  row: HTMLButtonElement
  block: HTMLElement
  boxes: HTMLInputElement[]
}

const SIZES: ReadonlyArray<number | 'all'> = [5, 10, 20, 'all']

export function readSize(
  value: string | number,
  total: number
): { amount: number; invalid: boolean } {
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
   ${SIZES.map((n) => button(n === 'all' ? 'Todas' : n, 'size:' + n)).join('')}
   <input type="text" inputmode="numeric" enterkeyhint="done" id="custom-size" placeholder="Otra" aria-label="Otra cantidad" aria-describedby="available" autocomplete="off">
  </div>
  ${button('Elige al menos un subtema', 'go', 'primary')}
 </div>`
}

function updateChapter(group: BuilderRow, sections: ReadonlyMap<string, SectionInfo>): number {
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

export interface BuilderDialogOptions {
  data: readonly Question[]
  chapters: readonly ChapterGroup[]
  chapterQuestions: ReadonlyMap<number, Question[]>
  sections: ReadonlyMap<string, SectionInfo>
  activeChapters: readonly number[]
  scope: ScopeConfig
  chapter?: number | null
  previous?: QuizPlan
  onStart: (
    opts: {
      pool: Question[]
      count: number
      label: string
      plan: QuizPlan
      chapter: number | null
    },
    dialog: HTMLDialogElement
  ) => void
}

export function openBuilderDialog(opts: BuilderDialogOptions): void {
  const activeSet = new Set(opts.activeChapters)
  if (opts.chapter != null) activeSet.add(opts.chapter)
  const visibleChapters = opts.chapters.filter((g) => activeSet.has(g.k))
  const visibleKeys = visibleChapters.map((g) => g.k)
  const visibleCodes = new Set(visibleChapters.flatMap((g) => g.parts.map((s) => s.code)))
  const p2Subset = visibleKeys.filter((k) => opts.scope.p2.includes(k))
  const chapterEntry =
    opts.chapter != null ? opts.chapters.find((g) => g.k === opts.chapter) : undefined
  const preset = chapterEntry
    ? chapterEntry.parts.map((s) => s.code)
    : validPlan(opts.previous, opts.sections, opts.data.length)
      ? opts.previous.codes.filter((c) => visibleCodes.has(c))
      : []
  let size: number | 'all' | 'other' =
    opts.chapter == null && validPlan(opts.previous, opts.sections, opts.data.length)
      ? opts.previous.size
      : 5

  const dialog = document.createElement('dialog')
  dialog.className = 'builder'
  dialog.setAttribute('aria-labelledby', 'builder-title')
  dialog.innerHTML = builderMarkup(visibleChapters, p2Subset)
  document.body.append(dialog)

  const inputs = [...dialog.querySelectorAll<HTMLInputElement>('[data-part]')]
  const rows: BuilderRow[] = visibleChapters.map(({ k }) => ({
    k,
    total: opts.chapterQuestions.get(k)?.length ?? 0,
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
  if (size !== 'all' && !SIZES.includes(size)) {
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
    total = rows.reduce((sum, g) => sum + updateChapter(g, opts.sections), 0)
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
      const codeSet = new Set(codes)
      const pool = opts.data.filter((q) => codeSet.has(sectionCode(q)))
      const first = pool[0]
      if (!first) return
      const singleChapter = pool.every((q) => q.chapter === first.chapter)
      const label = singleChapter
        ? (TOPICS[first.chapter] ?? 'Tanda personalizada')
        : 'Tanda personalizada'
      opts.onStart(
        {
          pool,
          count: amount,
          label,
          plan: { codes, size: size === 'all' ? 'all' : amount },
          chapter: singleChapter ? first.chapter : null
        },
        dialog
      )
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
  if (opts.chapter != null) {
    const targetRow = rows.find((g) => g.k === opts.chapter)
    if (targetRow) revealGroup(list, targetRow, true)
  } else {
    const partial = rows.filter((g) => g.whole.indeterminate)
    if (partial.length === 1 && partial[0]) revealGroup(list, partial[0], true)
  }
}
