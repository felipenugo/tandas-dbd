import { renderToStaticMarkup } from 'react-dom/server'
import { StatusPage } from '../src/components/StatusPage.tsx'
import { createI18n, LANG_KEY, SUPPORTED_LANGS } from '../src/i18n/index.ts'
import { THEME_KEY } from '../src/state/prefs.ts'

// Cloudflare serves this document at arbitrary depths, including when app.js is missing.
export function notFoundHtml(): string {
  const es = createI18n('es')
  const content = renderToStaticMarkup(<StatusPage kind="missing" i18n={es} homeHref="/" />)
  const messages = Object.fromEntries(
    SUPPORTED_LANGS.map((lang) => {
      const dict = createI18n(lang)
      return [lang, [dict.t('recovery.missingTitle'), dict.t('recovery.home')]]
    })
  )
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex">
  <title>404 · Tandas DBD</title>
  <link rel="icon" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/assets/style.css">
</head>
<body>
  ${content}
  <script>
    const translations = ${JSON.stringify(messages).replaceAll('<', '\\u003c')}
    let lang, theme
    try {
      lang = localStorage.getItem('${LANG_KEY}')
      theme = localStorage.getItem('${THEME_KEY}')
    } catch {}
    if (!Object.hasOwn(translations, lang)) {
      lang = navigator.languages.map(value => value.split('-')[0]).find(code => Object.hasOwn(translations, code)) || 'ca'
    }
    document.documentElement.dataset.theme = theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    document.documentElement.lang = document.querySelector('main').lang = lang
    const [title, home] = translations[lang]
    document.querySelector('h1').textContent = title
    document.querySelector('a span').textContent = home
  </script>
</body>
</html>`
}
