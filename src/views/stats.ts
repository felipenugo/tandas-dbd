import { TOPICS } from '../catalog/topics.ts'
import { chapterRangeLabel } from '../state/scope.ts'
import { button, ico } from '../ui/icons.ts'
import { countText, day, pct, percentageLabel, shortDate } from '../utils/format.ts'
import { renderScopePill } from './shell.ts'
import type { Attempt, Question, ScopeSummary, Totals } from '../types.ts'

export interface StatsViewContext {
  pool: readonly Question[]
  activeChapters: readonly number[]
  info: ScopeSummary
  hasLast: boolean
  log: readonly Attempt[]
  Q: Record<number, Question>
  chapterQuestions: ReadonlyMap<number, Question[]>
  totalsFor: (pool: readonly Question[]) => Totals
}

function renderProgressOverview(ctx: StatsViewContext): string {
  const range = chapterRangeLabel(ctx.activeChapters)
  const { viewed, total, retained, hits, attempts } = ctx.totalsFor(ctx.pool)
  const remaining = total - viewed
  const ratio = total ? (100 * viewed) / total : 0
  const percent = percentageLabel(viewed, total)
  const caption = remaining ? `${remaining} por ver` : 'Banco completado'
  const label = range.charAt(0).toUpperCase() + range.slice(1)
  return `<section class="overview" aria-label="Resumen de ${range}">
      <div class="coverage">
        <div class="coverage-ring" aria-hidden="true">
          <svg viewBox="0 0 100 100" fill="none" stroke-width="8">
            <circle cx="50" cy="50" r="44" stroke="var(--ring-track)"/>
            ${viewed ? `<circle cx="50" cy="50" r="44" stroke="var(--orange)" pathLength="100" stroke-dasharray="${ratio} 100" transform="rotate(-90 50 50)"/>` : ''}
          </svg>
          <strong>${percent}<span>%</span></strong>
        </div>
        <div class="metric">
          <span>Preguntas vistas</span><b>${viewed}<span> / ${total}</span></b>
          <small>${label} · ${caption}</small>
        </div>
      </div>
      <div class="metric">
        <span>Acierto global</span><b>${pct(hits, attempts)}</b>
        <small>${attempts ? `${hits} de ${countText(attempts, 'intento')}` : 'Sin intentos'}</small>
      </div>
      <div class="metric">
        <span>Retenidas</span><b>${retained}</b>
        <small>Con 3 aciertos espaciados</small>
      </div>
    </section>`
}

function renderTopicProgress(ctx: StatsViewContext, k: number): string {
  const list = ctx.chapterQuestions.get(k) ?? []
  const { viewed, total, hits, attempts, retained } = ctx.totalsFor(list)
  const label = TOPICS[k] ?? ''
  const open = button(
    `<span class="topic-index">${String(k).padStart(2, '0')}</span><span>${label}</span>`,
    'chapter:' + k,
    'topic-practice',
    'aria-haspopup="dialog" aria-description="Practicar este tema"'
  )
  return `<tr>
      <th scope="row">${open}</th>
      <td><div class="topic-coverage"><span class="track" aria-hidden="true"><i style="width:${total ? (100 * viewed) / total : 0}%"></i></span>${viewed}/${total}</div></td>
      <td>${pct(hits, attempts)}</td>
      <td>${retained}</td>
    </tr>`
}

function renderRecentExams(ctx: StatsViewContext): string {
  const exams = new Map<string, { hits: number; total: number; time: number }>()
  for (const attempt of ctx.log) {
    if (!attempt.exam) continue
    const q = ctx.Q[attempt.q]
    if (!q) continue
    let exam = exams.get(attempt.run)
    if (!exam) {
      exam = { hits: 0, total: 0, time: attempt.t }
      exams.set(attempt.run, exam)
    }
    exam.total++
    exam.hits += Number(attempt.v === q.answer)
  }
  if (!exams.size) {
    return `<p>Tus 5 últimos simulacros aparecerán aquí.</p>${button(ico('test') + 'Ir a Simulacro', 'nav:exam', 'light exam-shortcut')}`
  }
  const rows = [...exams.values()]
    .slice(-5)
    .reverse()
    .map(({ hits, total, time }) => {
      const score = ((10 * hits) / total).toLocaleString('es-ES', { maximumFractionDigits: 2 })
      const date = new Date(time)
      return `<li><time datetime="${date.toISOString()}">${shortDate(day(time))}<small>${date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</small></time>
        <span>${hits}/${total} aciertos</span><b class="${hits === total ? 'perfect' : ''}">${score}<span>/10</span></b></li>`
    })
  return `<ol class="exam-list">${rows.join('')}</ol>`
}

export function renderStats(ctx: StatsViewContext): string {
  return `<div class="progress-title"><h1>Progreso</h1>
      <div class="progress-actions">${ctx.info.isPartial ? renderScopePill(ctx.info) : ''}${ctx.hasLast ? button(ico('book') + 'Última corrección', 'last', 'light last-review') : ''}</div>
    </div>
    ${renderProgressOverview(ctx)}
    <div class="progress-body">
      <section>
        <h2 id="topics-title">Progreso por tema</h2>
        <p>Pulsa un tema para practicarlo.</p>
        <table aria-labelledby="topics-title">
          <thead><tr><th scope="col">Tema</th><th scope="col">Vistas</th><th scope="col">Acierto</th><th scope="col" aria-label="Retenidas">Ret<span class="ret-long">enidas</span><span class="ret-short">.</span></th></tr></thead>
          <tbody>${ctx.activeChapters.map((k) => renderTopicProgress(ctx, k)).join('')}</tbody>
        </table>
      </section>
      <div class="progress-side">
        <section><h2>Últimos simulacros</h2>${renderRecentExams(ctx)}</section>
        <section><h2>Pasar a otro dispositivo</h2>
          <p>Exporta e importa una copia JSON. Los intentos se combinan sin duplicados.</p>
          <div class="quick">${button(ico('download') + 'Exportar', 'export', 'light')}${button(ico('upload') + 'Importar', 'import', 'light')}</div>
          <p role="status" class="transfer-status"></p><small>La tanda en pausa no se incluye en la copia.</small>
        </section>
      </div>
    </div>
 <details><summary>Fuentes y método</summary><p>TestQuestions.pdf · FIB, 11/07/2026. Claves oficiales en pp. 75–76. Las explicaciones en castellano son propias, elaboradas con IA a partir de las transparencias numeradas. Comprueba los matices con la teoría.</p><p>La meta y el acierto global cuentan las preguntas de los temas activos en tu configuración (${chapterRangeLabel(ctx.activeChapters)}). Repetir una pregunta no suma otra a la meta diaria. Un error o blanco reinicia la secuencia. Tras un acierto se programa el siguiente repaso en 1, 3, 7 y después 14 días. Los intentos anticipados no adelantan el intervalo. Una pregunta se considera retenida tras tres aciertos espaciados mientras siga al día. Puedes cambiar el temario en cualquier momento sin perder tu historial.</p></details>`
}
