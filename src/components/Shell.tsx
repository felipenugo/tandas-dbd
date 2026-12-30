import type { QuizRun, ScopeSummary, ViewName } from '../types.ts'
import {
  BrandMark,
  FocusIcon,
  GearIcon,
  GitHubIcon,
  Icon,
  LinkedInIcon,
  ThemeIcon
} from './Icons.tsx'

export function ThemeButton({
  dark,
  extra = '',
  onToggle
}: {
  dark: boolean
  extra?: string
  onToggle: () => void
}) {
  const name = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  return (
    <button
      type="button"
      className={`icon theme${extra ? ' ' + extra : ''}`}
      aria-label={name}
      title={name}
      onClick={onToggle}
    >
      <ThemeIcon dark={dark} />
    </button>
  )
}

export function FocusButton({ focusMode, onToggle }: { focusMode: boolean; onToggle: () => void }) {
  const name = focusMode ? 'Salir del modo Focus' : 'Activar modo Focus sin distracciones'
  return (
    <button
      type="button"
      className={`focus-btn${focusMode ? ' on' : ''}`}
      aria-label={name}
      title={name}
      aria-pressed={focusMode}
      aria-keyshortcuts="Z"
      onClick={onToggle}
    >
      <FocusIcon active={focusMode} />
      <span className="focus-lbl">Focus</span>
    </button>
  )
}

export function SettingsButton({ info, onOpen }: { info: ScopeSummary; onOpen: () => void }) {
  const name = `Configuración de temario (${info.short} · ${info.range})`
  return (
    <button
      type="button"
      className={`icon settings-btn${info.isPartial ? ' filtered' : ''}`}
      aria-label={name}
      title={name}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <GearIcon />
      {info.isPartial && <i className="scope-dot" aria-hidden="true" />}
    </button>
  )
}

export function ScopePill({ info, onOpen }: { info: ScopeSummary; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={`scope-pill${info.isPartial ? ' filtered' : ''}`}
      aria-haspopup="dialog"
      aria-label={`Cambiar temario activo (${info.name}, ${info.rangeText})`}
      onClick={onOpen}
    >
      {info.short} · {info.range}
    </button>
  )
}

export function Header({
  view,
  quiz,
  dark,
  info,
  onNavigate,
  onOpenSettings,
  onToggleTheme
}: {
  view: ViewName
  quiz: boolean
  dark: boolean
  info: ScopeSummary
  onNavigate: (dest: ViewName) => void
  onOpenSettings: () => void
  onToggleTheme: () => void
}) {
  const navItems: ReadonlyArray<readonly [ViewName, 'home' | 'book' | 'test' | 'score', string]> = [
    ['home', 'home', 'Hoy'],
    ['errors', 'book', 'Repaso'],
    ['exam', 'test', 'Simulacro'],
    ['stats', 'score', 'Progreso']
  ]
  return (
    <header className={`top${quiz ? ' quiz-top' : ''}`}>
      <div className="identity">
        <button
          type="button"
          className="brand"
          aria-label="Tandas DBD · Ir al inicio"
          onClick={() => onNavigate('home')}
        >
          <BrandMark /> Tandas <span>DBD</span>
        </button>
        <div className="id-tools">
          {!quiz && <SettingsButton info={info} onOpen={onOpenSettings} />}
          <ThemeButton dark={dark} onToggle={onToggleTheme} />
        </div>
      </div>
      <nav aria-label="Principal">
        {navItems.map(([key, iconName, label]) => (
          <button
            key={key}
            type="button"
            className={view === key ? 'active' : undefined}
            aria-current={view === key ? 'page' : undefined}
            onClick={() => onNavigate(key)}
          >
            <Icon name={iconName} />
            {label}
          </button>
        ))}
      </nav>
    </header>
  )
}

export function PausedBanner({
  run,
  onResume,
  onCancel
}: {
  run: QuizRun
  onResume: () => void
  onCancel: () => void
}) {
  return (
    <div className="resume">
      <div>
        <b>{run.label} en pausa</b>
        <small>
          Pregunta {run.i + 1} de {run.list.length}
        </small>
      </div>
      <button type="button" className="resume-go" onClick={onResume}>
        Continuar
      </button>
      <button type="button" className="icon" aria-label="Cerrar tanda" onClick={onCancel}>
        <Icon name="close" />
      </button>
    </div>
  )
}

export function Footer({ extra = '' }: { extra?: string }) {
  return (
    <footer className={`site-foot${extra}`}>
      <div className="foot-in">
        <div className="foot-origin">
          <span className="foot-brand">Tandas DBD · UPC FIB</span>
          <details className="foot-credit">
            <summary>Fuentes y créditos</summary>
            <p>
              Herramienta de estudio independiente para{' '}
              <a
                href="https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD"
                target="_blank"
                rel="noopener noreferrer"
                lang="ca"
              >
                Disseny de Bases de Dades
              </a>{' '}
              de la Facultat d’Informàtica de Barcelona (FIB), Universitat Politècnica de Catalunya
              (UPC).
            </p>
            <p>
              <strong>Preguntas y respuestas.</strong>{' '}
              <cite lang="ca">Preguntes test. Disseny de Bases de Dades (DBD)</cite>, 11 de julio de
              2026, preguntas 251–521.
            </p>
            <p>
              <strong>Explicaciones.</strong> Elaboradas con ayuda de IA a partir de las
              diapositivas de Alberto Abelló Gamazo, temas 6 a 12. Pueden contener errores.
            </p>
            <p>
              Gracias a{' '}
              <a
                href="https://github.com/HugoNienhausen/Aprueba-DBD"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hugo Nienhausen
              </a>{' '}
              y{' '}
              <a
                href="https://github.com/joelng25/Aprueba-DBD"
                target="_blank"
                rel="noopener noreferrer"
              >
                Joel Novio
              </a>{' '}
              por inspirar Tandas con{' '}
              <a
                href="https://aprueba-dbd-nine.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
              >
                ApruebaDBD
              </a>
              .
            </p>
          </details>
        </div>
        <div className="foot-right">
          <span className="foot-author">Por Felipe Núñez</span>
          <div className="foot-links">
            <a
              href="https://github.com/felipenugo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub de Felipe Núñez"
            >
              <GitHubIcon />
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/felipe-nunez-gomez/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn de Felipe Núñez"
            >
              <LinkedInIcon />
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
