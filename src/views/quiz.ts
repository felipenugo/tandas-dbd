import { button, ico } from '../ui/icons.ts'
import { esc, letter } from '../utils/format.ts'
import { renderFocusButton, renderThemeButton } from './shell.ts'
import type { Question, QuizRun } from '../types.ts'

export const renderSource = (q: Question): string =>
  `<small>Clave oficial · TestQuestions.pdf · p. ${q.id <= 352 ? 75 : 76}</small>`

export const renderReason = (q: Question): string =>
  `<div class="reason"><b>Por qué</b><p>${esc(q.why)}</p><small>Explicación IA · Tema ${esc(q.ref)}</small></div>`

export function renderSolution(q: Question, v: number, review = false): string {
  const ok = q.answer === v
  const chosenOpt = review && !ok && v >= 0 ? q.options[v] : undefined
  const chosen = chosenOpt !== undefined ? `<p lang="ca">${esc(chosenOpt)}</p>` : ''
  return `<div class="explain ${ok ? 'right' : 'bad'}"${review ? '' : ' id="verdict"'}>
  <b>${ok ? 'Correcta' : v < 0 ? 'En blanco' : 'Incorrecta · elegiste ' + letter(v)}</b>${chosen}
  <p lang="ca">${ok ? '' : '<strong lang="es">Respuesta correcta · </strong>'}<strong>${letter(q.answer)}.</strong> ${esc(q.options[q.answer] ?? '')}</p>
  ${renderSource(q)}</div>${renderReason(q)}`
}

export function renderMarker(q: Question, pinned: boolean): string {
  return button(
    ico('pin', pinned),
    'mark:' + q.id,
    'icon' + (pinned ? ' selected' : ''),
    `aria-label="${pinned ? 'Quitar marca' : 'Guardar pregunta'}" aria-pressed="${pinned}"`
  )
}

export interface QuizViewContext {
  run: QuizRun
  Q: Record<number, Question>
  dark: boolean
  focusMode: boolean
  isPinned: (q: Question) => boolean
}

export function renderQuestion(ctx: QuizViewContext): string {
  const r = ctx.run
  const qid = r.list[r.i]
  const q = qid !== undefined ? ctx.Q[qid] : undefined
  if (!q) return ''
  const v = r.answers[r.i]
  const done = v !== undefined && !r.exam
  const back = button(
    ico('back') + 'Inicio',
    'pause',
    ctx.focusMode ? 'light' : 'light only-m',
    'aria-label="Inicio" title="Volver al inicio y guardar la tanda (Esc)" aria-keyshortcuts="Escape"'
  )
  const left = back + (ctx.focusMode ? '' : `<span class="quiz-lbl only-d">${esc(r.label)}</span>`)
  return `<main class="quiz${ctx.focusMode ? ' focused' : ''}"><header><div class="q-left">${left}</div><b>${r.i + 1} / ${r.list.length}</b><div class="tools">${renderFocusButton(ctx.focusMode)}${renderThemeButton(ctx.dark, ctx.focusMode ? '' : 'only-m')}${renderMarker(q, ctx.isPinned(q))}</div></header>
 ${
   r.list.length > 30
     ? `<div class="bar long-run" aria-hidden="true"><i style="width:${(100 * (r.i + 1)) / r.list.length}%"></i></div>`
     : `<div class="bar" aria-hidden="true">${r.list
         .map((n, i) => {
           const response = r.answers[i]
           const state =
             response == null
               ? ''
               : response === -1
                 ? 'blank'
                 : r.exam
                   ? 'past'
                   : response === ctx.Q[n]?.answer
                     ? 'hit'
                     : 'miss'
           return `<i class="${state}${i === r.i ? ' here' : ''}"></i>`
         })
         .join('')}</div>`
 }
 <small class="q-meta">${esc(q.section)} · #${q.id}</small><h1 lang="ca">${esc(q.question)}</h1>
 <div class="options">${q.options.map((o, i) => button(`<span>${letter(i)}</span><b lang="ca">${esc(o)}</b>${done && q.answer === i ? ico('yes') : done && v === i ? ico('close') : ''}`, 'answer:' + i, done ? (i === q.answer ? 'correct' : i === v ? 'incorrect' : 'dim') : v === i ? 'picked' : '', done ? 'disabled' : `aria-pressed="${v === i}" aria-keyshortcuts="${letter(i)} ${i + 1}"`)).join('')}</div>
 <small class="q-meta">TestQuestions.pdf · p. ${q.page} · ${r.exam ? 'Simulacro' : 'Práctica'}</small>
 ${done ? `<div id="feedback" aria-live="polite">${renderSolution(q, v)}</div>` : ''}
 <div class="foot">${r.exam && r.i > 0 ? button('Anterior', 'prev', 'light', 'aria-keyshortcuts="ArrowLeft"') : ''}${!done ? button(v === -1 ? 'En blanco' : 'Dejar en blanco', 'answer:-1', v === -1 ? 'picked light' : 'light', `title="Dejar en blanco (tecla 0)" aria-keyshortcuts="0" aria-pressed="${v === -1}"`) : ''}
 ${done || r.exam ? button(r.i + 1 === r.list.length ? (r.exam ? 'Corregir' : 'Ver resultado') : 'Siguiente', 'next', 'primary', `aria-keyshortcuts="ArrowRight Enter" ${v == null ? 'disabled' : done ? 'aria-describedby="verdict"' : ''}`) : ''}</div></main>`
}
