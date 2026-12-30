import { useState } from 'react'
import { Icon } from '../components/Icons.tsx'
import { ReasonBlock, SourceLine } from '../components/SolutionBlock.tsx'
import { BTN_HOVER, BTN_LIGHT, SUBHEAD } from '../components/ui.ts'
import { useI18n } from '../i18n/I18nProvider.tsx'
import { isRetryMissesLabel } from '../i18n/index.ts'
import type { LangCode } from '../i18n/index.ts'
import { validPlan } from '../state/storage.ts'
import type { Question, QuizPlan, QuizRun, SectionInfo } from '../types.ts'
import { day, letter } from '../utils/format.ts'

function RecapCard({
  question,
  answer,
  pinned,
  hidden,
  questionLang,
  whyLang,
  onTogglePin
}: {
  question: Question
  answer: number
  pinned: boolean
  hidden: boolean
  questionLang: LangCode
  whyLang: LangCode
  onTogglePin: (qid: number) => void
}) {
  const i18n = useI18n()
  const hit = answer === question.answer
  const [isOpen, setIsOpen] = useState(!hit)

  return (
    <details
      data-q={question.id}
      className={hidden ? 'hidden' : undefined}
      open={isOpen}
      onToggle={(e) => setIsOpen(e.currentTarget.open)}
    >
      <summary>
        <small className={hit ? 'text-green' : 'text-red'}>
          #{question.id} ·{' '}
          {hit
            ? i18n.t('recap.statusHit')
            : answer === -1
              ? i18n.t('recap.statusBlank')
              : i18n.t('recap.statusMiss')}{' '}
          · p. {question.page}
        </small>
        <span lang={questionLang}>{question.question}</span>
      </summary>
      {question.options.map((o, j) => {
        const right = j === question.answer
        const chosen = j === answer
        const label = right
          ? chosen
            ? i18n.t('recap.yourAnswerCorrect')
            : i18n.t('recap.correct')
          : chosen
            ? i18n.t('recap.yourAnswer')
            : ''
        return (
          <p
            key={j}
            className={`flex gap-2.5 px-3 py-2.5 rounded-[10px] my-1 ${
              right
                ? 'bg-green-bg text-green font-[650]'
                : chosen
                  ? 'bg-red-bg text-red font-[650]'
                  : 'text-muted'
            }`}
          >
            <b>{letter(j)}.</b>
            <span className="flex-1 min-w-0">
              {label && <small className="font-[780] text-inherit mb-[3px]">{label}</small>}
              <span lang={questionLang}>{o}</span>
            </span>
            {right ? <Icon name="yes" /> : chosen ? <Icon name="close" /> : null}
          </p>
        )
      })}
      <div className="mt-3">
        <SourceLine question={question} />
      </div>
      <ReasonBlock question={question} whyLang={whyLang} />
      <button type="button" className={BTN_LIGHT} onClick={() => onTogglePin(question.id)}>
        {pinned ? i18n.t('common.pinRemove') : i18n.t('common.pinSaveLong')}
      </button>
    </details>
  )
}

export function RecapView({
  run,
  Q,
  sections,
  totalQuestions,
  isPinned,
  questionLang = 'ca',
  whyLang = 'es',
  onTogglePin,
  onRedoMisses,
  onStartMock,
  onEditPlan,
  onOpenChapter,
  onStartDaily,
  onGoHome
}: {
  run: QuizRun
  Q: Record<number, Question>
  sections: ReadonlyMap<string, SectionInfo>
  totalQuestions: number
  isPinned: (q: Question) => boolean
  questionLang?: LangCode
  whyLang?: LangCode
  onTogglePin: (qid: number) => void
  onRedoMisses: () => void
  onStartMock: (n: number) => void
  onEditPlan: (plan?: QuizPlan) => void
  onOpenChapter: (chapter: number) => void
  onStartDaily: () => void
  onGoHome: () => void
}) {
  const i18n = useI18n()
  const [errorsOnly, setErrorsOnly] = useState(false)

  const n = run.list.length
  const missed = run.list.filter((qid, i) => Q[qid]?.answer !== run.answers[i]).length
  const ok = n - missed
  const blank = run.answers.filter((v) => v === -1).length
  const score = ((10 * ok) / n).toLocaleString(i18n.locale(), { maximumFractionDigits: 2 })
  const prioritizeRetry = missed > 0 && (run.exam || isRetryMissesLabel(run.label) || missed > ok)

  const primaryActionCls =
    'min-h-[54px] w-full bg-orange text-[#152139] text-[1.05rem] font-[780] hover:bg-[#ffa87c] hover:text-[#152139] focus-visible:outline-[2.5px] focus-visible:outline-ink dark:focus-visible:outline-white focus-visible:outline-offset-2 max-[365px]:text-[0.92rem] max-[365px]:px-[9px]'
  const lightActionCls = `flex-auto max-[365px]:text-[0.92rem] max-[365px]:px-[9px] ${BTN_LIGHT}`
  const nextClass = prioritizeRetry ? lightActionCls : primaryActionCls

  const nextBtn = run.exam ? (
    <button key="next" type="button" className={nextClass} onClick={() => onStartMock(n)}>
      {i18n.t('recap.anotherExam', { count: n })}
    </button>
  ) : validPlan(run.plan, sections, totalQuestions) ? (
    <button
      key="next"
      type="button"
      className={nextClass}
      aria-haspopup="dialog"
      onClick={() => onEditPlan(run.plan)}
    >
      {i18n.t('recap.anotherCustom')}
    </button>
  ) : run.chapter != null ? (
    <button
      key="next"
      type="button"
      className={nextClass}
      onClick={() => onOpenChapter(run.chapter!)}
    >
      {i18n.t('recap.anotherChapter', { topic: i18n.topicName(run.chapter) })}
    </button>
  ) : (
    <button key="next" type="button" className={nextClass} onClick={onStartDaily}>
      {i18n.t('recap.anotherFive')}
    </button>
  )

  const retryLabel =
    blank === 0
      ? i18n.t('recap.retryMisses')
      : blank === missed
        ? i18n.t('recap.retryBlanks')
        : i18n.t('recap.retryBoth')
  const retryBtn = missed ? (
    <button
      key="retry"
      type="button"
      className={
        prioritizeRetry
          ? primaryActionCls
          : 'flex-auto bg-blue-soft text-blue border-[1.5px] border-blue-line font-[720] hover:bg-blue-hover hover:text-blue max-[365px]:text-[0.92rem] max-[365px]:px-[9px]'
      }
      onClick={onRedoMisses}
    >
      <Icon name="loop" />
      {retryLabel} ({missed})
    </button>
  ) : null

  return (
    <section className="min-w-0">
      <small className="mb-2">
        {i18n.runLabel(run.label, run.chapter)} · {i18n.shortDate(day(run.started))}
      </small>
      <h1 className="mb-4">
        {i18n.t('recap.hitsHeading', {
          hits: ok,
          total: n,
          label: ok === 1 ? i18n.t('recap.hitOne') : i18n.t('recap.hitOther')
        })}
      </h1>
      <div
        className={`mb-2.5 ${n > 30 ? 'grid grid-cols-30 gap-[3px]' : 'flex gap-1'}`}
        aria-hidden="true"
      >
        {run.list.map((k, i) => {
          const ans = run.answers[i]
          const cls =
            ans === -1
              ? 'bg-transparent border border-dashed border-muted'
              : ans === Q[k]?.answer
                ? 'bg-green-bar'
                : 'bg-red-bar'
          return <i key={k} className={`min-w-[2px] flex-1 h-1.5 rounded-[4px] ${cls}`} />
        })}
      </div>
      <p>
        {i18n.t('recap.meta', {
          errors: i18n.plural('error', missed - blank),
          blank
        })}
        {n === 10 ? '' : ` · ${score}/10`}
      </p>
      <div className="flex flex-wrap gap-2.5 mt-5 mb-6">
        {prioritizeRetry ? (
          <>
            {retryBtn}
            {nextBtn}
          </>
        ) : (
          <>
            {nextBtn}
            {retryBtn}
          </>
        )}
        <button type="button" className={lightActionCls} onClick={onGoHome}>
          {i18n.t('recap.backHome')}
        </button>
      </div>
      <div className={SUBHEAD}>
        <h2 className="m-0">{i18n.t('recap.correctionTitle')}</h2>
        {missed > 0 && ok > 0 && (
          <button
            type="button"
            className={`toggle-errors text-[0.875rem] text-blue px-2 -mr-2 max-[365px]:text-[0.8rem] ${BTN_HOVER}`}
            aria-pressed={errorsOnly}
            onClick={() => setErrorsOnly((prev) => !prev)}
          >
            {errorsOnly ? i18n.t('recap.showAll') : i18n.t('recap.onlyMistakes')}
          </button>
        )}
      </div>
      {run.list.map((k, i) => {
        const q = Q[k]
        const ans = run.answers[i]
        if (!q || ans === undefined) return null
        const hit = ans === q.answer
        return (
          <RecapCard
            key={q.id}
            question={q}
            answer={ans}
            pinned={isPinned(q)}
            hidden={errorsOnly && hit}
            questionLang={questionLang}
            whyLang={whyLang}
            onTogglePin={onTogglePin}
          />
        )
      })}
    </section>
  )
}
