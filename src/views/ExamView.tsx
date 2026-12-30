import { chapterRangeLabel } from '../state/scope.ts'

export function mockOptions(poolLength: number): number[] {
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
      <div className="segments">
        {opts.map((n) => (
          <button
            key={n}
            type="button"
            className={effectiveQty === n ? 'on' : undefined}
            aria-pressed={effectiveQty === n}
            disabled={n > poolLength}
            onClick={() => onSelectQty(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="primary" onClick={() => onStartMock(effectiveQty)}>
        Empezar {effectiveQty} preguntas
      </button>
      <div className="note">
        <h2>Objetivo 10/10</h2>
        Nota sobre 10 contando aciertos, con blancos aparte y sin penalización.
      </div>
    </>
  )
}
