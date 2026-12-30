import { TOPICS } from '../catalog/topics.ts'
import { Icon, SlidersIcon, StackSvg } from '../components/Icons.tsx'
import { ScopePill } from '../components/Shell.tsx'
import { getEntry, loadStage } from '../state/progress.ts'
import { chapterRangeLabel } from '../state/scope.ts'
import type { ProgressMap, Question, QuizRun, ReviewFilter, ScopeSummary } from '../types.ts'
import { countText } from '../utils/format.ts'

export function HomeView({
  pool,
  activeChapters,
  goal,
  daily,
  map,
  run,
  info,
  chapterQuestions,
  isDue,
  isSeen,
  isPinned,
  onStartDaily,
  onResume,
  onCancelRun,
  onCustomize,
  onOpenSettings,
  onOpenFilter
}: {
  pool: readonly Question[]
  activeChapters: readonly number[]
  goal: number
  daily: ReadonlySet<number>
  map: ProgressMap
  run: QuizRun | null
  info: ScopeSummary
  chapterQuestions: ReadonlyMap<number, Question[]>
  isDue: (q: Question) => boolean
  isSeen: (q: Question) => boolean
  isPinned: (q: Question) => boolean
  onStartDaily: () => void
  onResume: () => void
  onCancelRun: () => void
  onCustomize: (chapter?: number) => void
  onOpenSettings: () => void
  onOpenFilter: (filter: ReviewFilter) => void
}) {
  const ids = [...daily]
  const count = ids.length
  const h = ids.filter((k) => !getEntry(map, k).fail).length
  const left = pool.filter((q) => !isSeen(q)).length
  const stage = loadStage(count, goal)
  const groupsCount = Math.ceil(goal / 5)
  const todayLabel = new Date().toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })
  const statusLine = !count
    ? `Meta diaria · ${chapterRangeLabel(activeChapters)}.`
    : `${countText(h, 'correcta')} · ${count - h} por corregir`

  return (
    <div className="grid-home">
      <section>
        <div className={`hero${stage !== 'normal' ? ' ' + stage : ''}`}>
          <div className="subhead">
            <b>Objetivo de hoy</b>
            <time>{todayLabel}</time>
          </div>
          <div className="meter">
            <h1>
              {count}
              <span> / {goal}</span>
            </h1>
            <StackSvg count={count} goal={goal} />
          </div>
          <div aria-hidden="true" className="dots">
            {Array.from({ length: groupsCount }, (_, i) => {
              const cells = Math.min(5, goal - i * 5)
              return (
                <span key={i}>
                  {Array.from({ length: cells }, (_cell, j) => {
                    const r = ids[i * 5 + j]
                    const cls = r !== undefined ? (getEntry(map, r).fail ? 'miss' : 'ok') : ''
                    return <i key={j} className={cls || undefined} />
                  })}
                </span>
              )
            })}
          </div>
          <p>{statusLine}</p>
          <button type="button" className="primary" onClick={run ? onResume : onStartDaily}>
            <Icon name="play" filled />
            {run
              ? `Continuar ${run.label.toLowerCase()} (${run.i + 1}/${run.list.length})`
              : count >= goal
                ? 'Practicar 5 más'
                : 'Empezar 5 preguntas'}
          </button>
          <button
            type="button"
            className="customize"
            aria-haspopup="dialog"
            onClick={() => onCustomize()}
          >
            <SlidersIcon />
            Personalizar tanda
          </button>
          {run && (
            <div className="hero-sub">
              <button type="button" className="ghost" onClick={onCancelRun}>
                Descartar tanda en pausa
              </button>
            </div>
          )}
        </div>

        <div className="quick">
          <button type="button" onClick={() => onOpenFilter('due')}>
            <Icon name="loop" />
            <span>
              Para hoy
              <small>{countText(pool.filter(isDue).length, 'repaso')}</small>
            </span>
          </button>
          <button type="button" onClick={() => onOpenFilter('pins')}>
            <Icon name="pin" />
            <span>
              Guardadas
              <small>{countText(pool.filter(isPinned).length, 'pregunta')}</small>
            </span>
          </button>
        </div>

        <div className="note">
          <h2>
            {pool.length - left} de {pool.length} vistas
          </h2>
          <p>
            {left
              ? '15 nuevas al día; después fallos y repasos pendientes.'
              : 'Temario recorrido. Consigue dos simulacros perfectos y justifica cada duda.'}
          </p>
        </div>
      </section>

      <section>
        <div className="subhead">
          <h2>Temas y subtemas</h2>
          {info.isPartial ? (
            <ScopePill info={info} onOpen={onOpenSettings} />
          ) : (
            <span>Vistas / total</span>
          )}
        </div>
        {activeChapters.map((k) => {
          const all = chapterQuestions.get(k) ?? []
          const v = all.filter(isSeen).length
          const width = all.length ? (100 * v) / all.length : 0
          return (
            <button
              key={k}
              type="button"
              className="line"
              aria-haspopup="dialog"
              aria-description="Preguntas vistas de este tema. Personalizar tanda."
              onClick={() => onCustomize(k)}
            >
              <span className="code">{String(k).padStart(2, '0')}</span>
              <span className="grow">
                {TOPICS[k] ?? ''}
                <span className="track">
                  <i style={{ width: `${width}%` }} />
                </span>
              </span>
              <span className="num">
                {v} / {all.length}
              </span>
            </button>
          )
        })}
      </section>
    </div>
  )
}
