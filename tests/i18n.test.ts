import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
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

test('Locales stay valid and credits cite the course slides', () => {
  expect(dicts.es.locale).toBe('es-ES')
  expect(dicts.ca.locale).toBe('ca-ES')
  expect(dicts.en.locale).toBe('en-GB')
  expect(dicts.es.footer.creditsWhyBody).toContain('diapositivas de la asignatura')
  expect(dicts.es.footer.creditsWhyBody).not.toContain('Abelló')
})
