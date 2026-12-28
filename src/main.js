import { startApp } from './app.js'

const url = new URL('../data/questions.json', import.meta.url)

async function loadQuestions() {
  const response = await fetch(url)
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const questions = await response.json()
  if (!Array.isArray(questions) || !questions.length) throw new Error('Banco vacío')
  return questions
}

const questions = await loadQuestions().catch((error) => {
  console.error('Banco de preguntas no disponible', error)
  const root = document.getElementById('app')
  root.replaceChildren(document.getElementById('unavailable').content.cloneNode(true))
  root.querySelector('button').addEventListener('click', () => location.reload())
})

if (questions) startApp(questions)
