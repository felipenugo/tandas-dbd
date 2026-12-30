import { TOPICS } from '../catalog/topics.ts'
import { Icon } from '../components/Icons.tsx'
import { ScopePill } from '../components/Shell.tsx'
import { BTN_HOVER, BTN_LIGHT, TRACK } from '../components/ui.ts'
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
      <div className="flex items-center justify-between gap-3 flex-wrap mb-[22px] min-[961px]:[@media(max-height:940px)]:mb-[18px] min-[961px]:[@media(max-height:840px)]:mb-3.5 max-[780px]:mb-4 max-[780px]:gap-2">
        <h1 className="m-0 max-[500px]:text-[1.85rem]">Progreso</h1>
        <div className="flex items-center gap-2 flex-wrap">
          {info.isPartial && <ScopePill info={info} onOpen={onOpenSettings} />}
          {hasLast && (
            <button
              type="button"
              className={`${BTN_LIGHT} text-blue scroll-my-[84px] max-[780px]:py-[7px] max-[780px]:px-2.5 max-[780px]:text-[0.85rem] max-[780px]:gap-1.5 max-[380px]:px-2 max-[380px]:text-[0.8rem] max-[380px]:[&_svg]:hidden`}
              onClick={onOpenLast}
            >
              <Icon name="book" />
              Última corrección
            </button>
          )}
        </div>
      </div>

      <section
        className="text-white bg-overview-bg rounded-[22px] py-8 px-[clamp(24px,3vw,40px)] grid grid-cols-[1.55fr_1fr_1.15fr] items-center min-[781px]:max-[960px]:grid-cols-[1.5fr_0.95fr_1fr] min-[781px]:max-[960px]:py-[26px] min-[781px]:max-[960px]:px-5 min-[961px]:[@media(max-height:940px)]:py-[26px] min-[961px]:[@media(max-height:840px)]:py-5 max-[780px]:grid-cols-2 max-[780px]:p-[22px] max-[780px]:rounded-[18px] max-[780px]:items-stretch max-[380px]:p-4"
        aria-label={`Resumen de ${range}`}
      >
        <div className="flex items-center gap-[clamp(16px,1.8vw,25px)] max-[780px]:col-span-full max-[780px]:gap-[22px] max-[780px]:pb-[18px] max-[780px]:mb-[18px] max-[780px]:border-b max-[780px]:border-[#445d7e] max-[380px]:gap-3.5">
          <div
            className="w-[clamp(92px,9vw,116px)] relative grid place-items-center flex-none min-[961px]:[@media(max-height:940px)]:w-[104px] min-[961px]:[@media(max-height:840px)]:w-24 max-[780px]:w-[84px] max-[380px]:w-[74px]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" fill="none" strokeWidth="8" className="w-full h-auto block">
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
            <strong className="absolute text-[clamp(1.28rem,2vw,1.75rem)] tracking-[-0.03em] font-[780]">
              {percent}
              <span className="text-[0.65em] ml-0.5">%</span>
            </strong>
          </div>
          <div className="flex flex-col items-start gap-1.5 min-w-0 max-[780px]:gap-[5px]">
            <span className="text-[1rem] font-[680] leading-[1.3] min-[781px]:max-[960px]:text-[0.95rem] max-[780px]:text-[0.91rem]">
              Preguntas vistas
            </span>
            <b className="text-[clamp(2.35rem,3.8vw,3.28rem)] leading-[1.12] tracking-[-0.04em] font-[760] whitespace-nowrap min-[961px]:[@media(max-height:840px)]:text-[2.7rem] max-[380px]:text-[2rem]">
              {viewed}
              <span className="text-[0.56em] text-[#c8d8ee] font-[550] tracking-[-0.02em]">
                {' '}
                / {total}
              </span>
            </b>
            <small className="text-[#c8d8ee] min-[781px]:max-[960px]:text-[0.8rem] max-[780px]:text-[0.8rem] max-[380px]:text-[0.77rem]">
              {label} · {caption}
            </small>
          </div>
        </div>

        <div className="flex flex-col items-start gap-1.5 min-w-0 border-l border-[#445d7e] pl-[clamp(24px,3vw,46px)] min-[781px]:max-[960px]:pl-[18px] min-[781px]:max-[960px]:pr-1 max-[780px]:border-0 max-[780px]:p-0 max-[780px]:pr-3 max-[780px]:gap-[5px]">
          <span className="text-[1rem] font-[680] leading-[1.3] min-[781px]:max-[960px]:text-[0.95rem] max-[780px]:text-[0.91rem]">
            Acierto global
          </span>
          <b className="text-[clamp(2.35rem,3.8vw,3.28rem)] leading-[1.12] tracking-[-0.04em] font-[760] whitespace-nowrap min-[961px]:[@media(max-height:840px)]:text-[2.7rem] max-[780px]:text-[1.95rem] max-[380px]:text-[2rem]">
            {pct(hits, attempts)}
          </b>
          <small className="text-[#c8d8ee] min-[781px]:max-[960px]:text-[0.8rem] max-[780px]:text-[0.8rem] max-[380px]:text-[0.77rem]">
            {attempts ? `${hits} de ${countText(attempts, 'intento')}` : 'Sin intentos'}
          </small>
        </div>

        <div className="flex flex-col items-start gap-1.5 min-w-0 border-l border-[#445d7e] pl-[clamp(24px,3vw,46px)] min-[781px]:max-[960px]:pl-[18px] min-[781px]:max-[960px]:pr-1 max-[780px]:p-0 max-[780px]:pl-4 max-[780px]:gap-[5px]">
          <span className="text-[1rem] font-[680] leading-[1.3] min-[781px]:max-[960px]:text-[0.95rem] max-[780px]:text-[0.91rem]">
            Retenidas
          </span>
          <b className="text-[clamp(2.35rem,3.8vw,3.28rem)] leading-[1.12] tracking-[-0.04em] font-[760] whitespace-nowrap min-[961px]:[@media(max-height:840px)]:text-[2.7rem] max-[780px]:text-[1.95rem] max-[380px]:text-[2rem]">
            {retained}
          </b>
          <small className="text-[#c8d8ee] min-[781px]:max-[960px]:text-[0.8rem] max-[780px]:text-[0.8rem] max-[380px]:text-[0.77rem]">
            Con 3 aciertos espaciados
          </small>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1.9fr)_minmax(292px,1fr)] gap-[clamp(32px,4.4vw,60px)] mt-9 mb-2.5 min-[781px]:max-[960px]:gap-7 min-[781px]:max-[960px]:grid-cols-[minmax(0,1fr)_270px] min-[961px]:[@media(max-height:940px)]:mt-[30px] min-[961px]:[@media(max-height:840px)]:mt-6 max-[780px]:block max-[780px]:mt-7 max-[780px]:mb-0">
        <section className="min-w-0">
          <h2 id="topics-title" className="m-0 text-[1.32rem] max-[780px]:text-[1.2rem]">
            Progreso por tema
          </h2>
          <p className="mt-2 mb-3.5 text-[0.95rem] leading-[1.6] min-[961px]:[@media(max-height:840px)]:mt-1.5 min-[961px]:[@media(max-height:840px)]:mb-2.5 max-[780px]:text-[0.9rem]">
            Pulsa un tema para practicarlo.
          </p>
          <table aria-labelledby="topics-title" className="max-[365px]:text-[0.85rem]">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="py-2.5 min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.79rem] max-[500px]:w-[51%] max-[380px]:text-[0.78rem] max-[380px]:px-0.5"
                >
                  Tema
                </th>
                <th
                  scope="col"
                  className="py-2.5 min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.79rem] max-[380px]:text-[0.78rem] max-[380px]:px-0.5"
                >
                  Vistas
                </th>
                <th
                  scope="col"
                  className="py-2.5 min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.79rem] max-[380px]:text-[0.78rem] max-[380px]:px-0.5"
                >
                  Acierto
                </th>
                <th
                  scope="col"
                  aria-label="Retenidas"
                  className="py-2.5 pr-0 min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.79rem] max-[380px]:text-[0.78rem] max-[380px]:px-0.5"
                >
                  Ret
                  <span className="min-[781px]:max-[960px]:hidden max-[500px]:hidden">enidas</span>
                  <span className="hidden min-[781px]:max-[960px]:inline max-[500px]:inline">
                    .
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {activeChapters.map((k) => {
                const list = chapterQuestions.get(k) ?? []
                const row = totalsFor(list)
                return (
                  <tr key={k}>
                    <th scope="row" className="p-0">
                      <button
                        type="button"
                        className={`w-full py-2.5 pr-1.5 pl-0 justify-start gap-[11px] text-left leading-[1.35] text-[0.94rem] min-h-[59px] font-[670] scroll-my-[84px] min-[781px]:max-[960px]:text-[0.88rem] min-[781px]:max-[960px]:gap-1.5 min-[961px]:[@media(max-height:940px)]:min-h-[54px] min-[961px]:[@media(max-height:940px)]:py-2 min-[961px]:[@media(max-height:840px)]:min-h-[49px] min-[961px]:[@media(max-height:840px)]:py-1.5 max-[780px]:text-[0.88rem] max-[780px]:gap-[7px] max-[780px]:min-h-[56px] max-[380px]:text-[0.83rem] ${BTN_HOVER}`}
                        aria-haspopup="dialog"
                        aria-description="Practicar este tema"
                        onClick={() => onOpenChapter(k)}
                      >
                        <span className="grid place-items-center text-blue bg-blue-soft dark:bg-[#233f69] min-w-[32px] h-8 rounded-[9px] text-[0.82rem] font-[740] max-[780px]:min-w-[27px] max-[780px]:h-7 max-[780px]:text-[0.75rem] max-[380px]:hidden">
                          {String(k).padStart(2, '0')}
                        </span>
                        <span>{TOPICS[k] ?? ''}</span>
                      </button>
                    </th>
                    <td className="font-[650] py-3 min-[781px]:max-[960px]:text-[0.88rem] min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.875rem] max-[380px]:text-[0.78rem] max-[380px]:px-0.5">
                      <div className="flex items-center justify-end gap-2.5 whitespace-nowrap max-[780px]:flex-col-reverse max-[780px]:gap-1.5 max-[780px]:items-end">
                        <span
                          className={`${TRACK} w-[clamp(54px,6.6vw,92px)] h-1.5 mr-auto min-[781px]:max-[960px]:hidden max-[780px]:w-[46px] max-[780px]:h-1 max-[780px]:m-0`}
                          aria-hidden="true"
                        >
                          <i
                            className="block bg-blue h-full"
                            style={{ width: `${row.total ? (100 * row.viewed) / row.total : 0}%` }}
                          />
                        </span>
                        {row.viewed}/{row.total}
                      </div>
                    </td>
                    <td className="font-[650] py-3 min-[781px]:max-[960px]:text-[0.88rem] min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.875rem] max-[380px]:text-[0.78rem] max-[380px]:px-0.5">
                      {pct(row.hits, row.attempts)}
                    </td>
                    <td className="font-[650] py-3 pr-0 min-[781px]:max-[960px]:text-[0.88rem] min-[961px]:[@media(max-height:840px)]:py-2 max-[780px]:text-[0.875rem] max-[380px]:text-[0.78rem] max-[380px]:px-0.5">
                      {row.retained}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <div className="max-[780px]:mt-[30px]">
          <section className="min-w-0">
            <h2 className="m-0 text-[1.32rem] max-[780px]:text-[1.2rem]">Últimos simulacros</h2>
            {!recentExams.length ? (
              <>
                <p className="mt-2 mb-3.5 text-[0.95rem] leading-[1.6] max-[780px]:text-[0.9rem]">
                  Tus 5 últimos simulacros aparecerán aquí.
                </p>
                <button
                  type="button"
                  className={`${BTN_LIGHT} text-blue scroll-my-[84px]`}
                  onClick={onGoExam}
                >
                  <Icon name="test" />
                  Ir a Simulacro
                </button>
              </>
            ) : (
              <ol className="mt-3 p-0 list-none">
                {recentExams.map((exam, i) => {
                  const score = ((10 * exam.hits) / exam.total).toLocaleString('es-ES', {
                    maximumFractionDigits: 2
                  })
                  const date = new Date(exam.time)
                  return (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 border-b border-line py-[11px] min-[961px]:[@media(max-height:840px)]:py-2"
                    >
                      <time dateTime={date.toISOString()} className="text-ink font-[680]">
                        {shortDate(day(exam.time))}
                        <small className="text-[0.79rem]">
                          {date.toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </small>
                      </time>
                      <span className="text-[0.9rem] text-muted">
                        {exam.hits}/{exam.total} aciertos
                      </span>
                      <b
                        className={`text-[1.16rem] font-[780] ${
                          exam.hits === exam.total ? 'text-green' : ''
                        }`}
                      >
                        {score}
                        <span className="text-muted text-[0.8rem] font-[560]">/10</span>
                      </b>
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          <section className="min-w-0 mt-[30px] min-[961px]:[@media(max-height:840px)]:mt-6">
            <h2 className="m-0 text-[1.32rem] max-[780px]:text-[1.2rem]">
              Pasar a otro dispositivo
            </h2>
            <p className="mt-2 mb-3.5 text-[0.95rem] leading-[1.6] max-[780px]:text-[0.9rem]">
              Exporta e importa una copia JSON. Los intentos se combinan sin duplicados.
            </p>
            <div className="flex items-center justify-between gap-3 my-3">
              <button
                type="button"
                className={`${BTN_LIGHT} flex-1 min-h-[46px] py-2.5 px-2 gap-2 scroll-my-[84px]`}
                onClick={onExport}
              >
                <Icon name="download" />
                Exportar
              </button>
              <button
                type="button"
                className={`${BTN_LIGHT} flex-1 min-h-[46px] py-2.5 px-2 gap-2 scroll-my-[84px]`}
                onClick={onImport}
              >
                <Icon name="upload" />
                Importar
              </button>
            </div>
            <p
              role="status"
              className="transfer-status text-blue font-[680] scroll-my-[85px] empty:m-0"
            >
              {transferStatus}
            </p>
            <small className="text-[0.85rem]">La tanda en pausa no se incluye en la copia.</small>
          </section>
        </div>
      </div>

      <details className="mt-5 border-t border-line border-b-0 py-1.5">
        <summary className="text-muted text-[0.94rem] min-h-[44px] py-[11px] scroll-my-[84px]">
          Fuentes y método
        </summary>
        <p className="max-w-[78ch]">
          TestQuestions.pdf · FIB, 11/07/2026. Claves oficiales en pp. 75–76. Las explicaciones en
          castellano son propias, elaboradas con IA a partir de las transparencias numeradas.
          Comprueba los matices con la teoría.
        </p>
        <p className="max-w-[78ch]">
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
