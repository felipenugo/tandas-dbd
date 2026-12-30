import { TOPICS } from '../catalog/topics.ts'
import { validPlan } from '../state/storage.ts'
import { button, ico } from '../ui/icons.ts'
import { countText, day, esc, letter, shortDate } from '../utils/format.ts'
import { renderReason, renderSource } from './quiz.ts'
import type { Question, QuizRun, SectionInfo } from '../types.ts'

function renderCorrection(q: Question, v: number, pinned: boolean): string {
  const ok = v === q.answer
  const options = q.options
    .map((o, j) => {
      const right = j === q.answer
      const chosen = j === v
      const label = right
        ? chosen
          ? 'Tu respuesta · Correcta'
          : 'Correcta'
        : chosen
          ? 'Tu respuesta'
          : ''
      return `<p class="recap-choice ${right ? 'hit' : chosen ? 'miss' : ''}"><b>${letter(j)}.</b>
    <span>${label ? `<small>${label}</small>` : ''}<span lang="ca">${esc(o)}</span></span>
    ${right ? ico('yes') : chosen ? ico('close') : ''}</p>`
    })
    .join('')
  return `<details data-q="${q.id}" ${ok ? 'class="solved"' : 'open'}>
  <summary><small class="${ok ? 'hit' : 'miss'}">#${q.id} · ${ok ? 'Acierto' : v === -1 ? 'En blanco' : 'Error'} · p. ${q.page}</small>
  <span lang="ca">${esc(q.question)}</span></summary>
  ${options}${renderSource(q)}${renderReason(q)}
  ${button(pinned ? 'Quitar marca' : 'Guardar para repasar', 'mark:' + q.id, 'light')}</details>`
}

export interface RecapViewContext {
  run: QuizRun
  Q: Record<number, Question>
  sections: ReadonlyMap<string, SectionInfo>
  totalQuestions: number
  isPinned: (q: Question) => boolean
}

export function renderRecap(ctx: RecapViewContext): string {
  const r = ctx.run
  const n = r.list.length
  const missed = r.list.filter((qid, i) => ctx.Q[qid]?.answer !== r.answers[i]).length
  const ok = n - missed
  const blank = r.answers.filter((v) => v === -1).length
  const score = ((10 * ok) / n).toLocaleString('es-ES', { maximumFractionDigits: 2 })
  const prioritizeRetry = missed > 0 && (r.exam || r.label === 'Repaso de fallos' || missed > ok)
  const nextClass = prioritizeRetry ? 'light' : 'primary'
  const next = r.exam
    ? button('Otro simulacro (' + n + ')', 'mock:' + n, nextClass)
    : validPlan(r.plan, ctx.sections, ctx.totalQuestions)
      ? button('Otra tanda a medida', 'edit-plan', nextClass, 'aria-haspopup="dialog"')
      : r.chapter != null
        ? button('Otra tanda de ' + (TOPICS[r.chapter] ?? ''), 'chapter:' + r.chapter, nextClass)
        : button('Otra tanda de 5', 'daily', nextClass)
  const retry =
    blank === 0
      ? 'Repetir fallos'
      : blank === missed
        ? 'Repetir preguntas en blanco'
        : 'Repetir fallos y blancos'
  const retryBtn = missed
    ? button(
        ico('loop') + retry + ' (' + missed + ')',
        'redo',
        prioritizeRetry ? 'primary' : 'secondary-retry'
      )
    : ''
  const mainButtons = prioritizeRetry ? retryBtn + next : next + retryBtn
  return `<section class="summary"><small>${esc(r.label)} · ${shortDate(day(r.started))}</small>
  <h1>${ok} / ${n} ${ok === 1 ? 'acierto' : 'aciertos'}</h1>
  <div class="bar${n > 30 ? ' many' : ''}" aria-hidden="true">${r.list.map((k, i) => `<i class="${r.answers[i] === -1 ? 'blank' : r.answers[i] === ctx.Q[k]?.answer ? 'hit' : 'miss'}"></i>`).join('')}</div>
  <p>${countText(missed - blank, 'error', 'errores')} · ${blank} en blanco${n === 10 ? '' : ' · ' + score + '/10'}</p>
  <div class="result-actions">
    ${mainButtons}${button('Volver a hoy', 'nav:home', 'light')}
  </div>
  <div class="subhead"><h2>Corrección</h2>${missed && ok ? button('Solo fallos y blancos', 'mistakes', 'toggle-errors', 'aria-pressed="false"') : ''}</div>
  ${r.list
    .map((k, i) => {
      const q = ctx.Q[k]
      const ans = r.answers[i]
      return q && ans !== undefined ? renderCorrection(q, ans, ctx.isPinned(q)) : ''
    })
    .join('')}</section>`
}
