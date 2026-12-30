import type { Question } from '../types.ts'
import { letter } from '../utils/format.ts'

export function SourceLine({ question }: { question: Question }) {
  return <small>Clave oficial · TestQuestions.pdf · p. {question.id <= 352 ? 75 : 76}</small>
}

export function ReasonBlock({ question }: { question: Question }) {
  return (
    <div className="reason">
      <b>Por qué</b>
      <p lang="es">{question.why}</p>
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
      <div className={`explain ${ok ? 'right' : 'bad'}`} id={review ? undefined : 'verdict'}>
        <b>
          {ok ? 'Correcta' : choice < 0 ? 'En blanco' : `Incorrecta · elegiste ${letter(choice)}`}
        </b>
        {chosenOpt !== undefined && <p lang="ca">{chosenOpt}</p>}
        <p lang="ca">
          {!ok && <strong lang="es">Respuesta correcta · </strong>}
          <strong>{letter(question.answer)}.</strong> {question.options[question.answer] ?? ''}
        </p>
        <SourceLine question={question} />
      </div>
      <ReasonBlock question={question} />
    </>
  )
}
