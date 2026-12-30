import { SECTION_NAMES, sectionCode, TOPICS } from '../catalog/topics.ts'
import { getEntry } from '../state/progress.ts'
import { button, ico, studyStamp } from '../ui/icons.ts'
import { countText, esc, shortDate } from '../utils/format.ts'
import { renderSolution } from './quiz.ts'
import type { ProgressMap, Question, ReviewFilter } from '../types.ts'

export interface ReviewViewContext {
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
}

const GROUPS: Record<ReviewFilter, string> = {
  wrong: 'Fallos',
  due: 'Pendientes',
  pins: 'Guardadas',
  all: 'Historial'
}

function renderEmptyReview(ctx: ReviewViewContext): string {
  if (ctx.query.trim()) {
    const ids = ctx.data.map((q) => q.id)
    return `<section class="review-empty">${studyStamp('search')}<h2>Sin resultados</h2><p>Prueba un número (${Math.min(...ids)}–${Math.max(...ids)}) u otra palabra.</p>${button('Borrar búsqueda', 'clear', 'light')}</section>`
  }
  const seenInScope = ctx.pool.filter(ctx.isSeen)
  const next =
    ctx.filter === 'due' && seenInScope.length
      ? Math.min(...seenInScope.map((q) => getEntry(ctx.map, q.id).due))
      : 0
  const copy: Record<ReviewFilter, readonly [string, string]> = {
    wrong: ['Sin fallos pendientes', 'Errores y blancos aparecen aquí hasta que los aciertes.'],
    due: [
      'Todo al día',
      next
        ? `Próximo repaso el ${shortDate(next)} · ${countText(seenInScope.filter((q) => getEntry(ctx.map, q.id).due === next).length, 'pregunta')}`
        : 'Practica hoy para programar tu primer repaso mañana.'
    ],
    pins: ['Sin guardadas', 'Marca preguntas durante una tanda para revisarlas aquí.'],
    all: ['Historial vacío', 'Aquí verás tus respuestas y explicaciones recientes.']
  }
  const [heading, detail] = copy[ctx.filter]
  const start = ctx.hasRun ? '' : button('Empezar 5 preguntas', 'daily', 'light')
  return `<section class="review-empty">${studyStamp(ctx.filter)}<h2>${heading}</h2><p>${detail}</p>${start}</section>`
}

export function renderReviewList(ctx: ReviewViewContext): string {
  const searching = !!ctx.query.trim()
  const qs = ctx.items.slice()
  if (!searching) qs.sort((a, b) => getEntry(ctx.map, b.id).last - getEntry(ctx.map, a.id).last)
  const tabKeys: ReviewFilter[] = ['wrong', 'due', 'pins', 'all']
  const info = searching
    ? `<p role="status">${countText(qs.length, 'resultado')} en todo el banco</p>`
    : `<div class="segments tabs">${tabKeys
        .map((k) =>
          button(
            `${GROUPS[k]}<span class="seg-n">${ctx.countFor(k)}</span>`,
            'filter:' + k,
            k === ctx.filter ? 'on' : '',
            `aria-pressed="${ctx.filter === k}"`
          )
        )
        .join('')}</div>`
  return (
    info +
    (qs.length
      ? button('Practicar ' + countText(Math.min(qs.length, 5), 'pregunta'), 'retry', 'primary')
      : renderEmptyReview(ctx)) +
    qs
      .map((q) => {
        const v = getEntry(ctx.map, q.id).choice ?? -1
        const section = searching ? ' · ' + esc(SECTION_NAMES[sectionCode(q)] || q.section) : ''
        const pinned = ctx.isPinned(q)
        return `<details data-q="${q.id}"><summary><small>#${q.id} · ${TOPICS[q.chapter] ?? ''}${section}${pinned ? ' · Guardada' : ''}</small><span lang="ca">${esc(q.question)}</span></summary>
  ${ctx.isSeen(q) ? renderSolution(q, v, true) : '<p>Sin responder</p>'}
  <div class="review-actions">${button(ctx.isSeen(q) ? 'Reintentar' : 'Practicar', 'single:' + q.id, 'light')}${button(ico('pin', pinned) + (pinned ? 'Quitar marca' : 'Guardar'), 'mark:' + q.id, 'light')}</div></details>`
      })
      .join('')
  )
}

export function renderReviews(ctx: ReviewViewContext): string {
  return `<h1>Repaso</h1>
 <div class="finder"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
 <input id="find" type="search" autocomplete="off" aria-label="Buscar en todo el banco por número, tema, subtema o texto" placeholder="Número, tema o subtema" value="${esc(ctx.query)}">
 ${button(ico('close'), 'clear', 'icon', 'aria-label="Borrar búsqueda"')}</div>
 <div id="review-list">${renderReviewList(ctx)}</div>`
}
