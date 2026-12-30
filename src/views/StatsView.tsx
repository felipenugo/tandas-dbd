import { TOPICS } from '../catalog/topics.ts'
import { Icon } from '../components/Icons.tsx'
import { ScopePill } from '../components/Shell.tsx'
import { chapterRangeLabel } from '../state/scope.ts'
import type { Attempt, Question, ScopeSummary, Totals } from '../types.ts'
import { countText, day, pct, percentageLabel, shortDate } from '../utils/format.ts'

export function StatsView({
  pool,
  activeChapters,
  info,
  hasLast,
  log,
  Q,
  chapterQuestions,
  transferStatus,
  totalsFor,
  onOpenSettings,
  onOpenLast,
  onOpenChapter,
  onGoExam,
  onExport,
  onImport
}: {
  pool: readonly Question[]
  activeChapters: readonly number[]
  info: ScopeSummary
  hasLast: boolean
  log: readonly Attempt[]
  Q: Record<number, Question>
  chapterQuestions: ReadonlyMap<number, Question[]>
  transferStatus: string
  totalsFor: (pool: readonly Question[]) => Totals
  onOpenSettings: () => void
  onOpenLast: () => void
  onOpenChapter: (k: number) => void
  onGoExam: () => void
  onExport: () => void
  onImport: () => void
}) {
  const range = chapterRangeLabel(activeChapters)
  const { viewed, total, retained, hits, attempts } = totalsFor(pool)
  const remaining = total - viewed
  const ratio = total ? (100 * viewed) / total : 0
  const percent = String(percentageLabel(viewed, total)).replace('&gt;', '>').replace('&lt;', '<')
  const caption = remaining ? `${remaining} por ver` : 'Banco completado'
  const label = range.charAt(0).toUpperCase() + range.slice(1)

  const exams = new Map<string, { hits: number; total: number; time: number }>()
  for (const attempt of log) {
    if (!attempt.exam) continue
    const q = Q[attempt.q]
    if (!q) continue
    let exam = exams.get(attempt.run)
    if (!exam) {
      exam = { hits: 0, total: 0, time: attempt.t }
      exams.set(attempt.run, exam)
    }
    exam.total++
    exam.hits += Number(attempt.v === q.answer)
  }
  const recentExams = [...exams.values()].slice(-5).reverse()

  return (
    <>
      <div className="progress-title">
        <h1>Progreso</h1>
        <div className="progress-actions">
          {info.isPartial && <ScopePill info={info} onOpen={onOpenSettings} />}
          {hasLast && (
            <button type="button" className="light last-review" onClick={onOpenLast}>
              <Icon name="book" />
              Última corrección
            </button>
          )}
        </div>
      </div>

      <section className="overview" aria-label={`Resumen de ${range}`}>
        <div className="coverage">
          <div className="coverage-ring" aria-hidden="true">
            <svg viewBox="0 0 100 100" fill="none" strokeWidth="8">
              <circle cx="50" cy="50" r="44" stroke="var(--ring-track)" />
              {viewed > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  stroke="var(--orange)"
                  pathLength="100"
                  strokeDasharray={`${ratio} 100`}
                  transform="rotate(-90 50 50)"
                />
              )}
            </svg>
            <strong>
              {percent}
              <span>%</span>
            </strong>
          </div>
          <div className="metric">
            <span>Preguntas vistas</span>
            <b>
              {viewed}
              <span> / {total}</span>
            </b>
            <small>
              {label} · {caption}
            </small>
          </div>
        </div>
        <div className="metric">
          <span>Acierto global</span>
          <b>{pct(hits, attempts)}</b>
          <small>
            {attempts ? `${hits} de ${countText(attempts, 'intento')}` : 'Sin intentos'}
          </small>
        </div>
        <div className="metric">
          <span>Retenidas</span>
          <b>{retained}</b>
          <small>Con 3 aciertos espaciados</small>
        </div>
      </section>

      <div className="progress-body">
        <section>
          <h2 id="topics-title">Progreso por tema</h2>
          <p>Pulsa un tema para practicarlo.</p>
          <table aria-labelledby="topics-title">
            <thead>
              <tr>
                <th scope="col">Tema</th>
                <th scope="col">Vistas</th>
                <th scope="col">Acierto</th>
                <th scope="col" aria-label="Retenidas">
                  Ret<span className="ret-long">enidas</span>
                  <span className="ret-short">.</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {activeChapters.map((k) => {
                const list = chapterQuestions.get(k) ?? []
                const row = totalsFor(list)
                return (
                  <tr key={k}>
                    <th scope="row">
                      <button
                        type="button"
                        className="topic-practice"
                        aria-haspopup="dialog"
                        aria-description="Practicar este tema"
                        onClick={() => onOpenChapter(k)}
                      >
                        <span className="topic-index">{String(k).padStart(2, '0')}</span>
                        <span>{TOPICS[k] ?? ''}</span>
                      </button>
                    </th>
                    <td>
                      <div className="topic-coverage">
                        <span className="track" aria-hidden="true">
                          <i
                            style={{ width: `${row.total ? (100 * row.viewed) / row.total : 0}%` }}
                          />
                        </span>
                        {row.viewed}/{row.total}
                      </div>
                    </td>
                    <td>{pct(row.hits, row.attempts)}</td>
                    <td>{row.retained}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <div className="progress-side">
          <section>
            <h2>Últimos simulacros</h2>
            {!recentExams.length ? (
              <>
                <p>Tus 5 últimos simulacros aparecerán aquí.</p>
                <button type="button" className="light exam-shortcut" onClick={onGoExam}>
                  <Icon name="test" />
                  Ir a Simulacro
                </button>
              </>
            ) : (
              <ol className="exam-list">
                {recentExams.map((exam, i) => {
                  const score = ((10 * exam.hits) / exam.total).toLocaleString('es-ES', {
                    maximumFractionDigits: 2
                  })
                  const date = new Date(exam.time)
                  return (
                    <li key={i}>
                      <time dateTime={date.toISOString()}>
                        {shortDate(day(exam.time))}
                        <small>
                          {date.toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </small>
                      </time>
                      <span>
                        {exam.hits}/{exam.total} aciertos
                      </span>
                      <b className={exam.hits === exam.total ? 'perfect' : undefined}>
                        {score}
                        <span>/10</span>
                      </b>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          <section>
            <h2>Pasar a otro dispositivo</h2>
            <p>Exporta e importa una copia JSON. Los intentos se combinan sin duplicados.</p>
            <div className="quick">
              <button type="button" className="light" onClick={onExport}>
                <Icon name="download" />
                Exportar
              </button>
              <button type="button" className="light" onClick={onImport}>
                <Icon name="upload" />
                Importar
              </button>
            </div>
            <p role="status" className="transfer-status">
              {transferStatus}
            </p>
            <small>La tanda en pausa no se incluye en la copia.</small>
          </section>
        </div>
      </div>

      <details>
        <summary>Fuentes y método</summary>
        <p>
          TestQuestions.pdf · FIB, 11/07/2026. Claves oficiales en pp. 75–76. Las explicaciones en
          castellano son propias, elaboradas con IA a partir de las transparencias numeradas.
          Comprueba los matices con la teoría.
        </p>
        <p>
          La meta y el acierto global cuentan las preguntas de los temas activos en tu configuración
          ({range}). Repetir una pregunta no suma otra a la meta diaria. Un error o blanco reinicia
          la secuencia. Tras un acierto se programa el siguiente repaso en 1, 3, 7 y después 14
          días. Los intentos anticipados no adelantan el intervalo. Una pregunta se considera
          retenida tras tres aciertos espaciados mientras siga al día. Puedes cambiar el temario en
          cualquier momento sin perder tu historial.
        </p>
      </details>
    </>
  )
}
