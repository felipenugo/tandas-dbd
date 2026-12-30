import { test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import type { BankLocalePack, Question } from '../src/types.ts'

const bank = JSON.parse(
  readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')
) as Question[]

const loadPack = (lang: 'ca' | 'es' | 'en'): BankLocalePack =>
  JSON.parse(
    readFileSync(new URL(`../data/bank/${lang}.json`, import.meta.url), 'utf8')
  ) as BankLocalePack

test('Every question from 251 to 521 occurs once, in the expected chapter', () => {
  const ids = bank.map((q) => q.id).sort((a, b) => a - b)
  expect(ids).toEqual(Array.from({ length: 271 }, (_, i) => i + 251))
  const limits = [272, 316, 357, 399, 425, 466, 521]
  for (const q of bank) {
    expect(q.chapter).toBe(6 + limits.findIndex((last) => q.id <= last))
    expect(q.section.startsWith(q.chapter + '.')).toBe(true)
  }
})

test('All questions have a valid option index, explanation and source', () => {
  for (const q of bank) {
    expect(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 7).toBe(true)
    expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length).toBe(true)
    for (const value of [q.question, ...q.options, q.why, q.ref]) {
      expect(typeof value === 'string' && value.trim().length > 0).toBe(true)
    }
    expect(Number.isInteger(q.page) && q.page > 0).toBe(true)
  }
})

test('Locale bank packs cover all 271 IDs with strict non-duplicating schema', () => {
  const specs: ReadonlyArray<readonly ['ca' | 'es' | 'en', string[]]> = [
    ['ca', ['why']],
    ['es', ['options', 'question']],
    ['en', ['options', 'question', 'why']]
  ]
  for (const [lang, allowedKeys] of specs) {
    const pack = loadPack(lang)
    expect(Object.keys(pack).length).toBe(271)
    for (const q of bank) {
      const entry = pack[String(q.id)]
      expect(entry).toBeDefined()
      expect(Object.keys(entry!).sort()).toEqual(allowedKeys)
      if (lang !== 'ca') {
        expect(typeof entry!.question === 'string' && entry!.question.trim().length > 0).toBe(true)
        expect(Array.isArray(entry!.options) && entry!.options.length === q.options.length).toBe(
          true
        )
        for (const opt of entry!.options!) {
          expect(typeof opt === 'string' && opt.trim().length > 0).toBe(true)
        }
        const origKey = q.options.join('|')
        if (origKey === 'Cert|Fals' || origKey === 'Cert|False') {
          expect(entry!.options).toEqual(lang === 'es' ? ['Verdadero', 'Falso'] : ['True', 'False'])
        }
      }
      if (lang !== 'es') {
        expect(typeof entry!.why === 'string' && entry!.why.trim().length > 0).toBe(true)
      }
    }
  }
})
