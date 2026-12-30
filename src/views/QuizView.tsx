import { useEffect, useRef } from 'react'
import { Icon } from '../components/Icons.tsx'
import { FocusButton, ThemeButton } from '../components/Shell.tsx'
import { SolutionCard } from '../components/SolutionBlock.tsx'
import type { Question, QuizRun } from '../types.ts'
import { letter } from '../utils/format.ts'

export function QuizView({
  run,
  Q,
  dark,
  focusMode,
  direction,
  isPinned,
  mainRef,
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
  isPinned: (q: Question) => boolean
  mainRef: React.RefObject<HTMLElement | null>
  onPause: () => void
  onToggleFocus: () => void
  onToggleTheme: () => void
  onTogglePin: (qid: number) => void
  onAnswer: (choice: number, focusNext: boolean) => void
  onPrev: () => void
  onNext: () => void
}) {
  const feedbackRef = useRef<HTMLDivElement>(null)
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const lastAnswerFocusRef = useRef<boolean>(false)
  const prevDoneRef = useRef<boolean>(false)

  const qid = run.list[run.i]
  const q = qid !== undefined ? Q[qid] : undefined
  const v = run.answers[run.i]
  const done = v !== undefined && !run.exam
  const pinned = q ? isPinned(q) : false

  useEffect(() => {
    if (done && !prevDoneRef.current) {
      if (lastAnswerFocusRef.current) {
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
  }, [done, mainRef, run.i])

  if (!q) return null

  return (
    <main
      ref={mainRef}
      id="contenido"
      tabIndex={-1}
      className={`quiz${focusMode ? ' focused' : ''}${direction ? ' ' + direction : ''}`}
    >
      <header>
        <div className="q-left">
          <button
            type="button"
            className={focusMode ? 'light' : 'light only-m'}
            aria-label="Inicio"
            title="Volver al inicio y guardar la tanda (Esc)"
            aria-keyshortcuts="Escape"
            data-a="pause"
            onClick={onPause}
          >
            <Icon name="back" />
            Inicio
          </button>
          {!focusMode && <span className="quiz-lbl only-d">{run.label}</span>}
        </div>
        <b>
          {run.i + 1} / {run.list.length}
        </b>
        <div className="tools">
          <FocusButton focusMode={focusMode} onToggle={onToggleFocus} />
          <ThemeButton dark={dark} extra={focusMode ? '' : 'only-m'} onToggle={onToggleTheme} />
          <button
            type="button"
            className={`icon${pinned ? ' selected' : ''}`}
            aria-label={pinned ? 'Quitar marca' : 'Guardar pregunta'}
            aria-pressed={pinned}
            onClick={() => onTogglePin(q.id)}
          >
            <Icon name="pin" filled={pinned} />
          </button>
        </div>
      </header>

      {run.list.length > 30 ? (
        <div className="bar long-run" aria-hidden="true">
          <i style={{ width: `${(100 * (run.i + 1)) / run.list.length}%` }} />
        </div>
      ) : (
        <div className="bar" aria-hidden="true">
          {run.list.map((n, i) => {
            const response = run.answers[i]
            const state =
              response == null
                ? ''
                : response === -1
                  ? 'blank'
                  : run.exam
                    ? 'past'
                    : response === Q[n]?.answer
                      ? 'hit'
                      : 'miss'
            return <i key={n} className={`${state}${i === run.i ? ' here' : ''}`} />
          })}
        </div>
      )}

      <small className="q-meta">
        {q.section} · #{q.id}
      </small>
      <h1 lang="ca">{q.question}</h1>

      <div className="options">
        {q.options.map((o, i) => {
          const cls = done
            ? i === q.answer
              ? 'correct'
              : i === v
                ? 'incorrect'
                : 'dim'
            : v === i
              ? 'picked'
              : undefined
          return (
            <button
              key={i}
              type="button"
              className={cls}
              data-a={`answer:${i}`}
              disabled={done}
              aria-pressed={done ? undefined : v === i}
              aria-keyshortcuts={done ? undefined : `${letter(i)} ${i + 1}`}
              onClick={(e) => {
                lastAnswerFocusRef.current = e.detail === 0
                onAnswer(i, e.detail === 0)
              }}
            >
              <span>{letter(i)}</span>
              <b lang="ca">{o}</b>
              {done && q.answer === i && <Icon name="yes" />}
              {done && v === i && q.answer !== i && <Icon name="close" />}
            </button>
          )
        })}
      </div>

      <small className="q-meta">
        TestQuestions.pdf · p. {q.page} · {run.exam ? 'Simulacro' : 'Práctica'}
      </small>

      {done && (
        <div ref={feedbackRef} id="feedback" aria-live="polite">
          <SolutionCard question={q} choice={v} />
        </div>
      )}

      <div className="foot">
        {run.exam && run.i > 0 && (
          <button
            type="button"
            className="light"
            aria-keyshortcuts="ArrowLeft"
            data-a="prev"
            onClick={onPrev}
          >
            Anterior
          </button>
        )}
        {!done && (
          <button
            type="button"
            className={v === -1 ? 'picked light' : 'light'}
            data-a="answer:-1"
            title="Dejar en blanco (tecla 0)"
            aria-keyshortcuts="0"
            aria-pressed={v === -1}
            onClick={(e) => {
              lastAnswerFocusRef.current = e.detail === 0
              onAnswer(-1, e.detail === 0)
            }}
          >
            {v === -1 ? 'En blanco' : 'Dejar en blanco'}
          </button>
        )}
        {(done || run.exam) && (
          <button
            ref={nextBtnRef}
            type="button"
            className="primary"
            data-a="next"
            aria-keyshortcuts="ArrowRight Enter"
            disabled={v == null}
            aria-describedby={done ? 'verdict' : undefined}
            onClick={onNext}
          >
            {run.i + 1 === run.list.length
              ? run.exam
                ? 'Corregir'
                : 'Ver resultado'
              : 'Siguiente'}
          </button>
        )}
      </div>
    </main>
  )
}
