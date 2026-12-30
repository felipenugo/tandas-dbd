import type { Question } from '../types.ts'
import { letter } from '../utils/format.ts'

export function SourceLine({ question }: { question: Question }) {
  return <small>Clave oficial · TestQuestions.pdf · p. {question.id <= 352 ? 75 : 76}</small>
}

export function ReasonBlock({ question }: { question: Question }) {
  return (
    <div className="reason pt-3.5 px-0.5 pb-1.5 rounded-[12px]">
      <b>Por qué</b>
      <p lang="es" className="text-ink text-[1.06rem]">
        {question.why}
      </p>
      <small>Explicación IA · Tema {question.ref}</small>
    </div>
  )
}

export function SolutionCard({
  question,
  choice,
  review = false
}: {
  question: Question
  choice: number
  review?: boolean
}) {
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
          {ok ? 'Correcta' : choice < 0 ? 'En blanco' : `Incorrecta · elegiste ${letter(choice)}`}
        </b>
        {chosenOpt !== undefined && (
          <p lang="ca" className="text-inherit">
            {chosenOpt}
          </p>
        )}
        <p
          lang="ca"
          className={`text-inherit ${chosenOpt !== undefined ? 'border-t border-current pt-3' : ''}`}
        >
          {!ok && <strong lang="es">Respuesta correcta · </strong>}
          <strong>{letter(question.answer)}.</strong> {question.options[question.answer] ?? ''}
        </p>
        <small className="text-inherit">
          Clave oficial · TestQuestions.pdf · p. {question.id <= 352 ? 75 : 76}
        </small>
      </div>
      <ReasonBlock question={question} />
    </>
  )
}
