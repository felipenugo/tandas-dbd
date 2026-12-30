import { TOPICS } from '../catalog/topics.ts'
import { getEntry, loadStage } from '../state/progress.ts'
import { chapterRangeLabel } from '../state/scope.ts'
import { button, ico, sliders, stack } from '../ui/icons.ts'
import { countText, esc } from '../utils/format.ts'
import { renderScopePill } from './shell.ts'
import type { ProgressMap, Question, QuizRun, ScopeSummary } from '../types.ts'

export interface HomeViewContext {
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
}

function renderTopicList(ctx: HomeViewContext): string {
  return (
    `<div class="subhead"><h2>Temas y subtemas</h2>${ctx.info.isPartial ? renderScopePill(ctx.info) : '<span>Vistas / total</span>'}</div>` +
    ctx.activeChapters
      .map((k) => {
        const all = ctx.chapterQuestions.get(k) ?? []
        const v = all.filter(ctx.isSeen).length
        return button(
          `<span class="code">${String(k).padStart(2, '0')}</span><span class="grow">${TOPICS[k] ?? ''}<span class="track"><i style="width:${all.length ? (100 * v) / all.length : 0}%"></i></span></span><span class="num">${v} / ${all.length}</span>`,
          'chapter:' + k,
          'line',
          'aria-haspopup="dialog" aria-description="Preguntas vistas de este tema. Personalizar tanda."'
        )
      })
      .join('')
  )
}

export function renderHome(ctx: HomeViewContext): string {
  const ids = [...ctx.daily]
  const count = ids.length
  const h = ids.filter((k) => !getEntry(ctx.map, k).fail).length
  const left = ctx.pool.filter((q) => !ctx.isSeen(q)).length
  const stage = loadStage(count, ctx.goal)
  const stackNode =
    stage === 'legend'
      ? button(
          stack(count, ctx.goal),
          'easter-egg',
          'stack-btn',
          'aria-label="Inspeccionar sobrecarga EXPLAIN ANALYZE" title="Inspeccionar sobrecarga EXPLAIN ANALYZE" aria-haspopup="dialog"'
        )
      : stack(count, ctx.goal)
  const groupsCount = Math.ceil(ctx.goal / 5)
  const dots = Array.from({ length: groupsCount }, (_, i) => {
    const cells = Math.min(5, ctx.goal - i * 5)
    return `<span>${Array.from({ length: cells }, (_cell, j) => {
      const r = ids[i * 5 + j]
      return `<i class="${r !== undefined ? (getEntry(ctx.map, r).fail ? 'miss' : 'ok') : ''}"></i>`
    }).join('')}</span>`
  }).join('')
  const statusLine = !count
    ? `Meta diaria · ${chapterRangeLabel(ctx.activeChapters)}.`
    : `${countText(h, 'correcta')} · ${count - h} por corregir`
  return `<div class="grid"><section><div class="hero${stage !== 'normal' ? ' ' + stage : ''}"><div class="subhead"><b>Objetivo de hoy</b><time>${new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</time></div>
 <div class="meter"><h1>${count}<span> / ${ctx.goal}</span></h1>${stackNode}</div><div aria-hidden="true" class="dots">${dots}</div>
 <p>${statusLine}</p>
 ${button(ico('play', true) + (ctx.run ? `Continuar ${esc(ctx.run.label.toLowerCase())} (${ctx.run.i + 1}/${ctx.run.list.length})` : count >= ctx.goal ? 'Practicar 5 más' : 'Empezar 5 preguntas'), ctx.run ? 'resume' : 'daily', 'primary')}
 ${button(sliders + 'Personalizar tanda', 'customize', 'customize', 'aria-haspopup="dialog"')}
 ${ctx.run ? `<div class="hero-sub">${button('Descartar tanda en pausa', 'cancel', 'ghost')}</div>` : ''}</div>
 <div class="quick">${button(ico('loop') + `<span>Para hoy<small>${countText(ctx.pool.filter(ctx.isDue).length, 'repaso')}</small></span>`, 'filter:due')}${button(ico('pin') + `<span>Guardadas<small>${countText(ctx.pool.filter(ctx.isPinned).length, 'pregunta')}</small></span>`, 'filter:pins')}</div>
 <div class="note"><h2>${ctx.pool.length - left} de ${ctx.pool.length} vistas</h2><p>${left ? '15 nuevas al día; después fallos y repasos pendientes.' : 'Temario recorrido. Consigue dos simulacros perfectos y justifica cada duda.'}</p></div></section><section>${renderTopicList(ctx)}</section></div>`
}
