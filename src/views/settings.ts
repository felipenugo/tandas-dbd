import { GUIDE_DEFAULTS, TOPICS } from '../catalog/topics.ts'
import { chapterRangeLabel, chaptersForMode, compactRange, sameList } from '../state/scope.ts'
import { button, ico } from '../ui/icons.ts'
import { countText, esc } from '../utils/format.ts'
import type { Question, ScopeConfig, ScopeMode } from '../types.ts'

const isScopeMode = (v: string): v is ScopeMode =>
  v === 'all' || v === 'p1' || v === 'p2' || v === 'custom'

export interface SettingsDialogOptions {
  scope: ScopeConfig
  availableChapters: readonly number[]
  hasP1: boolean
  totalQuestions: number
  chapterQuestions: ReadonlyMap<number, Question[]>
  onApply: (next: ScopeConfig) => void
}

export function openSettingsDialog(opts: SettingsDialogOptions): void {
  const draft: ScopeConfig = {
    mode: opts.scope.mode,
    p1: opts.scope.p1.slice(),
    p2: opts.scope.p2.slice(),
    custom: opts.scope.custom.slice()
  }
  let editingDefault = false
  const dialog = document.createElement('dialog')
  dialog.className = 'builder settings-dialog'
  dialog.setAttribute('aria-labelledby', 'settings-title')
  document.body.append(dialog)

  function modeMeta(mode: ScopeMode): { title: string; sub: string; edited: boolean } {
    const avail = chaptersForMode(mode, draft, opts.availableChapters)
    const qCount = avail.reduce((sum, k) => sum + (opts.chapterQuestions.get(k)?.length ?? 0), 0)
    if (mode === 'all') {
      return {
        title: 'Todo',
        sub: `${compactRange(opts.availableChapters)} · ${opts.totalQuestions} preg.`,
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
    return `<div class="scope-list" role="group" aria-label="Temas incluidos">${opts.availableChapters
      .map(
        (k) => `<label class="scope-item">
          <input type="checkbox" data-scope-ch="${k}" data-scope-target="${targetKey}" ${selected.has(k) ? 'checked' : ''}>
          <span class="topic-num">${String(k).padStart(2, '0')}</span>
          <span class="grow">${esc(TOPICS[k] ?? '')}</span>
          <span class="part-n">${opts.chapterQuestions.get(k)?.length ?? 0}</span>
        </label>`
      )
      .join('')}</div>`
  }

  function renderSettings(): void {
    const modes: ScopeMode[] = opts.hasP1 ? ['all', 'p1', 'p2', 'custom'] : ['all', 'p2', 'custom']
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

    const avail = chaptersForMode(draft.mode, draft, opts.availableChapters)
    const qCount = avail.reduce((sum, k) => sum + (opts.chapterQuestions.get(k)?.length ?? 0), 0)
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
      const allSelected = opts.availableChapters.every((k) => draft.custom.includes(k))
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
      draft.custom = opts.availableChapters.slice()
      renderSettings()
      dialog.querySelector<HTMLElement>('[data-s="custom-clear"]')?.focus({ preventScroll: true })
    } else if (action === 'custom-clear') {
      draft.custom = []
      renderSettings()
      dialog.querySelector<HTMLElement>('[data-s="custom-all"]')?.focus({ preventScroll: true })
    } else if (action === 'apply') {
      opts.onApply({
        mode: draft.mode,
        p1: draft.p1.slice(),
        p2: draft.p2.slice(),
        custom: draft.custom.slice()
      })
      dialog.close()
    }
  })
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  renderSettings()
  dialog.showModal()
}
