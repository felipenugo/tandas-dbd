import { BTN_PRIMARY, SEG_BTN, SEG_BTN_OFF, SEG_BTN_ON, SEGMENTS_WRAP } from '../components/ui.ts'
import { chapterRangeLabel } from '../state/scope.ts'

function mockOptions(poolLength: number): number[] {
  const base = [10, 15, 20, 30]
  if (poolLength < 10) return [poolLength]
  return base
}

export function ExamView({
  poolLength,
  activeChapters,
  qty,
  onSelectQty,
  onStartMock
}: {
  poolLength: number
  activeChapters: readonly number[]
  qty: number
  onSelectQty: (n: number) => void
  onStartMock: (n: number) => void
}) {
  const opts = mockOptions(poolLength)
  const valid = opts.filter((n) => n <= poolLength)
  const effectiveQty = valid.includes(qty) ? qty : (valid[valid.length - 1] ?? poolLength)

  return (
    <>
      <h1>Simulacro</h1>
      <p>Mezcla aleatoria ({chapterRangeLabel(activeChapters)}). Corrección al terminar.</p>
      <div className={SEGMENTS_WRAP}>
        {opts.map((n) => {
          const on = effectiveQty === n
          return (
            <button
              key={n}
              type="button"
              className={`${SEG_BTN} max-[365px]:basis-1/2 ${on ? SEG_BTN_ON : SEG_BTN_OFF}`}
              aria-pressed={on}
              disabled={n > poolLength}
              onClick={() => onSelectQty(n)}
            >
              {n}
            </button>
          )
        })}
      </div>
      <button type="button" className={BTN_PRIMARY} onClick={() => onStartMock(effectiveQty)}>
        Empezar {effectiveQty} preguntas
      </button>
      <div className="mt-7 max-w-[55ch] text-muted">
        <h2 className="text-ink">Objetivo 10/10</h2>
        Nota sobre 10 contando aciertos, con blancos aparte y sin penalización.
      </div>
    </>
  )
}
