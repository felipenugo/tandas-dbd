import { useEffect, useRef } from 'react'
import { sectionCode } from '../catalog/topics.ts'
import { Icon } from '../components/Icons.tsx'
import { FocusButton, ThemeButton } from '../components/Shell.tsx'
import { SolutionCard } from '../components/SolutionBlock.tsx'
import { BTN_ICON, BTN_LIGHT, BTN_PRIMARY, CONTAINER_NARROW } from '../components/ui.ts'
import { useI18n } from '../i18n/I18nProvider.tsx'
import type { LangCode } from '../i18n/index.ts'
import type { Question, QuizRun } from '../types.ts'
import { letter } from '../utils/format.ts'

export function QuizView({
  run,
  Q,
  dark,
  focusMode,
  direction,
  focusNextSignal,
  isPinned,
  mainRef,
  questionLang = 'ca',
  whyLang = 'es',
  onPause,
  onToggleFocus,
  onToggleTheme,
  onTogglePin,
  onAnswer,
  onPrev,
  onNext
}: {
  run: QuizRun
  Q: Record<number, Question>
  dark: boolean
  focusMode: boolean
  direction: string
  focusNextSignal: number
  isPinned: (q: Question) => boolean
  mainRef: React.RefObject<HTMLElement | null>
  questionLang?: LangCode
  whyLang?: LangCode
  onPause: () => void
  onToggleFocus: () => void
  onToggleTheme: () => void
  onTogglePin: (qid: number) => void
  onAnswer: (choice: number, fromKeyboard: boolean) => void
  onPrev: () => void
  onNext: () => void
}) {
  const i18n = useI18n()
  const feedbackRef = useRef<HTMLDivElement>(null)
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const prevDoneRef = useRef<boolean>(false)

  const qid = run.list[run.i]
  const q = qid !== undefined ? Q[qid] : undefined
  const v = run.answers[run.i]
  const done = v !== undefined && !run.exam
  const pinned = q ? isPinned(q) : false
  const isLongRun = run.list.length > 30

  useEffect(() => {
    if (done && !prevDoneRef.current) {
      if (focusNextSignal > 0) {
        nextBtnRef.current?.focus({ preventScroll: true })
      }
      const f = feedbackRef.current
      if (f) {
        const rect = f.getBoundingClientRect()
        const foot = mainRef.current?.querySelector<HTMLElement>('.foot')
        const available = window.innerHeight - (foot?.offsetHeight ?? 0)
        const offset = Math.min(rect.top - 16, rect.bottom - available + 16)
        if (offset > 0) window.scrollBy(0, Math.ceil(offset))
        f.classList.add('revealed')
      }
    }
    prevDoneRef.current = done
  }, [done, focusNextSignal, mainRef, run.i])

  if (!q) return null

  return (
    <main
      ref={mainRef}
      id="contenido"
      tabIndex={-1}
      className={`quiz${focusMode ? ' focused' : ''}${direction ? ' ' + direction : ''} ${CONTAINER_NARROW} flex-1 flex flex-col pb-10 wrap-anywhere max-[780px]:min-h-[100svh] max-[780px]:pb-0 [&_button]:scroll-mb-24 [&_button]:focus-visible:outline-offset-1`}
    >
      <header
        className={`grid grid-cols-[1fr_auto_1fr] items-center gap-2 max-[780px]:min-h-[70px] max-[780px]:grid-cols-[1fr_auto_auto] max-[780px]:gap-2.5 max-[365px]:gap-[5px] ${
          focusMode ? 'min-h-[54px]' : 'min-h-[66px]'
        }`}
      >
        <div className="justify-self-start min-w-0">
          <button
            type="button"
            className={`${BTN_LIGHT} ${focusMode ? 'inline-flex' : 'hidden max-[780px]:inline-flex'} max-[365px]:p-1.5 max-[365px]:gap-0.5 ${
              isLongRun ? 'max-[365px]:text-[0px] max-[365px]:gap-0 max-[365px]:min-w-[44px]' : ''
            }`}
            aria-label={i18n.t('quiz.home')}
            title={i18n.t('quiz.homeTitle')}
            aria-keyshortcuts="Escape"
            onClick={onPause}
          >
            <Icon name="back" />
            {i18n.t('quiz.home')}
          </button>
          {!focusMode && (
            <span className="block text-[0.9rem] font-bold text-muted whitespace-nowrap overflow-hidden text-ellipsis max-w-full max-[780px]:hidden">
              {i18n.runLabel(run.label, run.chapter)}
            </span>
          )}
        </div>
        <b
          className={`justify-self-center m-0 whitespace-nowrap max-[780px]:text-[0.92rem] max-[365px]:text-[0.84rem] ${
            focusMode ? 'opacity-62' : ''
          }`}
        >
          {run.i + 1} / {run.list.length}
        </b>
        <div className="justify-self-end flex items-center gap-1.5 max-[365px]:gap-0">
          <FocusButton focusMode={focusMode} onToggle={onToggleFocus} />
          <ThemeButton
            dark={dark}
            extra={focusMode ? '' : 'hidden max-[780px]:inline-flex'}
            onToggle={onToggleTheme}
          />
          <button
            type="button"
            className={`${BTN_ICON}${pinned ? ' text-blue' : ''}`}
            aria-label={pinned ? i18n.t('common.pinRemove') : i18n.t('common.pinSave')}
            aria-pressed={pinned}
            onClick={() => onTogglePin(q.id)}
          >
            <Icon name="pin" filled={pinned} />
          </button>
        </div>
      </header>

      {!focusMode &&
        (isLongRun ? (
          <div
            className="mb-5 max-[780px]:mb-[22px] flex bg-line rounded-[8px] overflow-hidden"
            aria-hidden="true"
          >
            <i
              className="h-1.5 rounded-[4px] bg-blue flex-none"
              style={{ width: `${(100 * (run.i + 1)) / run.list.length}%` }}
            />
          </div>
        ) : (
          <div className="mb-5 max-[780px]:mb-[22px] flex gap-1" aria-hidden="true">
            {run.list.map((n, i) => {
              const response = run.answers[i]
              const isHere = i === run.i
              const hasState = response != null
              const stateCls = !hasState
                ? isHere
                  ? 'bg-orange'
                  : 'bg-line'
                : response === -1
                  ? 'bg-transparent border border-dashed border-muted'
                  : run.exam
                    ? 'bg-blue'
                    : response === Q[n]?.answer
                      ? 'bg-green-bar'
                      : 'bg-red-bar'
              return (
                <i
                  key={n}
                  className={`min-w-[2px] flex-1 h-1.5 rounded-[4px] ${stateCls}${
                    hasState && isHere
                      ? ' outline-[1.5px] outline-ink dark:outline-[#9ab4d6] outline-offset-1'
                      : ''
                  }`}
                />
              )
            })}
          </div>
        ))}

      {!focusMode && (
        <small>
          {sectionCode(q)} {i18n.sectionTitle(sectionCode(q), q.section)} · #{q.id}
        </small>
      )}
      <h1
        lang={questionLang}
        className={`text-[clamp(1.32rem,3vw,1.74rem)] font-[740] tracking-[-0.02em] leading-[1.36] mb-5 text-pretty ${
          focusMode ? 'mt-[18px]' : 'mt-2.5'
        }`}
      >
        {q.question}
      </h1>

      <div className="options grid gap-2.5 mb-4">
        {q.options.map((o, i) => {
          const isCorrect = done && i === q.answer
          const isWrong = done && i === v && i !== q.answer
          const isDim = done && i !== q.answer && i !== v
          const isPicked = !done && v === i
          const btnCls = isCorrect
            ? 'bg-green-bg text-green border-green-line'
            : isWrong
              ? 'bg-red-bg text-red border-red-line'
              : isPicked
                ? 'text-blue bg-blue-soft border-blue'
                : isDim
                  ? 'bg-surface border-line text-muted'
                  : 'bg-surface border-line hover:bg-surface-3 hover:text-ink dark:hover:bg-[#304968] dark:hover:text-white'
          const badgeCls = isPicked
            ? 'bg-blue text-white dark:text-[#12233f]'
            : isCorrect || isWrong
              ? 'bg-surface dark:bg-[#0003]'
              : 'bg-surface-2'
          return (
            <button
              key={i}
              type="button"
              data-option={i}
              disabled={done}
              aria-pressed={done ? undefined : v === i}
              aria-keyshortcuts={done ? undefined : `${letter(i)} ${i + 1}`}
              className={`min-h-[63px] border-[1.5px] text-left justify-start p-[15px] gap-[15px] leading-[1.4] max-[780px]:p-3 max-[780px]:gap-2.5 [&_svg]:shrink-0 ${btnCls}`}
              onClick={(e) => onAnswer(i, e.detail === 0)}
            >
              <span
                className={`grid place-items-center h-8 w-8 shrink-0 rounded-[8px] text-[0.9rem] ${badgeCls}`}
              >
                {letter(i)}
              </span>
              <b lang={questionLang} className="flex-1 min-w-0 font-[580]">
                {o}
              </b>
              {isCorrect && <Icon name="yes" />}
              {isWrong && <Icon name="close" />}
            </button>
          )
        })}
      </div>

      {!focusMode && (
        <small className="mb-[18px]">
          TestQuestions.pdf · p. {q.page} ·{' '}
          {run.exam ? i18n.t('quiz.modeExam') : i18n.t('quiz.modePractice')}
        </small>
      )}

      {done && (
        <div ref={feedbackRef} id="feedback" className="mt-4 scroll-mt-3" aria-live="polite">
          <SolutionCard question={q} choice={v} questionLang={questionLang} whyLang={whyLang} />
        </div>
      )}

      <div className="foot sticky z-1 bottom-0 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] flex items-center justify-between gap-2.5 bg-bg mt-3.5 max-[780px]:mt-auto max-[780px]:pt-[15px] max-[365px]:gap-1">
        {run.exam && run.i > 0 && (
          <button
            type="button"
            className={`${BTN_LIGHT} min-h-[54px] max-[780px]:text-[0.88rem] max-[780px]:p-2 max-[450px]:text-[0.8rem] max-[365px]:p-[5px]`}
            aria-keyshortcuts="ArrowLeft"
            onClick={onPrev}
          >
            {i18n.t('quiz.prev')}
          </button>
        )}
        {!done && (
          <button
            type="button"
            className={`min-h-[54px] max-[780px]:text-[0.88rem] max-[780px]:p-2 max-[450px]:text-[0.8rem] max-[365px]:p-[5px] ${
              v === -1
                ? 'text-blue bg-blue-soft dark:bg-[#233f69] dark:hover:bg-[#294875] shadow-[inset_0_0_0_2px_var(--blue)]'
                : BTN_LIGHT
            }`}
            title={i18n.t('quiz.leaveBlankTitle')}
            aria-keyshortcuts="0"
            aria-pressed={v === -1}
            onClick={(e) => onAnswer(-1, e.detail === 0)}
          >
            {v === -1 ? i18n.t('quiz.blank') : i18n.t('quiz.leaveBlank')}
          </button>
        )}
        {(done || run.exam) && (
          <button
            ref={nextBtnRef}
            type="button"
            className={`${BTN_PRIMARY} m-0 flex-1 font-[780] disabled:opacity-100 disabled:bg-[#e6ebf2] disabled:text-[#566578] dark:disabled:bg-[#1b2b40] dark:disabled:text-[#aabdd5] max-[780px]:text-[0.88rem] max-[780px]:p-2 max-[450px]:text-[0.95rem] max-[365px]:p-[5px]`}
            aria-keyshortcuts="ArrowRight Enter"
            disabled={v == null}
            aria-describedby={done ? 'verdict' : undefined}
            onClick={onNext}
          >
            {run.i + 1 === run.list.length
              ? run.exam
                ? i18n.t('quiz.grade')
                : i18n.t('quiz.seeResult')
              : i18n.t('quiz.next')}
          </button>
        )}
      </div>
    </main>
  )
}
