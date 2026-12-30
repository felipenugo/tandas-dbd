import { createContext, useContext, useMemo, useState } from 'react'
import { createI18n, detectLang } from './index.ts'
import type { I18nController, LangCode } from './index.ts'

const I18nContext = createContext<I18nController | null>(null)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<LangCode>(() => detectLang())
  const i18n = useMemo(() => {
    const controller = createI18n(lang)
    controller.syncDocLang()
    return {
      ...controller,
      setLanguage(next: LangCode) {
        const changed = controller.setLanguage(next)
        if (changed) setLang(next)
        return changed
      }
    }
  }, [lang])

  return <I18nContext.Provider value={i18n}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nController {
  const value = useContext(I18nContext)
  if (!value) throw new Error('I18nProvider missing')
  return value
}
