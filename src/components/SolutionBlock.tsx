import { useI18n } from '../i18n/I18nProvider.tsx'
import type { LangCode } from '../i18n/index.ts'
import type { Question } from '../types.ts'
import { letter } from '../utils/format.ts'

export function SourceLine({ question }: { question: Question }) {
  const i18n = useI18n()
  return <small>{i18n.t('quiz.sourceKey', { page: question.id <= 352 ? 75 : 76 })}</small>
}

export function ReasonBlock({
  question,
  whyLang = 'es'
}: {
  question: Question
  whyLang?: LangCode
}) {
  const i18n = useI18n()
  return (
    <div className="reason pt-3.5 px-0.5 pb-1.5 rounded-[12px]">
      <b>{i18n.t('quiz.whyTitle')}</b>
      <p lang={whyLang} className="text-ink text-[1.06rem]">
        {question.why}
      </p>
      <small>{i18n.t('quiz.whySource', { ref: question.ref })}</small>
    </div>
  )
}

export function SolutionCard({
  question,
  choice,
  review = false,
  questionLang = 'ca',
  whyLang = 'es'
}: {
  question: Question
  choice: number
  review?: boolean
  questionLang?: LangCode
  whyLang?: LangCode
}) {
  const i18n = useI18n()
  const ok = question.answer === choice
  const chosenOpt = review && !ok && choice >= 0 ? question.options[choice] : undefined
  return (
    <>
      <div
        className={`px-4 py-3.5 rounded-[12px] border ${
          ok ? 'bg-green-bg text-green border-green-line' : 'bg-red-bg text-red border-red-line'
        }`}
        id={review ? undefined : 'verdict'}
      >
        <b>
          {ok
            ? i18n.t('quiz.verdictCorrect')
            : choice < 0
              ? i18n.t('quiz.verdictBlank')
              : i18n.t('quiz.verdictWrong', { letter: letter(choice) })}
        </b>
        {chosenOpt !== undefined && (
          <p lang={questionLang} className="text-inherit">
            {chosenOpt}
          </p>
        )}
        <p
          lang={questionLang}
          className={`text-inherit ${chosenOpt !== undefined ? 'border-t border-current pt-3' : ''}`}
        >
          {!ok && <strong lang={i18n.lang()}>{i18n.t('quiz.correctPrefix')}</strong>}
          <strong>{letter(question.answer)}.</strong> {question.options[question.answer] ?? ''}
        </p>
        <small className="text-inherit">
          {i18n.t('quiz.sourceKey', { page: question.id <= 352 ? 75 : 76 })}
        </small>
      </div>
      <ReasonBlock question={question} whyLang={whyLang} />
    </>
  )
}
