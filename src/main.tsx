import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { createFetchBankPack } from './i18n/bank.ts'
import { detectLang } from './i18n/index.ts'
import { StatusPage } from './components/StatusPage.tsx'
import { readInitialDark } from './state/prefs.ts'
import type { Question } from './types.ts'

const url = new URL('../data/questions.json', import.meta.url)
const loadBankPack = createFetchBankPack(import.meta.url)
const initialLang = detectLang()

async function loadQuestions(): Promise<Question[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const questions: unknown = await response.json()
  if (!Array.isArray(questions) || !questions.length) throw new Error('Banco vacío')
  return questions as Question[]
}

const root = document.getElementById('app')
if (!root) throw new Error('Missing #app root element')
document.documentElement.dataset.theme = readInitialDark() ? 'dark' : 'light'
const app = createRoot(root)
try {
  const [questions, initialPack] = await Promise.all([loadQuestions(), loadBankPack(initialLang)])
  app.render(
    <App
      questions={questions}
      initialPacks={{ [initialLang]: initialPack }}
      loadBankPack={loadBankPack}
    />
  )
} catch (error) {
  console.error('Banco de preguntas no disponible', error)
  app.render(<StatusPage kind="bank" />)
}
