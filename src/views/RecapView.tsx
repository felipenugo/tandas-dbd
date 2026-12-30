import { useState } from 'react'
import { TOPICS } from '../catalog/topics.ts'
import { Icon } from '../components/Icons.tsx'
import { ReasonBlock, SourceLine } from '../components/SolutionBlock.tsx'
import { validPlan } from '../state/storage.ts'
import type { Question, QuizPlan, QuizRun, SectionInfo } from '../types.ts'
import { countText, day, letter, shortDate } from '../utils/format.ts'

function RecapCard({
  question,
  answer,
  pinned,
  onTogglePin
}: {
  question: Question
  answer: number
  pinned: boolean
  onTogglePin: (qid: number) => void
}) {
  const hit = answer === question.answer
  const [isOpen, setIsOpen] = useState(!hit)

  return (
    <details
      data-q={question.id}
      className={hit ? 'solved' : undefined}
      open={isOpen}
      onToggle={(e) => setIsOpen(e.currentTarget.open)}
    >
      <summary>
        <small className={hit ? 'hit' : 'miss'}>
          #{question.id} · {hit ? 'Acierto' : answer === -1 ? 'En blanco' : 'Error'} · p.{' '}
          {question.page}
        </small>
        <span lang="ca">{question.question}</span>
      </summary>
      {question.options.map((o, j) => {
        const right = j === question.answer
        const chosen = j === answer
        const label = right
          ? chosen
            ? 'Tu respuesta · Correcta'
            : 'Correcta'
          : chosen
            ? 'Tu respuesta'
            : ''
        return (
          <p key={j} className={`recap-choice ${right ? 'hit' : chosen ? 'miss' : ''}`}>
            <b>{letter(j)}.</b>
            <span>
              {label && <small>{label}</small>}
              <span lang="ca">{o}</span>
            </span>
            {right ? <Icon name="yes" /> : chosen ? <Icon name="close" /> : null}
          </p>
        )
      })}
      <SourceLine question={question} />
      <ReasonBlock question={question} />
      <button type="button" className="light" onClick={() => onTogglePin(question.id)}>
        {pinned ? 'Quitar marca' : 'Guardar para repasar'}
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
  onTogglePin: (qid: number) => void
  onRedoMisses: () => void
  onStartMock: (n: number) => void
  onEditPlan: (plan?: QuizPlan) => void
  onOpenChapter: (chapter: number) => void
  onStartDaily: () => void
  onGoHome: () => void
}) {
  const [errorsOnly, setErrorsOnly] = useState(false)

  const n = run.list.length
  const missed = run.list.filter((qid, i) => Q[qid]?.answer !== run.answers[i]).length
  const ok = n - missed
  const blank = run.answers.filter((v) => v === -1).length
  const score = ((10 * ok) / n).toLocaleString('es-ES', { maximumFractionDigits: 2 })
  const prioritizeRetry =
    missed > 0 && (run.exam || run.label === 'Repaso de fallos' || missed > ok)
  const nextClass = prioritizeRetry ? 'light' : 'primary'

  const nextBtn = run.exam ? (
    <button key="next" type="button" className={nextClass} onClick={() => onStartMock(n)}>
      Otro simulacro ({n})
    </button>
  ) : validPlan(run.plan, sections, totalQuestions) ? (
    <button
      key="next"
      type="button"
      className={nextClass}
      aria-haspopup="dialog"
      onClick={() => onEditPlan(run.plan)}
    >
      Otra tanda a medida
    </button>
  ) : run.chapter != null ? (
    <button
      key="next"
      type="button"
      className={nextClass}
      onClick={() => onOpenChapter(run.chapter!)}
    >
      Otra tanda de {TOPICS[run.chapter] ?? ''}
    </button>
  ) : (
    <button key="next" type="button" className={nextClass} onClick={onStartDaily}>
      Otra tanda de 5
    </button>
  )

  const retryLabel =
    blank === 0
      ? 'Repetir fallos'
      : blank === missed
        ? 'Repetir preguntas en blanco'
        : 'Repetir fallos y blancos'
  const retryBtn = missed ? (
    <button
      key="retry"
      type="button"
      className={prioritizeRetry ? 'primary' : 'secondary-retry'}
      onClick={onRedoMisses}
    >
      <Icon name="loop" />
      {retryLabel} ({missed})
    </button>
  ) : null

  return (
    <section className={`summary${errorsOnly ? ' errors-only' : ''}`}>
      <small>
        {run.label} · {shortDate(day(run.started))}
      </small>
      <h1>
        {ok} / {n} {ok === 1 ? 'acierto' : 'aciertos'}
      </h1>
      <div className={`bar${n > 30 ? ' many' : ''}`} aria-hidden="true">
        {run.list.map((k, i) => {
          const ans = run.answers[i]
          const cls = ans === -1 ? 'blank' : ans === Q[k]?.answer ? 'hit' : 'miss'
          return <i key={k} className={cls} />
        })}
      </div>
      <p>
        {countText(missed - blank, 'error', 'errores')} · {blank} en blanco
        {n === 10 ? '' : ` · ${score}/10`}
      </p>
      <div className="result-actions">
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
        <button type="button" className="light" onClick={onGoHome}>
          Volver a hoy
        </button>
      </div>
      <div className="subhead">
        <h2>Corrección</h2>
        {missed > 0 && ok > 0 && (
          <button
            type="button"
            className="toggle-errors"
            aria-pressed={errorsOnly}
            onClick={() => setErrorsOnly((prev) => !prev)}
          >
            {errorsOnly ? 'Ver todas' : 'Solo fallos y blancos'}
          </button>
        )}
      </div>
      {run.list.map((k, i) => {
        const q = Q[k]
        const ans = run.answers[i]
        if (!q || ans === undefined) return null
        return (
          <RecapCard
            key={q.id}
            question={q}
            answer={ans}
            pinned={isPinned(q)}
            onTogglePin={onTogglePin}
          />
        )
      })}
    </section>
  )
}
