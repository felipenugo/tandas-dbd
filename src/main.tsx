import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { createFetchBankPack } from './i18n/bank.ts'
import { detectLang } from './i18n/index.ts'
import type { Question } from './types.ts'

const url = new URL('../data/questions.json', import.meta.url)
const loadBankPack = createFetchBankPack(import.meta.url)
const initialLang = detectLang()

async function loadQuestions(): Promise<Question[]> {
  const response = await fetch(url)
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const questions: unknown = await response.json()
  if (!Array.isArray(questions) || !questions.length) throw new Error('Banco vacío')
  return questions as Question[]
}

const [questions, initialPack] = await Promise.all([
  loadQuestions().catch((error: unknown) => {
    console.error('Banco de preguntas no disponible', error)
    const root = document.getElementById('app')
    const tpl = document.getElementById('unavailable')
    if (root && tpl instanceof HTMLTemplateElement) {
      root.replaceChildren(tpl.content.cloneNode(true))
      root.querySelector('button')?.addEventListener('click', () => location.reload())
    }
    return null
  }),
  loadBankPack(initialLang)
])

if (questions) {
  const root = document.getElementById('app')
  if (!root) throw new Error('Missing #app root element')
  createRoot(root).render(
    <App
      questions={questions}
      initialPacks={initialPack ? { [initialLang]: initialPack } : undefined}
      loadBankPack={loadBankPack}
    />
  )
}
