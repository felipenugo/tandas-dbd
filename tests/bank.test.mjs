import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'))

test('Every question from 251 to 521 occurs once, in the expected chapter', () => {
  const ids = bank.map((q) => q.id).sort((a, b) => a - b)
  assert.deepEqual(
    ids,
    Array.from({ length: 271 }, (_, i) => i + 251)
  )
  const limits = [272, 316, 357, 399, 425, 466, 521]
  for (const q of bank) {
    assert.equal(q.chapter, 6 + limits.findIndex((last) => q.id <= last))
    assert.ok(q.section.startsWith(q.chapter + '.'))
  }
})

test('All questions have a valid option index, explanation and source', () => {
  for (const q of bank) {
    assert.ok(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 7)
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)
    for (const value of [q.question, ...q.options, q.why, q.ref]) {
      assert.ok(typeof value === 'string' && value.trim(), 'Missing content in ' + q.id)
    }
    assert.ok(Number.isInteger(q.page) && q.page > 0)
  }
})
