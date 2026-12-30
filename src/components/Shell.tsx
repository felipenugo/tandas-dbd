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
import { BTN_HOVER, BTN_ICON, CONTAINER_WIDE } from './ui.ts'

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
      className={`icon theme w-[46px] p-0 rounded-full border border-line bg-surface text-[#294975] dark:text-[#ffd27d] ${BTN_HOVER}${extra ? ' ' + extra : ''}`}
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
      className={`focus-btn px-3 py-2 rounded-[12px] border text-[0.86rem] font-[680] gap-[7px] max-[780px]:p-0 max-[780px]:w-[46px] ${
        focusMode
          ? 'on bg-[#12233f] border-[#12233f] text-[#ffbf90] hover:bg-[#1e365c] hover:text-[#ffd3b0] dark:bg-blue-soft dark:border-orange dark:text-[#ffbf90] dark:hover:bg-[#2d4c7a] dark:hover:text-[#ffd3b0]'
          : `bg-surface border-line text-muted ${BTN_HOVER}`
      }`}
      aria-label={name}
      title={name}
      aria-pressed={focusMode}
      aria-keyshortcuts="Z"
      onClick={onToggle}
    >
      <FocusIcon active={focusMode} />
      <span className="focus-lbl max-[780px]:hidden">Focus</span>
    </button>
  )
}

function SettingsButton({ info, onOpen }: { info: ScopeSummary; onOpen: () => void }) {
  const name = `Configuración de temario (${info.short} · ${info.range})`
  return (
    <button
      type="button"
      className={`icon settings-btn relative w-[46px] p-0 rounded-full border bg-surface ${
        info.isPartial
          ? 'filtered text-blue border-blue'
          : 'text-muted dark:text-[#b7c8df] border-line'
      } ${BTN_HOVER}`}
      aria-label={name}
      title={name}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <GearIcon />
      {info.isPartial && (
        <i
          className="absolute top-2 right-2 w-2 h-2 rounded-full bg-orange shadow-[0_0_0_2px_var(--surface)]"
          aria-hidden="true"
        />
      )}
    </button>
  )
}

export function ScopePill({ info, onOpen }: { info: ScopeSummary; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={`min-h-[44px] px-3 py-1.5 rounded-full border text-[0.83rem] font-[680] whitespace-nowrap shrink-0 ${
        info.isPartial
          ? 'filtered text-blue border-[#aac4f5] bg-[#eef4ff] dark:bg-[#1e3558] dark:border-[#5580c7] dark:text-blue'
          : 'bg-surface border-line text-muted'
      } ${BTN_HOVER}`}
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
    <header
      className={`${CONTAINER_WIDE} flex items-center justify-between min-[781px]:grid min-[781px]:grid-cols-2 min-[781px]:gap-x-(--home-gap) ${
        quiz
          ? 'quiz-top h-[76px] mb-1 border-b border-line max-[780px]:hidden'
          : 'h-[94px] mb-[18px] min-[781px]:[@media(max-height:840px)]:h-[78px] min-[781px]:[@media(max-height:840px)]:mb-3 max-[780px]:h-[72px] max-[780px]:mb-[3px]'
      }`}
    >
      <div className="flex items-center gap-5 max-[780px]:w-full max-[780px]:justify-between">
        <button
          type="button"
          className={`flex items-center text-[1.55rem] font-extrabold tracking-[-0.035em] gap-2.5 px-2.5 py-1.5 -ml-2.5 rounded-[12px] ${BTN_HOVER}`}
          aria-label="Tandas DBD · Ir al inicio"
          onClick={() => onNavigate('home')}
        >
          <BrandMark /> Tandas{' '}
          <span className="border-l border-[#b2bfcd] tracking-[0.07em] text-muted pl-3 ml-1 text-[0.86rem]">
            DBD
          </span>
        </button>
        <div className="flex items-center gap-2 max-[480px]:gap-1.5">
          {!quiz && <SettingsButton info={info} onOpen={onOpenSettings} />}
          <ThemeButton dark={dark} onToggle={onToggleTheme} />
        </div>
      </div>
      <nav
        aria-label="Principal"
        className="flex items-center justify-between gap-1 max-[999px]:min-[781px]:gap-0.5 max-[780px]:fixed max-[780px]:bottom-0 max-[780px]:left-0 max-[780px]:right-0 max-[780px]:z-2 max-[780px]:gap-0 max-[780px]:bg-surface max-[780px]:border-t max-[780px]:border-line max-[780px]:px-1 max-[780px]:pt-1 max-[780px]:pb-[calc(5px+env(safe-area-inset-bottom))]"
      >
        {navItems.map(([key, iconName, label]) => {
          const active = view === key
          return (
            <button
              key={key}
              type="button"
              className={`text-[0.94rem] min-[781px]:flex-1 min-[781px]:px-2 min-[781px]:max-[999px]:text-[0.865rem] min-[781px]:max-[999px]:gap-1 min-[781px]:max-[999px]:px-1 min-[781px]:max-[999px]:[&_svg]:w-[17px] max-[780px]:flex-1 max-[780px]:flex-col max-[780px]:gap-0.5 max-[780px]:py-[7px] max-[780px]:px-0 max-[780px]:text-[0.79rem] ${
                active
                  ? 'active text-blue bg-blue-soft font-[775] max-[780px]:bg-transparent'
                  : 'text-muted'
              } ${BTN_HOVER}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(key)}
            >
              <Icon name={iconName} />
              {label}
            </button>
          )
        })}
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
    <div className="flex items-center justify-between gap-2.5 bg-blue-soft rounded-[14px] px-3.5 py-3 mb-6 max-[780px]:text-[0.86rem] max-[780px]:p-2.5 max-[780px]:gap-1">
      <div className="flex-1 min-w-0 max-[780px]:wrap-anywhere">
        <b>{run.label} en pausa</b>
        <small>
          Pregunta {run.i + 1} de {run.list.length}
        </small>
      </div>
      <button
        type="button"
        className="w-auto min-h-[44px] px-3.5 py-1.5 text-[0.94rem] font-bold text-blue bg-surface border-[1.5px] border-blue-line hover:bg-blue-hover hover:text-blue max-[780px]:px-[11px] max-[780px]:text-[0.88rem]"
        onClick={onResume}
      >
        Continuar
      </button>
      <button type="button" className={BTN_ICON} aria-label="Cerrar tanda" onClick={onCancel}>
        <Icon name="close" />
      </button>
    </div>
  )
}

export function Footer({ extra = '' }: { extra?: string }) {
  return (
    <footer
      className={`site-foot mt-auto border-t border-line pt-[18px] pb-7 text-muted text-[0.875rem] min-[781px]:[@media(max-height:840px)]:py-3.5 max-[780px]:pb-[calc(84px+env(safe-area-inset-bottom))] ${
        extra.includes('quiz-foot') ? 'quiz-foot max-[780px]:hidden' : ''
      }`}
    >
      <div
        className={`${CONTAINER_WIDE} flex items-center justify-between gap-4 has-[details[open]]:items-start max-[780px]:flex-col max-[780px]:items-start max-[780px]:gap-1`}
      >
        <div className="min-w-0">
          <span className="font-[620]">Tandas DBD · UPC FIB</span>
          <details className="border-0 p-0 max-w-[65ch] text-[0.875rem] leading-[1.55] group">
            <summary className="text-blue w-fit mt-1.5 ml-4 mb-0 group-open:mb-3 max-[780px]:mt-0 max-[780px]:leading-[44px]">
              Fuentes y créditos
            </summary>
            <p className="mt-0 mb-2.5">
              Herramienta de estudio independiente para{' '}
              <a
                className="text-blue font-[620] underline underline-offset-[3px] hover:decoration-2 focus-visible:outline-[3px] focus-visible:outline-blue focus-visible:outline-offset-[3px] max-[780px]:inline-flex max-[780px]:items-center max-[780px]:min-h-[44px] max-[780px]:max-w-full max-[780px]:align-middle"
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
            <p className="mt-0 mb-2.5">
              <strong>Preguntas y respuestas.</strong>{' '}
              <cite lang="ca">Preguntes test. Disseny de Bases de Dades (DBD)</cite>, 11 de julio de
              2026, preguntas 251–521.
            </p>
            <p className="mt-0 mb-2.5">
              <strong>Explicaciones.</strong> Elaboradas con ayuda de IA a partir de las
              diapositivas de la asignatura, temas 6 a 12. Pueden contener errores y no han sido
              revisadas por el profesorado.
            </p>
            <p className="mt-0 mb-2.5">
              Gracias a{' '}
              <a
                className="text-blue font-[620] underline underline-offset-[3px] hover:decoration-2 focus-visible:outline-[3px] focus-visible:outline-blue focus-visible:outline-offset-[3px] max-[780px]:inline-flex max-[780px]:items-center max-[780px]:min-h-[44px] max-[780px]:max-w-full max-[780px]:align-middle"
                href="https://github.com/HugoNienhausen/Aprueba-DBD"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hugo Nienhausen
              </a>{' '}
              y{' '}
              <a
                className="text-blue font-[620] underline underline-offset-[3px] hover:decoration-2 focus-visible:outline-[3px] focus-visible:outline-blue focus-visible:outline-offset-[3px] max-[780px]:inline-flex max-[780px]:items-center max-[780px]:min-h-[44px] max-[780px]:max-w-full max-[780px]:align-middle"
                href="https://github.com/joelng25/Aprueba-DBD"
                target="_blank"
                rel="noopener noreferrer"
              >
                Joel Novio
              </a>{' '}
              por inspirar Tandas con{' '}
              <a
                className="text-blue font-[620] underline underline-offset-[3px] hover:decoration-2 focus-visible:outline-[3px] focus-visible:outline-blue focus-visible:outline-offset-[3px] max-[780px]:inline-flex max-[780px]:items-center max-[780px]:min-h-[44px] max-[780px]:max-w-full max-[780px]:align-middle"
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
        <div className="flex items-center gap-2 flex-wrap -mr-3 shrink-0 max-[780px]:mr-0 max-[780px]:gap-1.5">
          <span className="font-[560] pr-1">Por Felipe Núñez</span>
          <div className="flex items-center gap-1 flex-wrap max-[780px]:m-0">
            <a
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[10px] text-muted no-underline font-[620] transition-colors hover:bg-[#e5edfc] hover:text-blue dark:hover:bg-[#233f69] dark:hover:text-white focus-visible:outline-[3px] focus-visible:outline-[#2877f5] focus-visible:outline-offset-2"
              href="https://github.com/felipenugo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub de Felipe Núñez"
            >
              <GitHubIcon />
              GitHub
            </a>
            <a
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[10px] text-muted no-underline font-[620] transition-colors hover:bg-[#e5edfc] hover:text-blue dark:hover:bg-[#233f69] dark:hover:text-white focus-visible:outline-[3px] focus-visible:outline-[#2877f5] focus-visible:outline-offset-2"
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
