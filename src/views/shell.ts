import { brandMark, button, ico } from '../ui/icons.ts'
import type { ScopeSummary, ViewName } from '../types.ts'

export function renderThemeButton(dark: boolean, extra = ''): string {
  const name = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  const symbol = dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
    : '<path d="M20.7 14.3A9 9 0 0 1 9.7 3.3a9 9 0 1 0 11 11Z"/>'
  return button(
    '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      symbol +
      '</svg>',
    'theme',
    'icon theme' + (extra ? ' ' + extra : ''),
    'aria-label="' + name + '" title="' + name + '"'
  )
}

export function renderFocusButton(focusMode: boolean): string {
  const name = focusMode ? 'Salir del modo Focus' : 'Activar modo Focus sin distracciones'
  const svg = `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/><circle cx="12" cy="12" r="${focusMode ? 3.2 : 3.5}"${focusMode ? ' fill="currentColor"' : ''}/></svg>`
  return button(
    svg + '<span class="focus-lbl">Focus</span>',
    'focus',
    'focus-btn' + (focusMode ? ' on' : ''),
    'aria-label="' +
      name +
      '" title="' +
      name +
      '" aria-pressed="' +
      focusMode +
      '" aria-keyshortcuts="Z"'
  )
}

export function renderSettingsButton(info: ScopeSummary): string {
  const name = `Configuración de temario (${info.short} · ${info.range})`
  const gear =
    '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09c-.658.003-1.25.396-1.51 1Z"/></svg>'
  const dot = info.isPartial ? '<i class="scope-dot" aria-hidden="true"></i>' : ''
  return button(
    gear + dot,
    'settings',
    'icon settings-btn' + (info.isPartial ? ' filtered' : ''),
    `aria-label="${name}" title="${name}" aria-haspopup="dialog"`
  )
}

export function renderScopePill(info: ScopeSummary): string {
  return button(
    `${info.short} · ${info.range}`,
    'settings',
    'scope-pill' + (info.isPartial ? ' filtered' : ''),
    `aria-haspopup="dialog" aria-label="Cambiar temario activo (${info.name}, ${info.rangeText})"`
  )
}

export const renderTitle = (): string =>
  button(
    `${brandMark} Tandas <span>DBD</span>`,
    'nav:home',
    'brand',
    'aria-label="Tandas DBD · Ir al inicio"'
  )

export const renderFooter = (extra = ''): string =>
  `<footer class="site-foot${extra}"><div class="foot-in"><div class="foot-origin"><span class="foot-brand">Tandas DBD · UPC FIB</span><details class="foot-credit"><summary>Fuentes y créditos</summary><p>Herramienta de estudio independiente para <a href="https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD" target="_blank" rel="noopener noreferrer" lang="ca">Disseny de Bases de Dades</a> de la Facultat d’Informàtica de Barcelona (FIB), Universitat Politècnica de Catalunya (UPC).</p><p><strong>Preguntas y respuestas.</strong> <cite lang="ca">Preguntes test. Disseny de Bases de Dades (DBD)</cite>, 11 de julio de 2026, preguntas 251–521.</p><p><strong>Explicaciones.</strong> Elaboradas con ayuda de IA a partir de las diapositivas de Alberto Abelló Gamazo, temas 6 a 12. Pueden contener errores.</p><p>Gracias a <a href="https://github.com/HugoNienhausen/Aprueba-DBD" target="_blank" rel="noopener noreferrer">Hugo Nienhausen</a> y <a href="https://github.com/joelng25/Aprueba-DBD" target="_blank" rel="noopener noreferrer">Joel Novio</a> por inspirar Tandas con <a href="https://aprueba-dbd-nine.vercel.app/" target="_blank" rel="noopener noreferrer">ApruebaDBD</a>.</p></details></div><div class="foot-right"><span class="foot-author">Por Felipe Núñez</span><div class="foot-links"><a href="https://github.com/felipenugo" target="_blank" rel="noopener noreferrer" aria-label="GitHub de Felipe Núñez"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>GitHub</a><a href="https://www.linkedin.com/in/felipe-nunez-gomez/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn de Felipe Núñez"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>LinkedIn</a></div></div></div></footer>`

export function renderNav(view: ViewName): string {
  const items: ReadonlyArray<readonly [ViewName, 'home' | 'book' | 'test' | 'score', string]> = [
    ['home', 'home', 'Hoy'],
    ['errors', 'book', 'Repaso'],
    ['exam', 'test', 'Simulacro'],
    ['stats', 'score', 'Progreso']
  ]
  return `<nav aria-label="Principal">${items
    .map(([k, i, l]) =>
      button(
        ico(i) + l,
        'nav:' + k,
        view === k ? 'active' : '',
        view === k ? 'aria-current="page"' : ''
      )
    )
    .join('')}</nav>`
}
