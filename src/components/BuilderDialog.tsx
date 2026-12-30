import { useEffect, useMemo, useRef, useState } from 'react'
import { SECTION_NAMES, sectionCode, TOPICS } from '../catalog/topics.ts'
import { compactRange } from '../state/scope.ts'
import { validPlan } from '../state/storage.ts'
import type { ChapterGroup, Question, QuizPlan, ScopeConfig, SectionInfo } from '../types.ts'
import { countText } from '../utils/format.ts'
import { Icon } from './Icons.tsx'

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

function ChapterCheckbox({
  checked,
  indeterminate,
  ariaLabel,
  onChange
}: {
  checked: boolean
  indeterminate: boolean
  ariaLabel: string
  onChange: (nextChecked: boolean) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.checked)}
    />
  )
}

export interface BuilderStartOptions {
  pool: Question[]
  count: number
  label: string
  plan: QuizPlan
  chapter: number | null
}

export function BuilderDialog({
  data,
  chapters,
  chapterQuestions,
  sections,
  activeChapters,
  scope,
  chapter,
  previous,
  onStart,
  onClose
}: {
  data: readonly Question[]
  chapters: readonly ChapterGroup[]
  chapterQuestions: ReadonlyMap<number, Question[]>
  sections: ReadonlyMap<string, SectionInfo>
  activeChapters: readonly number[]
  scope: ScopeConfig
  chapter?: number | null
  previous?: QuizPlan
  onStart: (opts: BuilderStartOptions) => void
  onClose: () => void
}) {
  const visibleChapters = useMemo(() => {
    const activeSet = new Set(activeChapters)
    if (chapter != null) activeSet.add(chapter)
    return chapters.filter((g) => activeSet.has(g.k))
  }, [activeChapters, chapter, chapters])

  const visibleKeys = useMemo(() => visibleChapters.map((g) => g.k), [visibleChapters])
  const p2Subset = useMemo(
    () => visibleKeys.filter((k) => scope.p2.includes(k)),
    [visibleKeys, scope.p2]
  )
  const visibleCodes = useMemo(
    () => new Set(visibleChapters.flatMap((g) => g.parts.map((s) => s.code))),
    [visibleChapters]
  )
  const visibleTotal = useMemo(
    () => visibleChapters.reduce((sum, g) => sum + (chapterQuestions.get(g.k)?.length ?? 0), 0),
    [visibleChapters, chapterQuestions]
  )

  const initialSelected = useMemo(() => {
    const chapterEntry = chapter != null ? chapters.find((g) => g.k === chapter) : undefined
    if (chapterEntry) return new Set(chapterEntry.parts.map((s) => s.code))
    if (validPlan(previous, sections, data.length)) {
      return new Set(previous.codes.filter((c) => visibleCodes.has(c)))
    }
    return new Set<string>()
  }, [chapter, chapters, data.length, previous, sections, visibleCodes])

  const initialSizeState = useMemo<{ size: number | 'all' | 'other'; custom: string }>(() => {
    if (chapter == null && validPlan(previous, sections, data.length)) {
      if (previous.size === 'all' || SIZES.includes(previous.size)) {
        return { size: previous.size, custom: '' }
      }
      return { size: 'other', custom: String(previous.size) }
    }
    return { size: 5, custom: '' }
  }, [chapter, data.length, previous, sections])

  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(initialSelected)
  const [size, setSize] = useState<number | 'all' | 'other'>(initialSizeState.size)
  const [customSize, setCustomSize] = useState<string>(initialSizeState.custom)
  const [expanded, setExpanded] = useState<Set<number>>(() => {
    if (chapter != null) return new Set([chapter])
    const partial = visibleChapters.filter((g) => {
      const n = g.parts.filter((s) => initialSelected.has(s.code)).length
      return n > 0 && n < g.parts.length
    })
    return partial.length === 1 && partial[0] ? new Set([partial[0].k]) : new Set()
  })

  const dialogRef = useRef<HTMLDialogElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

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

  const totalSelected = useMemo(() => {
    let sum = 0
    for (const code of selectedCodes) {
      sum += sections.get(code)?.count ?? 0
    }
    return sum
  }, [selectedCodes, sections])

  const effectiveSize: number | 'all' | 'other' =
    totalSelected > 0 && typeof size === 'number' && size > totalSelected ? 'all' : size
  const { amount, invalid } = readSize(
    effectiveSize === 'other' ? customSize.trim() : effectiveSize,
    totalSelected
  )

  const p2Set = useMemo(() => new Set(p2Subset), [p2Subset])
  const isP2Exact = visibleChapters.every((g) => {
    const checkedParts = g.parts.filter((s) => selectedCodes.has(s.code)).length
    return p2Set.has(g.k) ? checkedParts === g.parts.length : checkedParts === 0
  })

  function toggleChapter(group: ChapterGroup, nextChecked: boolean): void {
    setSelectedCodes((prev) => {
      const next = new Set(prev)
      for (const part of group.parts) {
        if (nextChecked) next.add(part.code)
        else next.delete(part.code)
      }
      return next
    })
  }

  function togglePart(code: string): void {
    setSelectedCodes((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }

  function toggleExpand(k: number, btn: HTMLButtonElement): void {
    setExpanded((prev) => {
      const next = new Set(prev)
      const opening = !next.has(k)
      if (opening) next.add(k)
      else next.delete(k)
      if (opening) {
        requestAnimationFrame(() => {
          const list = listRef.current
          const parent = btn.parentElement
          if (!list || !parent) return
          const area = list.getBoundingClientRect()
          const bounds = parent.getBoundingClientRect()
          if (bounds.bottom > area.bottom || bounds.top < area.top) {
            list.scrollTop += bounds.top - area.top
          }
        })
      }
      return next
    })
  }

  function handleBulk(mode: 'core' | 'all' | 'reset'): void {
    if (mode === 'all') {
      setSelectedCodes(new Set(visibleCodes))
      return
    }
    if (mode === 'core') {
      const next = new Set<string>()
      for (const g of visibleChapters) {
        if (p2Set.has(g.k)) for (const p of g.parts) next.add(p.code)
      }
      setSelectedCodes(next)
      return
    }
    setSelectedCodes(new Set())
    setCustomSize('')
    setSize(5)
  }

  function handleStart(): void {
    if (!totalSelected || invalid) return
    const codes = [...selectedCodes]
    const pool = data.filter((q) => selectedCodes.has(sectionCode(q)))
    const first = pool[0]
    if (!first) return
    const singleChapter = pool.every((q) => q.chapter === first.chapter)
    const label = singleChapter
      ? (TOPICS[first.chapter] ?? 'Tanda personalizada')
      : 'Tanda personalizada'
    onStart({
      pool,
      count: amount,
      label,
      plan: { codes, size: effectiveSize === 'all' ? 'all' : amount },
      chapter: singleChapter ? first.chapter : null
    })
    dialogRef.current?.close()
  }

  const showP2Btn = p2Subset.length > 0 && p2Subset.length < visibleChapters.length
  const availabilityText = invalid
    ? totalSelected === 1
      ? 'Solo hay 1 disponible'
      : `Elige entre 1 y ${totalSelected}`
    : countText(totalSelected, 'disponible')

  return (
    <dialog
      ref={dialogRef}
      className="builder"
      aria-labelledby="builder-title"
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
        <h2 id="builder-title">Personalizar tanda</h2>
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
      <div className="bulk">
        {showP2Btn && (
          <button
            type="button"
            aria-pressed={isP2Exact}
            aria-label={`Seleccionar solo los temas de Parcial 2: ${compactRange(p2Subset)}`}
            onClick={() => handleBulk('core')}
          >
            Parcial 2 ({compactRange(p2Subset)})
          </button>
        )}
        <button
          type="button"
          aria-pressed={totalSelected === visibleTotal}
          aria-label="Seleccionar todos los temas visibles"
          onClick={() => handleBulk('all')}
        >
          Todos
        </button>
        <button
          type="button"
          disabled={!totalSelected && !customSize}
          onClick={() => handleBulk('reset')}
        >
          Limpiar
        </button>
      </div>
      <div ref={listRef} className="pick-scroll" role="group" aria-label="Temas y subtemas">
        {visibleChapters.map((group) => {
          const chTotal = chapterQuestions.get(group.k)?.length ?? 0
          const checkedParts = group.parts.filter((s) => selectedCodes.has(s.code))
          const chCount = checkedParts.reduce((sum, s) => sum + s.count, 0)
          const isAll = chCount === chTotal && chTotal > 0
          const isIndeterminate = chCount > 0 && chCount < chTotal
          const isOpen = expanded.has(group.k)
          return (
            <div key={group.k} className="pick-group">
              <label className="whole">
                <ChapterCheckbox
                  checked={isAll}
                  indeterminate={isIndeterminate}
                  ariaLabel={`Todo el tema ${group.k}. ${TOPICS[group.k] ?? ''}`}
                  onChange={(nextChecked) => toggleChapter(group, nextChecked)}
                />
              </label>
              <button
                type="button"
                className="unfold"
                aria-expanded={isOpen}
                aria-controls={`parts-${group.k}`}
                onClick={(e) => toggleExpand(group.k, e.currentTarget)}
              >
                <span className="topic-num">{group.k}</span>
                <span className="grow">
                  {TOPICS[group.k] ?? ''}
                  {isIndeterminate && (
                    <small className="selection">
                      {checkedParts.map((p) => p.code).join(' · ')}
                    </small>
                  )}
                </span>
                <span
                  className="tally"
                  aria-label={`${chCount} de ${chTotal} preguntas seleccionadas`}
                >
                  {chCount ? `${chCount}/${chTotal}` : chTotal}
                </span>
                <Icon name="back" />
              </button>
              <div id={`parts-${group.k}`} className="parts" hidden={!isOpen}>
                {group.parts.map((s) => (
                  <label key={s.code}>
                    <input
                      type="checkbox"
                      value={s.code}
                      checked={selectedCodes.has(s.code)}
                      onChange={() => togglePart(s.code)}
                    />
                    <span className="part-num">{s.code}</span>
                    <span className="grow" title={s.title}>
                      {SECTION_NAMES[s.code] || s.title}
                    </span>
                    <span className="part-n">{s.count}</span>
                  </label>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <div className="builder-foot">
        <div className="subhead">
          <b>Preguntas</b>
          <span id="available" role="status">
            {availabilityText}
          </span>
        </div>
        <div className="amount" role="group" aria-label="Número de preguntas">
          {SIZES.map((n) => (
            <button
              key={String(n)}
              type="button"
              data-size={String(n)}
              disabled={!totalSelected || (n !== 'all' && n > totalSelected)}
              aria-pressed={!!totalSelected && String(n) === String(effectiveSize)}
              onClick={() => {
                setCustomSize('')
                setSize(n)
              }}
            >
              {n === 'all' ? 'Todas' : n}
            </button>
          ))}
          <input
            type="text"
            inputMode="numeric"
            enterKeyHint="done"
            id="custom-size"
            placeholder="Otra"
            aria-label="Otra cantidad"
            aria-describedby="available"
            aria-invalid={invalid}
            disabled={!totalSelected}
            autoComplete="off"
            value={customSize}
            onChange={(e) => {
              setCustomSize(e.target.value)
              setSize('other')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleStart()
              }
            }}
          />
        </div>
        <button
          type="button"
          className="primary"
          disabled={!totalSelected || invalid}
          onClick={handleStart}
        >
          {!totalSelected
            ? 'Selecciona un tema o subtema'
            : invalid
              ? 'Revisa la cantidad'
              : `Empezar ${countText(amount, 'pregunta')}`}
        </button>
      </div>
    </dialog>
  )
}
