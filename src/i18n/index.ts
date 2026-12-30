import caDict from './ca.json'
import enDict from './en.json'
import esDict from './es.json'
import type { ReviewFilter, ScopeMode } from '../types.ts'

export type I18nDict = typeof esDict
export type LangCode = 'es' | 'ca' | 'en'
export type PluralKey = keyof I18nDict['plurals']

type NestedStringPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? Prefix extends ''
      ? K
      : `${Prefix}.${K}`
    : T[K] extends Record<string, unknown>
      ? NestedStringPaths<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
      : never
}[keyof T & string]

export type I18nKey = NestedStringPaths<Omit<I18nDict, 'plurals'>>

export const LANG_KEY = 'tandas.lang'
export const SUPPORTED_LANGS: readonly LangCode[] = ['ca', 'es', 'en']
export const LANG_LABELS: Readonly<Record<LangCode, string>> = {
  ca: 'Català',
  es: 'Español',
  en: 'English'
}

const DICTS: Record<LangCode, I18nDict> = {
  ca: caDict,
  es: esDict,
  en: enDict
}

export function isLangCode(value: unknown): value is LangCode {
  return value === 'es' || value === 'ca' || value === 'en'
}

export function detectLang(
  storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage,
  navigatorLangs?: readonly string[] | string
): LangCode {
  try {
    const saved = storage?.getItem(LANG_KEY)
    if (isLangCode(saved)) return saved
  } catch {
    /* storage unavailable */
  }
  const candidates: readonly string[] =
    navigatorLangs !== undefined
      ? typeof navigatorLangs === 'string'
        ? [navigatorLangs]
        : navigatorLangs
      : globalThis.navigator?.languages?.length
        ? globalThis.navigator.languages
        : [globalThis.navigator?.language ?? '']
  for (const raw of candidates) {
    const lower = raw.toLowerCase()
    if (lower.startsWith('ca')) return 'ca'
    if (lower.startsWith('es')) return 'es'
    if (lower.startsWith('en')) return 'en'
  }
  return 'ca'
}

export interface I18nController {
  readonly supportedLangs: readonly LangCode[]
  readonly langLabels: Readonly<Record<LangCode, string>>
  lang(): LangCode
  locale(): string
  t(path: I18nKey, vars?: Record<string, string | number>): string
  plural(keyName: PluralKey, n: number, vars?: Record<string, string | number>): string
  topicName(k: number): string
  sectionTitle(code: string, fallback?: string): string
  runLabel(label: string, chapter?: number): string
  scopeName(mode: ScopeMode): string
  scopeShort(mode: ScopeMode): string
  reviewTab(filter: ReviewFilter): string
  shortDate(d: number): string
  formatDate(ms: number, options: Intl.DateTimeFormatOptions): string
  syncDocLang(): void
  setLanguage(next: LangCode): boolean
}

function interpolate(str: string, vars?: Record<string, string | number>): string {
  if (!vars) return str
  return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k: string) =>
    Object.hasOwn(vars, k) ? String(vars[k]) : `{${k}}`
  )
}

function lookupRaw(dict: object, path: string): unknown {
  let cur: unknown = dict
  for (const part of path.split('.')) {
    if (cur && typeof cur === 'object' && Object.hasOwn(cur, part)) {
      cur = (cur as Record<string, unknown>)[part]
    } else {
      return undefined
    }
  }
  return cur
}

export function isRetryMissesLabel(label: string): boolean {
  return (
    label === DICTS.es.labels.retryMisses ||
    label === DICTS.ca.labels.retryMisses ||
    label === DICTS.en.labels.retryMisses
  )
}

export function createI18n(initial: LangCode = detectLang()): I18nController {
  let currentLang: LangCode = isLangCode(initial) ? initial : 'es'
  let dict: I18nDict = DICTS[currentLang]
  let pluralRules = new Intl.PluralRules(dict.locale)

  function lookup(path: string, vars?: Record<string, string | number>): string {
    const val = lookupRaw(dict, path)
    return typeof val === 'string' ? interpolate(val, vars) : path
  }

  function syncDocLang(): void {
    document.documentElement.lang = currentLang
    document.title = lookup('meta.title')
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (metaDesc) metaDesc.content = lookup('meta.description')
    const imp = document.getElementById('import')
    if (imp) imp.setAttribute('aria-label', lookup('common.importAria'))
  }

  return {
    supportedLangs: SUPPORTED_LANGS,
    langLabels: LANG_LABELS,
    lang: () => currentLang,
    locale: () => dict.locale,
    t: lookup,
    plural(keyName, n, vars) {
      const forms = dict.plurals[keyName]
      const cat = pluralRules.select(n)
      const tpl = forms[cat as keyof typeof forms] ?? forms.other ?? String(n)
      return interpolate(tpl, { n, ...vars })
    },
    topicName: (k) => lookup(`topics.${k}`),
    sectionTitle: (code, fallback = '') =>
      (dict.sections as Record<string, string>)[code] || fallback,
    runLabel(label, chapter) {
      if (chapter != null && chapter in dict.topics) {
        return lookup(`topics.${chapter}`)
      }
      const presetKeys = ['quick', 'review', 'custom', 'exam', 'retryMisses'] as const
      for (const k of presetKeys) {
        if (
          label === DICTS.es.labels[k] ||
          label === DICTS.ca.labels[k] ||
          label === DICTS.en.labels[k]
        ) {
          return dict.labels[k]
        }
      }
      for (const langCode of SUPPORTED_LANGS) {
        for (const [k, name] of Object.entries(DICTS[langCode].topics)) {
          if (label === name) return lookup(`topics.${k}`)
        }
      }
      return label
    },
    scopeName: (mode) => lookup(`scope.names.${mode}`),
    scopeShort: (mode) => lookup(`scope.shorts.${mode}`),
    reviewTab: (filter) => lookup(`review.tabs.${filter}`),
    shortDate: (d) =>
      new Date(d * 86400000).toLocaleDateString(dict.locale, {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC'
      }),
    formatDate: (ms, opts) => new Date(ms).toLocaleDateString(dict.locale, opts),
    syncDocLang,
    setLanguage(next) {
      if (!isLangCode(next) || next === currentLang) return false
      currentLang = next
      dict = DICTS[next]
      pluralRules = new Intl.PluralRules(dict.locale)
      try {
        localStorage.setItem(LANG_KEY, currentLang)
      } catch {
        /* storage unavailable */
      }
      syncDocLang()
      return true
    }
  }
}
