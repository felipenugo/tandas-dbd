import { BTN_PRIMARY, SEG_BTN, SEG_BTN_OFF, SEG_BTN_ON, SEGMENTS_WRAP } from '../components/ui.ts'
import { useI18n } from '../i18n/I18nProvider.tsx'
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
  const i18n = useI18n()
  const opts = mockOptions(poolLength)
  const valid = opts.filter((n) => n <= poolLength)
  const effectiveQty = valid.includes(qty) ? qty : (valid[valid.length - 1] ?? poolLength)

  return (
    <>
      <h1>{i18n.t('exam.title')}</h1>
      <p>{i18n.t('exam.lead', { range: chapterRangeLabel(activeChapters, i18n) })}</p>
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
        {i18n.t('exam.start', { count: effectiveQty })}
      </button>
      <div className="mt-7 max-w-[55ch] text-muted">
        <h2 className="text-ink">{i18n.t('exam.goalTitle')}</h2>
        {i18n.t('exam.goalBody')}
      </div>
    </>
  )
}
