import { useRef, useState } from 'react'
import { GUIDE_DEFAULTS, TOPICS } from '../catalog/topics.ts'
import { chapterRangeLabel, chaptersForMode, compactRange, sameList } from '../state/scope.ts'
import type { Question, ScopeConfig, ScopeMode } from '../types.ts'
import { countText } from '../utils/format.ts'
import { ModalDialog } from './ModalDialog.tsx'
import { BTN_HOVER, SUBHEAD } from './ui.ts'

export function SettingsDialog({
  scope,
  availableChapters,
  hasP1,
  totalQuestions,
  chapterQuestions,
  onApply,
  onClose
}: {
  scope: ScopeConfig
  availableChapters: readonly number[]
  hasP1: boolean
  totalQuestions: number
  chapterQuestions: ReadonlyMap<number, Question[]>
  onApply: (next: ScopeConfig) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<ScopeConfig>(() => ({
    mode: scope.mode,
    p1: scope.p1.slice(),
    p2: scope.p2.slice(),
    custom: scope.custom.slice()
  }))
  const [editingDefault, setEditingDefault] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const modes: ScopeMode[] = hasP1 ? ['all', 'p1', 'p2', 'custom'] : ['all', 'p2', 'custom']
  const avail = chaptersForMode(draft.mode, draft, availableChapters)
  const qCount = avail.reduce((sum, k) => sum + (chapterQuestions.get(k)?.length ?? 0), 0)
  const invalid = !avail.length

  function modeMeta(mode: ScopeMode): { title: string; sub: string; edited: boolean } {
    const modeAvail = chaptersForMode(mode, draft, availableChapters)
    const count = modeAvail.reduce((sum, k) => sum + (chapterQuestions.get(k)?.length ?? 0), 0)
    if (mode === 'all') {
      return {
        title: 'Todo',
        sub: `${compactRange(availableChapters)} · ${totalQuestions} preg.`,
        edited: false
      }
    }
    if (mode === 'p1' || mode === 'p2') {
      return {
        title: mode === 'p1' ? 'Parcial 1' : 'Parcial 2',
        sub: modeAvail.length
          ? `${compactRange(modeAvail)} · ${count} preg.`
          : 'Sin temas cargados',
        edited: !sameList(draft[mode], GUIDE_DEFAULTS[mode])
      }
    }
    return {
      title: 'Personalizado',
      sub: modeAvail.length ? `${compactRange(modeAvail)} · ${count} preg.` : 'Elige temas',
      edited: false
    }
  }

  function toggleChapter(targetKey: 'p1' | 'p2' | 'custom', k: number): void {
    setDraft((prev) => {
      const set = new Set(prev[targetKey])
      if (set.has(k)) set.delete(k)
      else set.add(k)
      return { ...prev, [targetKey]: [...set].sort((a, b) => a - b) }
    })
  }

  function renderChecklist(targetKey: 'p1' | 'p2' | 'custom') {
    const selected = new Set(draft[targetKey])
    return (
      <div
        className="mt-2.5 rounded-[12px] overflow-hidden border border-line bg-surface dark:bg-[#17273f]"
        role="group"
        aria-label="Temas incluidos"
      >
        {availableChapters.map((k) => (
          <label
            key={k}
            className="flex items-center gap-[11px] min-h-[44px] py-1.5 px-3.5 cursor-pointer border-b border-line last:border-b-0 text-[0.93rem] font-semibold hover:bg-tint"
          >
            <input
              type="checkbox"
              checked={selected.has(k)}
              onChange={() => toggleChapter(targetKey, k)}
            />
            <span className="text-[0.875rem] text-blue min-w-[21px]">
              {String(k).padStart(2, '0')}
            </span>
            <span className="flex-1 min-w-0">{TOPICS[k] ?? ''}</span>
            <span className="text-[0.86rem] text-muted font-semibold">
              {chapterQuestions.get(k)?.length ?? 0}
            </span>
          </label>
        ))}
      </div>
    )
  }

  function handleRadioKeyDown(e: React.KeyboardEvent, idx: number): void {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
    const nextMode = modes[(idx + step + modes.length) % modes.length]
    if (!nextMode) return
    setDraft((prev) => ({ ...prev, mode: nextMode }))
    setEditingDefault(false)
    requestAnimationFrame(() => {
      dialogRef.current
        ?.querySelector<HTMLElement>(`[data-mode="${nextMode}"]`)
        ?.focus({ preventScroll: true })
    })
  }

  const allCustomSelected = availableChapters.every((k) => draft.custom.includes(k))

  return (
    <ModalDialog
      title="Configuración de temario"
      titleId="settings-title"
      className="builder settings-dialog"
      headClassName="pb-3 border-b border-line"
      dialogRef={dialogRef}
      onClose={onClose}
    >
      <div className="pick-scroll min-h-0 flex-[0_1_auto] overflow-y-auto overscroll-contain [scrollbar-width:thin] px-(--gutter) py-3.5">
        <div
          className={`grid gap-2.5 max-[480px]:grid-cols-1 ${
            modes.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
          }`}
          role="radiogroup"
          aria-label="Modo de temario"
        >
          {modes.map((m, idx) => {
            const meta = modeMeta(m)
            const active = draft.mode === m
            return (
              <button
                key={m}
                type="button"
                role="radio"
                data-mode={m}
                aria-checked={active}
                className={`min-h-[74px] flex-col items-start justify-center text-left gap-[3px] px-3.5 py-3 rounded-[12px] border-[1.5px] ${
                  active
                    ? 'border-blue bg-accent-bg text-blue hover:bg-accent-bg hover:border-blue hover:text-blue'
                    : 'border-line bg-surface dark:bg-[#17273f] text-ink hover:bg-tint hover:border-[#aac4f5] hover:text-ink dark:hover:bg-[#1f3352] dark:hover:border-[#4f78bd] dark:hover:text-ink'
                }`}
                onClick={() => {
                  setDraft((prev) => ({ ...prev, mode: m }))
                  setEditingDefault(false)
                }}
                onKeyDown={(e) => handleRadioKeyDown(e, idx)}
              >
                <b className="inline-flex items-center gap-[7px] text-[0.96rem] font-[740] flex-wrap">
                  {meta.title}
                  {meta.edited && (
                    <span className="text-[0.74rem] font-bold px-[7px] py-[1px] rounded-full bg-[#ffe0cc] text-[#823611] dark:bg-[#5c341d] dark:text-[#ffc89c]">
                      Editado
                    </span>
                  )}
                </b>
                <small className={`text-[0.8rem] ${active ? 'text-blue' : 'text-muted'}`}>
                  {meta.sub}
                </small>
              </button>
            )
          })}
        </div>

        {draft.mode === 'all' && (
          <p className="mt-4 mb-0 text-[0.9rem] leading-[1.5] text-muted">
            Todos los temas activos. Cambiar de filtro conserva tu progreso.
          </p>
        )}

        {(draft.mode === 'p1' || draft.mode === 'p2') &&
          (() => {
            const keyName = draft.mode
            const label = keyName === 'p1' ? 'Parcial 1' : 'Parcial 2'
            const isEdited = !sameList(draft[keyName], GUIDE_DEFAULTS[keyName])
            return (
              <div className="mt-4 pt-3.5 border-t border-line">
                <div className="flex items-center justify-between gap-2.5 flex-wrap">
                  <b className="text-[0.92rem] text-ink">
                    {label}: {avail.length ? chapterRangeLabel(avail) : 'sin temas disponibles'}
                  </b>
                  <button
                    type="button"
                    className={`min-h-[44px] py-1 px-2.5 -my-1.5 -mr-2 rounded-[10px] text-blue text-[0.84rem] font-bold ${BTN_HOVER}`}
                    aria-expanded={editingDefault}
                    onClick={() => setEditingDefault((prev) => !prev)}
                  >
                    {editingDefault ? 'Ocultar edición' : 'Editar por defecto'}
                  </button>
                </div>
                {editingDefault && (
                  <>
                    {renderChecklist(keyName)}
                    <div className="flex items-center justify-between gap-2.5 flex-wrap mt-2.5">
                      <small>Adapta los temas si cambia la guía.</small>
                      {isEdited && (
                        <button
                          type="button"
                          className={`min-h-[44px] py-1 px-2.5 -my-1.5 -mr-2 rounded-[10px] text-blue text-[0.84rem] font-bold ${BTN_HOVER}`}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              [keyName]: GUIDE_DEFAULTS[keyName].slice()
                            }))
                          }
                        >
                          Restaurar guía oficial
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })()}

        {draft.mode === 'custom' && (
          <div className="mt-4 pt-3.5 border-t border-line">
            <div className="flex items-center justify-between gap-2.5 flex-wrap">
              <b className="text-[0.92rem] text-ink">Temas visibles</b>
              <button
                type="button"
                className={`min-h-[44px] py-1 px-2.5 -my-1.5 -mr-2 rounded-[10px] text-blue text-[0.84rem] font-bold ${BTN_HOVER}`}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    custom: allCustomSelected ? [] : availableChapters.slice()
                  }))
                }
              >
                {allCustomSelected ? 'Limpiar' : 'Todos'}
              </button>
            </div>
            {renderChecklist('custom')}
          </div>
        )}
      </div>

      <div className="builder-foot flex-none px-(--gutter) pt-4 pb-[calc(20px+env(safe-area-inset-bottom))] border-t border-line max-[600px]:pt-3 max-[600px]:pb-[calc(14px+env(safe-area-inset-bottom))]">
        <div className={`${SUBHEAD} mb-3`}>
          <b>Activos</b>
          <span
            role="status"
            className={`text-[0.875rem] ${invalid ? 'text-red font-[680]' : 'text-muted'}`}
          >
            {invalid
              ? 'Elige al menos 1 tema disponible'
              : `${countText(avail.length, 'tema')} · ${countText(qCount, 'pregunta')}`}
          </span>
        </div>
        <button
          type="button"
          className="w-full min-h-[54px] font-[780] text-[1.05rem] bg-orange text-[#152139] hover:bg-[#ffa87c] hover:text-[#152139] focus-visible:outline-[3px] focus-visible:outline-[#152139] focus-visible:-outline-offset-[5px] disabled:opacity-100 disabled:bg-tint disabled:text-muted max-[600px]:text-[1rem]"
          disabled={invalid}
          onClick={() => {
            onApply({
              mode: draft.mode,
              p1: draft.p1.slice(),
              p2: draft.p2.slice(),
              custom: draft.custom.slice()
            })
            dialogRef.current?.close()
          }}
        >
          Aplicar temario
        </button>
      </div>
    </ModalDialog>
  )
}
