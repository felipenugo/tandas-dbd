import { test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import type { Question } from '../src/types.ts'

const bank = JSON.parse(
  readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')
) as Question[]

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
