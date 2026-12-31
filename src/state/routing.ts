import type { Question, ReviewFilter, ViewName } from '../types.ts'

const FILTER_SLUGS: Record<ReviewFilter, string> = {
  wrong: 'fallos',
  due: 'pendientes',
  pins: 'guardadas',
  all: 'historial'
}

const SLUG_FILTERS: Record<string, ReviewFilter> = {
  fallos: 'wrong',
  pendientes: 'due',
  guardadas: 'pins',
  historial: 'all'
}

function getRouteHash(view: ViewName, filter: ReviewFilter): string {
  if (view === 'errors') return `#repaso/${FILTER_SLUGS[filter]}`
  if (view === 'exam') return '#simulacro'
  if (view === 'stats') return '#progreso'
  if (view === 'result') return '#resultado'
  return '#hoy'
}

export function syncHash(view: ViewName, filter: ReviewFilter, replace = false): void {
  if (view === 'quiz') return
  const next = getRouteHash(view, filter)
  if (location.hash === next) return
  try {
    const url = location.href.split('#')[0] + next
    if (replace) history.replaceState(history.state, '', url)
    else history.pushState(history.state, '', url)
  } catch {
    /* history unavailable */
  }
}

export function clearStaleQuestionLink(view: ViewName, query: string): void {
  const number = location.hash.match(/^#q=(\d{3})$/)?.[1]
  if (!number || view === 'notFound' || (view === 'errors' && query === number)) return
  try {
    history.replaceState(history.state, '', location.href.split('#')[0])
  } catch {
    /* history unavailable */
  }
}

type ParsedRoute =
  | { view: 'notFound' }
  | { view: 'home' }
  | { view: 'exam' }
  | { view: 'stats' }
  | { view: 'result' }
  | { view: 'errors'; filter?: ReviewFilter; query: string }

export function parseHashRoute(
  hash: string,
  Q: Record<number, Question>,
  hasLast: boolean
): ParsedRoute {
  const number = hash.match(/^#q=(\d{3})$/)?.[1]
  if (number && Q[Number(number)]) {
    return { view: 'errors', query: number }
  }
  const raw = hash.toLowerCase()
  if (!raw || raw === '#' || raw === '#hoy' || raw === '#contenido') {
    return { view: 'home' }
  }
  const repasoMatch = raw.match(/^#repaso(?:\/([a-z]+))?$/)
  if (repasoMatch) {
    const slug = repasoMatch[1]
    if (slug && !Object.hasOwn(SLUG_FILTERS, slug)) return { view: 'notFound' }
    const mapped = slug ? SLUG_FILTERS[slug] : undefined
    return { view: 'errors', filter: mapped, query: '' }
  }
  if (raw === '#simulacro') return { view: 'exam' }
  if (raw === '#progreso') return { view: 'stats' }
  if (raw === '#resultado') return { view: hasLast ? 'result' : 'home' }
  return { view: 'notFound' }
}
