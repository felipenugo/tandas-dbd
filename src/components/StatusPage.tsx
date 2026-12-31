import { Component } from 'react'
import type { ReactNode } from 'react'
import { createI18n } from '../i18n/index.ts'
import type { I18nController } from '../i18n/index.ts'
import { Icon, StudyStamp } from './Icons.tsx'

type StatusKind = 'missing' | 'bank' | 'crash'

export function StatusPage({
  kind,
  i18n = createI18n(),
  homeHref = '#hoy'
}: {
  kind: StatusKind
  i18n?: I18nController
  homeHref?: string
}) {
  const missing = kind === 'missing'
  const action =
    'inline-flex items-center justify-center min-h-[50px] px-5 gap-2.5 rounded-[13px] bg-orange text-orange-ink font-bold no-underline hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue'
  return (
    <main
      lang={i18n.lang()}
      className="mx-auto flex min-h-svh max-w-[540px] flex-col items-center justify-center px-6 py-10 text-center"
    >
      <div
        className="mb-6 flex items-center justify-center gap-1 font-extrabold text-[clamp(4rem,10vw,6rem)] text-blue leading-none"
        aria-hidden="true"
      >
        {missing && '4'}
        <StudyStamp kind={missing ? 'search' : 'due'} />
        {missing && '4'}
      </div>
      <div className="text-sm tracking-wide font-bold text-muted">Tandas · DBD</div>
      <h1
        className={`mt-2 text-[clamp(1.7rem,5vw,2.2rem)] font-extrabold ${missing ? 'mb-7' : 'mb-3'}`}
      >
        {i18n.t(`recovery.${kind}Title`)}
      </h1>
      {!missing && (
        <p className="mt-0 mb-7 max-w-[38ch] text-pretty" role="alert">
          {i18n.t(`recovery.${kind}Body`)}
        </p>
      )}
      {missing ? (
        <a className={action} href={homeHref}>
          <Icon name="home" />
          <span>{i18n.t('recovery.home')}</span>
        </a>
      ) : (
        <button type="button" className={action} onClick={() => location.reload()}>
          <Icon name="loop" />
          {i18n.t('recovery.reload')}
        </button>
      )}
    </main>
  )
}

// Keep the fallback independent from the provider, catalog and progress state.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <StatusPage kind="crash" /> : this.props.children
  }
}
