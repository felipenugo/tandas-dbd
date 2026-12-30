import { chapterRangeLabel } from '../state/scope.ts'
import { button } from '../ui/icons.ts'

export function mockOptions(poolLength: number): number[] {
  const base = [10, 15, 20, 30]
  if (poolLength < 10) return [poolLength]
  return base
}

export interface ExamViewContext {
  poolLength: number
  activeChapters: readonly number[]
  qty: number
}

export function renderExamPage(ctx: ExamViewContext): { html: string; qty: number } {
  const opts = mockOptions(ctx.poolLength)
  const valid = opts.filter((n) => n <= ctx.poolLength)
  const qty = valid.includes(ctx.qty) ? ctx.qty : (valid[valid.length - 1] ?? ctx.poolLength)
  const html = `<h1>Simulacro</h1><p>Mezcla aleatoria (${chapterRangeLabel(ctx.activeChapters)}). Corrección al terminar.</p><div class="segments">${opts.map((n) => button(n, 'qty:' + n, qty === n ? 'on' : '', `aria-pressed="${qty === n}"${n > ctx.poolLength ? ' disabled' : ''}`)).join('')}</div>
 ${button(`Empezar ${qty} preguntas`, 'mock', 'primary')}<div class="note"><h2>Objetivo 10/10</h2>Nota sobre 10 contando aciertos, con blancos aparte y sin penalización.</div>`
  return { html, qty }
}
