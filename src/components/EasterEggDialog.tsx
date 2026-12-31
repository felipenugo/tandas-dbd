import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.tsx'
import { BRASA_THRESHOLD, getEntry } from '../state/progress.ts'
import type { ProgressMap } from '../types.ts'
import { shareEasterCard } from '../utils/shareCard.ts'
import { Icon, StackSvg } from './Icons.tsx'
import { ModalDialog } from './ModalDialog.tsx'
import { BTN_LIGHT } from './ui.ts'

export const EASTER_DAY_KEY = 'tandas.easter.day'

const LINE_DELAYS_MS = [550, 360, 340, 340, 360, 480, 340, 320] as const
const READ_HOLD_MS = 1650

type ModalPhase = 'running' | 'result' | 'committing'

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function EasterEggDialog({
  daily,
  map,
  goal,
  dark = false,
  onClose
}: {
  daily: ReadonlySet<number>
  map: ProgressMap
  goal: number
  dark?: boolean
  onClose: () => void
}) {
  const i18n = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const shareArtRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef<boolean>(true)
  const shareTimerRef = useRef<number | null>(null)
  const reduced = prefersReducedMotion()
  const isNative = !dark

  const ids = [...daily]
  const hits = ids.filter((k) => !getEntry(map, k).fail).length
  const total = ids.length
  const ratio = total ? ((100 * hits) / total).toFixed(1) : '0.0'
  const overloadFactor = (total / Math.max(1, goal)).toFixed(2)

  const explainLines = [
    `Bitmap Heap Scan on dbd_brain  (actual rows=${total} loops=1)`,
    `  Buffers: shared hit=${hits}  miss=${total - hits}  disk read=0`,
    `  Target rows: ${goal}  (overload factor: ${overloadFactor}x)`,
    `  Hit ratio: ${ratio}%`,
    '  Isolation level: SERIALIZABLE',
    '  Status: BUFFER OVERFLOW [LEGENDARY]',
    'Planning Time: 0.01 ms',
    'Execution Time: 0.00 ms (pinned in RAM)'
  ]
  const totalSteps = explainLines.length + 1

  const [phase, setPhase] = useState<ModalPhase>(() => (reduced ? 'result' : 'running'))
  const [visibleLines, setVisibleLines] = useState<number>(() => (reduced ? totalSteps : 1))
  const [shareState, setShareState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [showLog, setShowLog] = useState<boolean>(false)
  const [hasSeenCard, setHasSeenCard] = useState<boolean>(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current)
        shareTimerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (phase !== 'running') return
    if (visibleLines >= totalSteps) {
      const doneTimer = window.setTimeout(() => setPhase('result'), READ_HOLD_MS)
      return () => window.clearTimeout(doneTimer)
    }
    const delay = LINE_DELAYS_MS[visibleLines - 1] ?? 340
    const timer = window.setTimeout(() => {
      setVisibleLines((n) => Math.min(totalSteps, n + 1))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [phase, visibleLines, totalSteps])

  useEffect(() => {
    if (phase !== 'committing') return
    const timer = window.setTimeout(() => {
      dialogRef.current?.close()
    }, 550)
    return () => window.clearTimeout(timer)
  }, [phase])

  const skipToResult = () => {
    if (phase !== 'running') return
    setVisibleLines(totalSteps)
    setPhase('result')
  }

  const handleCommit = () => {
    if (reduced) {
      dialogRef.current?.close()
      return
    }
    setPhase('committing')
  }

  const handleShare = async () => {
    if (shareState === 'busy') return
    setShareState('busy')
    const svgEl = shareArtRef.current?.querySelector('svg') ?? null
    const dateLabel = i18n.formatDate(Date.now(), {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
    const result = await shareEasterCard({
      svgEl,
      total,
      goal,
      hits,
      ratio,
      subtitle: i18n.t('easter.subtitle'),
      dateLabel,
      shareTitle: 'Tandas · DBD'
    })
    if (!mountedRef.current) return
    if (result === 'shared' || result === 'downloaded') {
      setShareState('done')
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current)
      shareTimerRef.current = window.setTimeout(() => {
        shareTimerRef.current = null
        if (mountedRef.current) setShareState('idle')
      }, 2200)
    } else {
      setShareState('idle')
    }
  }

  const finishedStreaming = visibleLines >= totalSteps
  const statusLabel =
    phase === 'committing'
      ? i18n.t('easter.committing')
      : phase === 'result' || finishedStreaming
        ? 'ANALYZED'
        : 'RUNNING'
  const statusClass =
    phase === 'committing' || (phase === 'running' && !finishedStreaming)
      ? 'bg-[#ff875322] text-[#ff9d6e] border-[#ff87534d]'
      : 'bg-[#ffffff0f] text-[#dbe5f6] border-[#334c70]'

  const renderTerminal = (backToCardButton: boolean) => (
    <div
      className={`rounded-xl bg-[#0b1628] border border-[#243857] overflow-hidden ${phase === 'running' ? 'cursor-pointer' : ''}`}
      onClick={phase === 'running' ? skipToResult : undefined}
      role={phase === 'running' ? 'button' : undefined}
      tabIndex={phase === 'running' ? 0 : undefined}
      aria-label={phase === 'running' ? i18n.t('easter.skipHint') : undefined}
      onKeyDown={
        phase === 'running'
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                skipToResult()
              }
            }
          : undefined
      }
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0f1d33] border-b border-[#243857] font-mono text-[0.74rem] text-[#8fa8cc]">
        <span className="truncate">psql · tandas_dbd</span>
        <div className="flex items-center gap-2 shrink-0">
          {backToCardButton ? (
            <button
              type="button"
              className="relative after:absolute after:inset-x-0 after:top-1/2 after:-translate-y-1/2 after:h-11 min-h-0 h-auto px-2 py-0.5 rounded-full border border-[#334c70] bg-[#12233f] text-[#dbe5f6] text-[0.68rem] font-semibold hover:bg-[#23395a] hover:text-white"
              onClick={() => setShowLog(false)}
            >
              {i18n.t('easter.backToCard')}
            </button>
          ) : (
            phase === 'running' && (
              <span className="text-[#8fa8cc] max-[420px]:hidden">{i18n.t('easter.skipHint')}</span>
            )
          )}
          <span
            className={`px-2 py-0.5 rounded-full border text-[0.68rem] font-bold tracking-[0.04em] ${statusClass}`}
          >
            {statusLabel}
          </span>
        </div>
      </div>
      <pre className="explain-plan m-0 p-3.5 text-[#eef3ff] overflow-x-auto text-[0.8rem] leading-[1.55] font-medium font-mono min-h-[228px]">
        <code>
          <span className="block text-[#ff8753]">
            {'> EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM dbd_brain;'}
            {phase === 'running' && visibleLines === 1 && (
              <span aria-hidden="true" className="easter-cursor" />
            )}
          </span>
          {explainLines.slice(0, Math.max(0, visibleLines - 1)).map((line, idx) => (
            <span
              key={idx}
              className={`easter-line block ${idx === 5 ? 'text-[#ff9d6e] font-semibold' : idx >= 6 ? 'text-[#9bb2d4]' : 'text-[#eef3ff]'}`}
            >
              {line}
              {phase === 'running' && visibleLines === idx + 2 && (
                <span aria-hidden="true" className="easter-cursor" />
              )}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )

  const playMorph = !hasSeenCard && !reduced

  return (
    <ModalDialog
      title="EXPLAIN (ANALYZE, BUFFERS)"
      titleId="easter-title"
      className={isNative ? 'builder easter-dialog' : 'builder easter-dialog easter-dialog--hero'}
      dialogRef={dialogRef}
      headClassName="pb-3 border-b border-line"
      onClose={onClose}
    >
      {/* Hidden SVG ref used strictly to serialize Brasa into the PNG share card */}
      <div ref={shareArtRef} aria-hidden="true" className="hidden">
        <StackSvg count={total} goal={goal} className="w-[152px]" />
      </div>

      <div className="easter-body px-(--gutter) pt-3 pb-[18px] overflow-y-auto">
        {phase === 'committing' ? (
          <div
            className={`flex flex-col items-center justify-center min-h-[268px] py-8 px-4 ${
              isNative ? 'rounded-2xl bg-[#12233f] border border-[#243857]' : ''
            }`}
          >
            <p className="m-0 font-mono text-[1.1rem] font-semibold tracking-[0.04em] text-[#ff9d6e]">
              {i18n.t('easter.committing')};
            </p>
            <p className="mt-1.5 mb-0 text-[0.9rem] text-[#dbe5f6] text-center">
              {i18n.t('easter.committed')}
            </p>
          </div>
        ) : phase === 'result' && !showLog ? (
          <>
            <div
              className={`easter-result relative flex flex-col items-center justify-center min-h-[268px] py-4 px-4 ${
                isNative ? 'rounded-2xl bg-[#12233f] border border-[#243857]' : ''
              }`}
            >
              <button
                type="button"
                className="absolute top-2.5 right-2.5 after:absolute after:inset-x-0 after:top-1/2 after:-translate-y-1/2 after:h-11 min-h-0 h-auto px-2.5 py-1 rounded-full border border-[#334c70] bg-[#0f1d33] text-[#dbe5f6] font-mono text-[0.7rem] font-semibold hover:bg-[#23395a] hover:text-white"
                onClick={() => {
                  setHasSeenCard(true)
                  setShowLog(true)
                }}
              >
                {i18n.t('easter.viewExplain')}
              </button>
              <div className="relative w-[168px] h-[146px] flex items-center justify-center mt-2">
                {playMorph ? (
                  <>
                    <span aria-hidden="true" className="easter-commit-ring" />
                    <StackSvg
                      count={BRASA_THRESHOLD - 1}
                      goal={goal}
                      stageOverride="critical"
                      className="easter-morph-out absolute inset-0 m-auto w-[148px] max-w-full"
                    />
                    <StackSvg
                      count={total}
                      goal={goal}
                      className="easter-morph-in absolute inset-0 m-auto w-[148px] max-w-full"
                    />
                  </>
                ) : (
                  <StackSvg count={total} goal={goal} className="w-[148px] max-w-full" />
                )}
              </div>
              <div className="mt-3 text-center text-[0.85rem] font-semibold text-[#bed0e6]">
                {i18n.t('nav.home')} · {i18n.scopeName('all')}
              </div>
              <div className="mt-1 flex items-baseline justify-center gap-2 font-mono tabular-nums">
                <span className="text-[1.45rem] font-extrabold text-[#eef3ff]">
                  {total}
                  <span className="text-[0.88rem] font-semibold text-[#8fa8cc]"> / {goal}</span>
                </span>
                <span className="text-[0.86rem] font-bold text-[#ff9d6e]">
                  {overloadFactor}x · {ratio}%
                </span>
              </div>
            </div>
            <p
              className={`m-0 mt-3 min-h-[1.45em] text-[0.94rem] text-center ${
                isNative ? 'text-muted' : 'text-[#dbe5f6]'
              }`}
            >
              {i18n.t('easter.subtitle')}
            </p>
          </>
        ) : (
          <>
            {renderTerminal(phase === 'result' && showLog)}
            <p
              className={`m-0 mt-3 min-h-[1.45em] text-[0.94rem] text-center transition-opacity duration-300 ${
                isNative ? 'text-muted' : 'text-[#dbe5f6]'
              } ${phase === 'result' ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden={phase !== 'result'}
            >
              {i18n.t('easter.subtitle')}
            </p>
          </>
        )}
      </div>

      {phase !== 'committing' && (
        <div className="builder-foot flex-none px-(--gutter) pt-3.5 pb-[calc(18px+env(safe-area-inset-bottom))] border-t border-line">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className={
                isNative
                  ? `${BTN_LIGHT} shrink-0 min-h-[50px] px-4 font-semibold text-[0.95rem] disabled:opacity-45`
                  : 'border border-[#435b7e] text-[#f2f6ff] hover:bg-[#23395a] hover:text-white disabled:opacity-45 shrink-0 min-h-[50px] px-4 font-semibold text-[0.95rem]'
              }
              disabled={phase === 'running' || shareState === 'busy'}
              onClick={() => void handleShare()}
            >
              <Icon name="share" />
              {shareState === 'busy'
                ? i18n.t('easter.sharing')
                : shareState === 'done'
                  ? i18n.t('easter.shared')
                  : i18n.t('easter.share')}
            </button>
            <button
              type="button"
              className="flex-1 min-h-[50px] font-[780] text-[1rem] bg-orange text-[#12233f] hover:bg-[#ff9d6e] hover:text-[#12233f] disabled:opacity-45"
              disabled={phase === 'running'}
              onClick={handleCommit}
            >
              {i18n.t('easter.commit')}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  )
}

export function maybeTriggerEasterEgg(dailySize: number, currentDay: number): boolean {
  if (dailySize < BRASA_THRESHOLD || document.querySelector('dialog[open]')) return false
  try {
    if (localStorage.getItem(EASTER_DAY_KEY) === String(currentDay)) return false
    localStorage.setItem(EASTER_DAY_KEY, String(currentDay))
  } catch {
    /* storage unavailable */
  }
  return true
}
