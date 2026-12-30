import { useRef } from 'react'
import { SECTION_NAMES, sectionCode, TOPICS } from '../catalog/topics.ts'
import { Icon, SearchIcon, StudyStamp } from '../components/Icons.tsx'
import { SolutionCard } from '../components/SolutionBlock.tsx'
import {
  BTN_ICON,
  BTN_LIGHT,
  BTN_PRIMARY,
  SEG_BADGE,
  SEG_BADGE_ON,
  SEG_BTN,
  SEG_BTN_OFF,
  SEG_BTN_ON,
  SEGMENTS_WRAP
} from '../components/ui.ts'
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
        <section className="mt-[clamp(24px,3vw,32px)] flex flex-col items-center text-center gap-2">
          <StudyStamp kind="search" />
          <h2 className="text-[clamp(1.08rem,2vw,1.23rem)] mt-1 mb-0">Sin resultados</h2>
          <p className="m-0 max-w-[48ch]">
            Prueba un número ({Math.min(...ids)}–{Math.max(...ids)}) u otra palabra.
          </p>
          <button
            type="button"
            className={`${BTN_LIGHT} mt-2`}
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
      <section className="mt-[clamp(24px,3vw,32px)] flex flex-col items-center text-center gap-2">
        <StudyStamp kind={filter} />
        <h2 className="text-[clamp(1.08rem,2vw,1.23rem)] mt-1 mb-0">{heading}</h2>
        <p className="m-0 max-w-[48ch]">{detail}</p>
        {!hasRun && (
          <button type="button" className={`${BTN_LIGHT} mt-2`} onClick={onStartDaily}>
            Empezar 5 preguntas
          </button>
        )}
      </section>
    )
  }

  return (
    <>
      <h1>Repaso</h1>
      <div className="flex items-center gap-2.5 py-0.5 pr-[3px] pl-3.5 border border-line rounded-[12px] bg-surface dark:bg-[#152339] text-muted mt-[18px] mb-3.5 focus-within:border-blue focus-within:outline-2 focus-within:outline-blue focus-within:outline-offset-1">
        <SearchIcon />
        <input
          ref={inputRef}
          id="find"
          type="search"
          autoComplete="off"
          aria-label="Buscar en todo el banco por número, tema, subtema o texto"
          placeholder="Número, tema o subtema"
          className="peer min-w-0 flex-1 h-[44px] font-[inherit] text-ink bg-transparent outline-0 border-0 p-0 placeholder:text-muted placeholder:opacity-100"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
        <button
          type="button"
          className={`${BTN_ICON} min-h-[44px] peer-placeholder-shown:invisible`}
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
          <p role="status" className="text-[0.94rem] mb-3.5">
            {countText(qs.length, 'resultado')} en todo el banco
          </p>
        ) : (
          <div className={`${SEGMENTS_WRAP} mt-0 max-[520px]:flex-wrap max-[520px]:gap-1`}>
            {TAB_KEYS.map((k) => {
              const on = k === filter
              return (
                <button
                  key={k}
                  type="button"
                  className={`${SEG_BTN} max-[520px]:flex-[1_1_calc(50%-4px)] ${
                    on ? SEG_BTN_ON : SEG_BTN_OFF
                  }`}
                  aria-pressed={on}
                  onClick={() => onFilterChange(k)}
                >
                  {GROUPS[k]}
                  <span className={on ? SEG_BADGE_ON : SEG_BADGE}>{countFor(k)}</span>
                </button>
              )
            })}
          </div>
        )}

        {qs.length ? (
          <button type="button" className={BTN_PRIMARY} onClick={onRetryItems}>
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
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`${BTN_LIGHT} flex-[1_0_auto] px-2.5 max-[365px]:text-[0.88rem]`}
                  onClick={() => onPracticeSingle(q.id)}
                >
                  {seenQ ? 'Reintentar' : 'Practicar'}
                </button>
                <button
                  type="button"
                  className={`${BTN_LIGHT} flex-[1_0_auto] px-2.5 max-[365px]:text-[0.88rem]`}
                  onClick={() => onTogglePin(q.id)}
                >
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
