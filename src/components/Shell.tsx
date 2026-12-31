import { useI18n } from '../i18n/I18nProvider.tsx'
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
  const i18n = useI18n()
  const name = dark ? i18n.t('common.themeToLight') : i18n.t('common.themeToDark')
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
  const i18n = useI18n()
  const name = focusMode ? i18n.t('common.focusExit') : i18n.t('common.focusEnter')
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
      <span className="focus-lbl max-[780px]:hidden">{i18n.t('common.focusLabel')}</span>
    </button>
  )
}

function SettingsButton({ info, onOpen }: { info: ScopeSummary; onOpen: () => void }) {
  const i18n = useI18n()
  const name = i18n.t('settings.buttonAria', { short: info.short, range: info.range })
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
  const i18n = useI18n()
  return (
    <button
      type="button"
      className={`min-h-[44px] px-3 py-1.5 rounded-full border text-[0.83rem] font-[680] whitespace-nowrap shrink-0 ${
        info.isPartial
          ? 'filtered text-blue border-[#aac4f5] bg-[#eef4ff] dark:bg-[#1e3558] dark:border-[#5580c7] dark:text-blue'
          : 'bg-surface border-line text-muted'
      } ${BTN_HOVER}`}
      aria-haspopup="dialog"
      aria-label={i18n.t('scope.pillAria', { name: info.name, range: info.rangeText })}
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
  const i18n = useI18n()
  const navItems: ReadonlyArray<readonly [ViewName, 'home' | 'book' | 'test' | 'score', string]> = [
    ['home', 'home', i18n.t('nav.home')],
    ['errors', 'book', i18n.t('nav.errors')],
    ['exam', 'test', i18n.t('nav.exam')],
    ['stats', 'score', i18n.t('nav.stats')]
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
          aria-label={i18n.t('common.brandAria')}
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
        aria-label={i18n.t('nav.label')}
        className="flex items-center justify-between gap-1 max-[999px]:min-[781px]:gap-0.5 max-[780px]:fixed max-[780px]:bottom-0 max-[780px]:left-0 max-[780px]:right-0 max-[780px]:z-2 max-[780px]:gap-0 max-[780px]:bg-surface max-[780px]:border-t max-[780px]:border-line max-[780px]:px-1 max-[780px]:pt-1 max-[780px]:pb-[calc(5px+env(safe-area-inset-bottom))]"
      >
        {navItems.map(([key, iconName, label]) => {
          const active = view === key
          return (
            <button
              key={key}
              type="button"
              className={`text-[0.94rem] min-[781px]:flex-1 min-[781px]:whitespace-nowrap min-[781px]:px-2 min-[781px]:max-[999px]:text-[0.865rem] min-[781px]:max-[999px]:gap-1 min-[781px]:max-[999px]:px-1 min-[781px]:max-[999px]:[&_svg]:w-[17px] max-[780px]:flex-1 max-[780px]:flex-col max-[780px]:gap-0.5 max-[780px]:py-[7px] max-[780px]:px-0 max-[780px]:text-[0.79rem] ${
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
  const i18n = useI18n()
  return (
    <div className="flex items-center justify-between gap-2.5 bg-blue-soft rounded-[14px] px-3.5 py-3 mb-6 max-[780px]:text-[0.86rem] max-[780px]:p-2.5 max-[780px]:gap-1">
      <div className="flex-1 min-w-0 max-[780px]:wrap-anywhere">
        <b>{i18n.t('common.pausedRun', { label: i18n.runLabel(run.label, run.chapter) })}</b>
        <small>{i18n.t('common.pausedMeta', { current: run.i + 1, total: run.list.length })}</small>
      </div>
      <button
        type="button"
        className="w-auto min-h-[44px] px-3.5 py-1.5 text-[0.94rem] font-bold text-blue bg-surface border-[1.5px] border-blue-line hover:bg-blue-hover hover:text-blue max-[780px]:px-[11px] max-[780px]:text-[0.88rem]"
        onClick={onResume}
      >
        {i18n.t('common.continue')}
      </button>
      <button
        type="button"
        className={BTN_ICON}
        aria-label={i18n.t('common.closeRunAria')}
        onClick={onCancel}
      >
        <Icon name="close" />
      </button>
    </div>
  )
}

export function Footer({ extra = '' }: { extra?: string }) {
  const i18n = useI18n()
  const linkClass =
    'text-blue font-[620] underline underline-offset-[3px] hover:decoration-2 focus-visible:outline-[3px] focus-visible:outline-blue focus-visible:outline-offset-[3px] max-[780px]:inline-flex max-[780px]:items-center max-[780px]:min-h-[44px] max-[780px]:max-w-full max-[780px]:align-middle'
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
          <div className="flex items-center gap-x-4 gap-y-0.5 flex-wrap">
            <span className="font-[620]">{i18n.t('footer.brand')}</span>
            <a
              href="https://felipenugo.github.io/dbd-al-oido/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-muted no-underline font-[580] transition-colors rounded-[6px] hover:text-blue focus-visible:outline-[3px] focus-visible:outline-blue focus-visible:outline-offset-2 max-[781px]:min-h-[44px] [&>svg]:w-[16px] [&>svg]:h-[16px] [&>span>svg]:w-[13px] [&>span>svg]:h-[13px]"
              aria-label={i18n.t('footer.podcastAria')}
              title={i18n.t('footer.podcastTitle')}
            >
              <Icon name="headphones" />
              <span>{i18n.t('footer.podcastLabel')}</span>
              <span aria-hidden="true" className="opacity-75">
                <Icon name="external" />
              </span>
            </a>
          </div>
          <details className="border-0 p-0 max-w-[65ch] text-[0.875rem] leading-[1.55] group">
            <summary className="text-blue w-fit mt-1.5 ml-4 mb-0 group-open:mb-3 max-[780px]:mt-0 max-[780px]:leading-[44px]">
              {i18n.t('footer.creditsSummary')}
            </summary>
            <p className="mt-0 mb-2.5">
              {i18n.t('footer.creditsIntroBefore')}
              <a
                className={linkClass}
                href="https://www.fib.upc.edu/ca/graus/grau-en-enginyeria-informatica/pla-destudis/assignatures/DBD"
                target="_blank"
                rel="noopener noreferrer"
                lang="ca"
              >
                {i18n.t('footer.creditsCourse')}
              </a>
              {i18n.t('footer.creditsIntroAfter')}
            </p>
            <p className="mt-0 mb-2.5">
              <strong>{i18n.t('footer.creditsBankLead')}</strong>{' '}
              <cite lang="ca">Preguntes test. Disseny de Bases de Dades (DBD)</cite>
              {i18n.t('footer.creditsBankRest')}
            </p>
            <p className="mt-0 mb-2.5">
              <strong>{i18n.t('footer.creditsWhyLead')}</strong> {i18n.t('footer.creditsWhyBody')}
            </p>
            <p className="mt-0 mb-2.5">
              {i18n.t('footer.creditsThanksBefore')}
              <a
                className={linkClass}
                href="https://github.com/HugoNienhausen/Aprueba-DBD"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hugo Nienhausen
              </a>
              {i18n.t('footer.creditsThanksAnd')}
              <a
                className={linkClass}
                href="https://github.com/joelng25/Aprueba-DBD"
                target="_blank"
                rel="noopener noreferrer"
              >
                Joel Novio
              </a>
              {i18n.t('footer.creditsThanksAfter')}
              <a
                className={linkClass}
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
          <span className="font-[560] pr-1">{i18n.t('footer.author')}</span>
          <div className="flex items-center gap-1 flex-wrap max-[780px]:m-0">
            <a
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[10px] text-muted no-underline font-[620] transition-colors hover:bg-[#e5edfc] hover:text-blue dark:hover:bg-[#233f69] dark:hover:text-white focus-visible:outline-[3px] focus-visible:outline-[#2877f5] focus-visible:outline-offset-2"
              href="https://github.com/felipenugo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={i18n.t('footer.githubAria')}
            >
              <GitHubIcon />
              GitHub
            </a>
            <a
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[10px] text-muted no-underline font-[620] transition-colors hover:bg-[#e5edfc] hover:text-blue dark:hover:bg-[#233f69] dark:hover:text-white focus-visible:outline-[3px] focus-visible:outline-[#2877f5] focus-visible:outline-offset-2"
              href="https://www.linkedin.com/in/felipe-nunez-gomez/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={i18n.t('footer.linkedinAria')}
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
