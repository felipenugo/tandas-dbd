import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  esc,
  day,
  normalize,
  percentageLabel,
  pct,
  letter,
  countText
} from '../src/utils/format.js'
import { buildCatalog } from '../src/catalog/topics.js'
import {
  chapterRangeLabel,
  compactRange,
  chaptersForMode,
  createDefaultScope,
  validChapterList
} from '../src/state/scope.js'
import { validEvent, validPin, validPlan, mergeImportPayload } from '../src/state/storage.js'
import {
  computeProgress,
  isDue,
  isGood,
  totals,
  buildQueue,
  loadStage
} from '../src/state/progress.js'

const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'))
const catalog = buildCatalog(bank)

test('format helpers escape HTML, normalize accents and guard rounding', () => {
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  assert.equal(normalize('  Optimización Física '), 'optimizacion fisica')
  assert.equal(percentageLabel(999, 1000), '&gt;99')
  assert.equal(percentageLabel(1, 1000), '&lt;1')
  assert.equal(pct(0, 0), '—')
  assert.equal(pct(3, 4), '75 %')
  assert.equal(letter(-1), 'En blanco')
  assert.equal(letter(0), 'A')
  assert.equal(countText(1, 'pregunta'), '1 pregunta')
  assert.equal(countText(3, 'error', 'errores'), '3 errores')
})

test('scope helpers format compact ranges and filter chapters cleanly', () => {
  assert.equal(chapterRangeLabel([]), 'sin temas')
  assert.equal(chapterRangeLabel([7]), 'tema 7')
  assert.equal(chapterRangeLabel([6, 7, 8, 10, 11, 12]), 'temas 6–8, 10–12')
  assert.equal(compactRange([6, 7, 8, 10, 11, 12]), '6–8, 10–12')
  assert.deepEqual(validChapterList([12, 6, 6, -1, 13, 'x', 7]), [6, 7, 12])

  const scope = createDefaultScope(catalog.availableChapters)
  assert.deepEqual(
    chaptersForMode('all', scope, catalog.availableChapters),
    [6, 7, 8, 9, 10, 11, 12]
  )
  assert.deepEqual(chaptersForMode('p2', scope, catalog.availableChapters), [7, 8, 9, 10, 11, 12])
})

test('storage validators and mergeImportPayload deduplicate and respect newer pins', () => {
  const now = Date.now()
  const q1 = bank[0]
  const q2 = bank[1]
  const ev1 = {
    id: `abcde-${q1.id}`,
    q: q1.id,
    v: q1.answer,
    t: now - 5000,
    run: 'abcde',
    exam: false
  }
  const ev2 = {
    id: `fghij-${q2.id}`,
    q: q2.id,
    v: q2.answer,
    t: now - 2000,
    run: 'fghij',
    exam: false
  }

  assert.equal(validEvent(ev1, catalog.Q), true)
  assert.equal(validEvent({ ...ev1, id: 'wrong-id' }, catalog.Q), false)
  assert.equal(validPin(String(q1.id), { on: true, t: now - 4000 }, catalog.Q), true)
  assert.equal(validPlan({ codes: ['6.4'], size: 5 }, catalog.sections, bank.length), true)
  assert.equal(validPlan({ codes: ['9.99'], size: 5 }, catalog.sections, bank.length), false)

  const db = { log: [ev1], pins: { [String(q1.id)]: { on: true, t: now - 4000 } } }
  const merged = mergeImportPayload(
    { version: 1, log: [ev1, ev2], pins: { [String(q1.id)]: { on: false, t: now - 1000 } } },
    db,
    catalog.Q
  )
  assert.equal(merged.added, 1)
  assert.equal(merged.log.length, 2)
  assert.equal(merged.pins[String(q1.id)].on, false)
})

test('progress helpers compute SRS intervals, totals, queue priority and MVP loadStage', () => {
  const d0 = Date.UTC(2026, 11, 20, 12, 0, 0)
  const dayMs = 86400000
  const qA = bank[0]
  const qB = bank[1]
  const log = [
    { id: `run01-${qA.id}`, q: qA.id, v: qA.answer, t: d0, run: 'run01', exam: false },
    { id: `run02-${qA.id}`, q: qA.id, v: qA.answer, t: d0 + dayMs, run: 'run02', exam: false },
    { id: `run03-${qA.id}`, q: qA.id, v: qA.answer, t: d0 + 4 * dayMs, run: 'run03', exam: false },
    {
      id: `run03-${qB.id}`,
      q: qB.id,
      v: (qB.answer + 1) % qB.options.length,
      t: d0 + 4 * dayMs,
      run: 'run03',
      exam: false
    }
  ]
  const nowDay = day(d0 + 5 * dayMs)
  const { map, daily } = computeProgress(bank, catalog.Q, log, catalog.availableChapters, nowDay)

  assert.equal(isGood(qA, map, nowDay), true)
  assert.equal(isDue(qB, map, nowDay), true)
  assert.equal(totals([qA, qB], map, nowDay).retained, 1)

  const qList = buildQueue(bank.slice(0, 10), 5, map, daily, nowDay)
  assert.equal(qList.length, 5)
  assert.equal(loadStage(29, 30), 'normal')
  assert.equal(loadStage(30, 30), 'goal')
  assert.equal(loadStage(120, 30), 'goal')
})
