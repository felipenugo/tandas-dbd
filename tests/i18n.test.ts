import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createI18n, detectLang, isRetryMissesLabel, SUPPORTED_LANGS } from '../src/i18n/index.ts'
import type { I18nDict, LangCode } from '../src/i18n/index.ts'

const load = (lang: LangCode): I18nDict =>
  JSON.parse(readFileSync(new URL(`../src/i18n/${lang}.json`, import.meta.url), 'utf8')) as I18nDict

const dicts: Record<LangCode, I18nDict> = {
  es: load('es'),
  ca: load('ca'),
  en: load('en')
}

function flatten(obj: Record<string, unknown>, prefix = '', out: Record<string, unknown> = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flatten(v as Record<string, unknown>, path, out)
    } else {
      out[path] = v
    }
  }
  return out
}

const placeholders = (str: string): string =>
  [...str.matchAll(/\{([a-zA-Z0-9_]+)\}/g)]
    .map((m) => m[1]!)
    .sort()
    .join(',')

const flat: Record<LangCode, Record<string, unknown>> = {
  es: flatten(dicts.es),
  ca: flatten(dicts.ca),
  en: flatten(dicts.en)
}
const baseKeys = Object.keys(flat.es).sort()

test('All i18n dictionaries share the exact same recursive key set', () => {
  for (const lang of ['ca', 'en'] as const) {
    expect(Object.keys(flat[lang]).sort()).toEqual(baseKeys)
  }
})

test('All i18n values are non-empty strings with matching placeholders', () => {
  for (const key of baseKeys) {
    const baseVal = flat.es[key]
    expect(typeof baseVal).toBe('string')
    const basePh = placeholders(baseVal as string)
    for (const lang of ['es', 'ca', 'en'] as const) {
      const val = flat[lang][key]
      expect(typeof val).toBe('string')
      expect((val as string).trim().length).toBeGreaterThan(0)
      expect(placeholders(val as string)).toBe(basePh)
    }
  }
})

test('Locales stay valid, credits stay neutral, and sectionTitle handles dotted codes', () => {
  expect(dicts.es.locale).toBe('es-ES')
  expect(dicts.ca.locale).toBe('ca-ES')
  expect(dicts.en.locale).toBe('en-GB')
  expect(dicts.es.footer.creditsWhyBody).toContain('diapositivas de la asignatura')

  for (const lang of ['es', 'ca', 'en'] as const) {
    const joined = Object.values(flat[lang]).join('\n')
    expect(joined).not.toMatch(/Abell[oó]|Gamazo|Alberto/i)
    expect(joined).not.toContain('Tandes')
    expect(isRetryMissesLabel(dicts[lang].labels.retryMisses)).toBe(true)
  }

  expect(createI18n('es').sectionTitle('6.4')).toBe('Actualización de vistas')
  expect(createI18n('ca').sectionTitle('6.4')).toBe('Actualització de vistes')
  expect(createI18n('en').sectionTitle('6.4')).toBe('View maintenance')
  expect(createI18n('es').sectionTitle('12.5')).toBe(
    'Arquitecturas alternativas del gestor de transacciones'
  )
  expect(createI18n('ca').sectionTitle('12.5')).toBe(
    'Arquitectures alternatives del gestor de transaccions'
  )
  expect(createI18n('en').sectionTitle('12.5')).toBe(
    'Alternative transaction manager architectures'
  )
  expect(createI18n('en').sectionTitle('99.9', 'Fallback')).toBe('Fallback')
})

test('Switcher order is CA/ES/EN, detectLang checks storage then navigator.languages then CA, and runLabel resolves topic names', () => {
  expect(SUPPORTED_LANGS).toEqual(['ca', 'es', 'en'])
  expect(detectLang({ getItem: () => 'es' }, ['en-US'])).toBe('es')
  expect(detectLang({ getItem: () => 'en' }, ['ca-ES'])).toBe('en')
  const emptyStorage = { getItem: () => null }
  expect(detectLang(emptyStorage, ['fr-FR', 'es-ES', 'en-US'])).toBe('es')
  expect(detectLang(emptyStorage, ['en-US', 'ca-ES'])).toBe('en')
  expect(detectLang(emptyStorage, ['ca-ES', 'es-ES'])).toBe('ca')
  expect(detectLang(emptyStorage, ['fr-FR', 'de-DE'])).toBe('ca')
  expect(detectLang(emptyStorage, [])).toBe('ca')
  expect(createI18n('en').runLabel('Vistes materialitzades')).toBe('Materialized views')
  expect(createI18n('ca').runLabel('Vistas materializadas')).toBe('Vistes materialitzades')
})
