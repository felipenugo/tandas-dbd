import { useEffect, useRef, useState } from 'react'
import { GUIDE_DEFAULTS, TOPICS } from '../catalog/topics.ts'
import { chapterRangeLabel, chaptersForMode, compactRange, sameList } from '../state/scope.ts'
import type { Question, ScopeConfig, ScopeMode } from '../types.ts'
import { countText } from '../utils/format.ts'
import { Icon } from './Icons.tsx'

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

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const handleClose = () => onClose()
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      if (dialog.open) dialog.close()
    }
  }, [onClose])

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
      <div className="scope-list" role="group" aria-label="Temas incluidos">
        {availableChapters.map((k) => (
          <label key={k} className="scope-item">
            <input
              type="checkbox"
              checked={selected.has(k)}
              onChange={() => toggleChapter(targetKey, k)}
            />
            <span className="topic-num">{String(k).padStart(2, '0')}</span>
            <span className="grow">{TOPICS[k] ?? ''}</span>
            <span className="part-n">{chapterQuestions.get(k)?.length ?? 0}</span>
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
    <dialog
      ref={dialogRef}
      className="builder settings-dialog"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target !== dialogRef.current) return
        const bounds = dialogRef.current.getBoundingClientRect()
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        ) {
          dialogRef.current.close()
        }
      }}
    >
      <div className="builder-head">
        <h2 id="settings-title">Configuración de temario</h2>
        <button
          type="button"
          className="icon"
          aria-label="Cerrar"
          autoFocus
          onClick={() => dialogRef.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="pick-scroll settings-scroll">
        <div
          className={`scope-grid${modes.length === 3 ? ' cols-3' : ''}`}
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
                className={`scope-card${active ? ' on' : ''}`}
                onClick={() => {
                  setDraft((prev) => ({ ...prev, mode: m }))
                  setEditingDefault(false)
                }}
                onKeyDown={(e) => handleRadioKeyDown(e, idx)}
              >
                <b>
                  {meta.title}
                  {meta.edited && <span className="scope-badge">Editado</span>}
                </b>
                <small>{meta.sub}</small>
              </button>
            )
          })}
        </div>

        {draft.mode === 'all' && (
          <p className="scope-summary-text">
            Todos los temas activos. Cambiar de filtro conserva tu progreso.
          </p>
        )}

        {(draft.mode === 'p1' || draft.mode === 'p2') &&
          (() => {
            const keyName = draft.mode
            const label = keyName === 'p1' ? 'Parcial 1' : 'Parcial 2'
            const isEdited = !sameList(draft[keyName], GUIDE_DEFAULTS[keyName])
            return (
              <div className="scope-panel">
                <div className="scope-panel-head">
                  <b>
                    {label}: {avail.length ? chapterRangeLabel(avail) : 'sin temas disponibles'}
                  </b>
                  <button
                    type="button"
                    className="scope-link"
                    aria-expanded={editingDefault}
                    onClick={() => setEditingDefault((prev) => !prev)}
                  >
                    {editingDefault ? 'Ocultar edición' : 'Editar por defecto'}
                  </button>
                </div>
                {editingDefault && (
                  <>
                    {renderChecklist(keyName)}
                    <div className="scope-panel-foot">
                      <small>Adapta los temas si cambia la guía.</small>
                      {isEdited && (
                        <button
                          type="button"
                          className="scope-link"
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
          <div className="scope-panel">
            <div className="scope-panel-head">
              <b>Temas visibles</b>
              <button
                type="button"
                className="scope-link"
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
      <div className="builder-foot">
        <div className="subhead">
          <b>Activos</b>
          <span role="status" className={invalid ? 'scope-err' : undefined}>
            {invalid
              ? 'Elige al menos 1 tema disponible'
              : `${countText(avail.length, 'tema')} · ${countText(qCount, 'pregunta')}`}
          </span>
        </div>
        <button
          type="button"
          className="primary"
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
    </dialog>
  )
}
