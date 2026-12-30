import { useRef } from 'react'
import { SECTION_NAMES, sectionCode, TOPICS } from '../catalog/topics.ts'
import { Icon, SearchIcon, StudyStamp } from '../components/Icons.tsx'
import { SolutionCard } from '../components/SolutionBlock.tsx'
import { getEntry } from '../state/progress.ts'
import type { ProgressMap, Question, ReviewFilter } from '../types.ts'
import { countText, shortDate } from '../utils/format.ts'

const GROUPS: Record<ReviewFilter, string> = {
  wrong: 'Fallos',
  due: 'Pendientes',
  pins: 'Guardadas',
  all: 'Historial'
}
const TAB_KEYS: readonly ReviewFilter[] = ['wrong', 'due', 'pins', 'all']

export function ReviewView({
  data,
  pool,
  filter,
  query,
  hasRun,
  map,
  items,
  countFor,
  isSeen,
  isPinned,
  onQueryChange,
  onFilterChange,
  onRetryItems,
  onPracticeSingle,
  onTogglePin,
  onStartDaily
}: {
  data: readonly Question[]
  pool: readonly Question[]
  filter: ReviewFilter
  query: string
  hasRun: boolean
  map: ProgressMap
  items: Question[]
  countFor: (f: ReviewFilter) => number
  isSeen: (q: Question) => boolean
  isPinned: (q: Question) => boolean
  onQueryChange: (val: string) => void
  onFilterChange: (f: ReviewFilter) => void
  onRetryItems: () => void
  onPracticeSingle: (qid: number) => void
  onTogglePin: (qid: number) => void
  onStartDaily: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const searching = !!query.trim()
  const qs = searching
    ? items
    : items.slice().sort((a, b) => getEntry(map, b.id).last - getEntry(map, a.id).last)

  function renderEmpty() {
    if (searching) {
      const ids = data.map((q) => q.id)
      return (
        <section className="review-empty">
          <StudyStamp kind="search" />
          <h2>Sin resultados</h2>
          <p>
            Prueba un número ({Math.min(...ids)}–{Math.max(...ids)}) u otra palabra.
          </p>
          <button
            type="button"
            className="light"
            onClick={() => {
              onQueryChange('')
              inputRef.current?.focus()
            }}
          >
            Borrar búsqueda
          </button>
        </section>
      )
    }
    const seenInScope = pool.filter(isSeen)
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
    return (
      <section className="review-empty">
        <StudyStamp kind={filter} />
        <h2>{heading}</h2>
        <p>{detail}</p>
        {!hasRun && (
          <button type="button" className="light" onClick={onStartDaily}>
            Empezar 5 preguntas
          </button>
        )}
      </section>
    )
  }

  return (
    <>
      <h1>Repaso</h1>
      <div className="finder">
        <SearchIcon />
        <input
          ref={inputRef}
          id="find"
          type="search"
          autoComplete="off"
          aria-label="Buscar en todo el banco por número, tema, subtema o texto"
          placeholder="Número, tema o subtema"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
        <button
          type="button"
          className="icon"
          aria-label="Borrar búsqueda"
          onClick={() => {
            onQueryChange('')
            inputRef.current?.focus()
          }}
        >
          <Icon name="close" />
        </button>
      </div>
      <div id="review-list">
        {searching ? (
          <p role="status">{countText(qs.length, 'resultado')} en todo el banco</p>
        ) : (
          <div className="segments tabs">
            {TAB_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={k === filter ? 'on' : undefined}
                aria-pressed={filter === k}
                onClick={() => onFilterChange(k)}
              >
                {GROUPS[k]}
                <span className="seg-n">{countFor(k)}</span>
              </button>
            ))}
          </div>
        )}

        {qs.length ? (
          <button type="button" className="primary" onClick={onRetryItems}>
            Practicar {countText(Math.min(qs.length, 5), 'pregunta')}
          </button>
        ) : (
          renderEmpty()
        )}

        {qs.map((q) => {
          const v = getEntry(map, q.id).choice ?? -1
          const section = searching ? ` · ${SECTION_NAMES[sectionCode(q)] || q.section}` : ''
          const pinned = isPinned(q)
          const seenQ = isSeen(q)
          return (
            <details key={q.id} data-q={q.id}>
              <summary>
                <small>
                  #{q.id} · {TOPICS[q.chapter] ?? ''}
                  {section}
                  {pinned ? ' · Guardada' : ''}
                </small>
                <span lang="ca">{q.question}</span>
              </summary>
              {seenQ ? <SolutionCard question={q} choice={v} review /> : <p>Sin responder</p>}
              <div className="review-actions">
                <button type="button" className="light" onClick={() => onPracticeSingle(q.id)}>
                  {seenQ ? 'Reintentar' : 'Practicar'}
                </button>
                <button type="button" className="light" onClick={() => onTogglePin(q.id)}>
                  <Icon name="pin" filled={pinned} />
                  {pinned ? 'Quitar marca' : 'Guardar'}
                </button>
              </div>
            </details>
          )
        })}
      </div>
    </>
  )
}
