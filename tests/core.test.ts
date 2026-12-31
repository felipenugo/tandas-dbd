import { test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  esc,
  day,
  normalize,
  percentageLabel,
  pct,
  letter,
  countText
} from '../src/utils/format.ts'
import { buildCatalog } from '../src/catalog/topics.ts'
import {
  chapterRangeLabel,
  compactRange,
  chaptersForMode,
  createDefaultScope,
  validChapterList
} from '../src/state/scope.ts'
import { validEvent, validPin, validPlan, mergeImportPayload } from '../src/state/storage.ts'
import {
  computeProgress,
  isDue,
  isGood,
  totals,
  buildQueue,
  loadStage
} from '../src/state/progress.ts'
import type { Attempt, Question } from '../src/types.ts'

const bank = JSON.parse(
  readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')
) as Question[]
const catalog = buildCatalog(bank)

test('format helpers escape HTML, normalize accents and guard rounding', () => {
  expect(esc('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  expect(normalize('  Optimización Física ')).toBe('optimizacion fisica')
  expect(percentageLabel(999, 1000)).toBe('>99')
  expect(percentageLabel(1, 1000)).toBe('<1')
  expect(pct(270, 271)).toBe('>99 %')
  expect(pct(1, 271)).toBe('<1 %')
  expect(pct(0, 0)).toBe('—')
  expect(pct(3, 4)).toBe('75 %')
  expect(letter(-1)).toBe('En blanco')
  expect(letter(0)).toBe('A')
  expect(countText(1, 'pregunta')).toBe('1 pregunta')
  expect(countText(3, 'error', 'errores')).toBe('3 errores')
})

test('scope helpers format compact ranges and filter chapters cleanly', () => {
  expect(chapterRangeLabel([])).toBe('sin temas')
  expect(chapterRangeLabel([7])).toBe('tema 7')
  expect(chapterRangeLabel([6, 7, 8, 10, 11, 12])).toBe('temas 6–8, 10–12')
  expect(compactRange([6, 7, 8, 10, 11, 12])).toBe('6–8, 10–12')
  expect(validChapterList([12, 6, 6, -1, 13, 'x', 7])).toEqual([6, 7, 12])

  const scope = createDefaultScope(catalog.availableChapters)
  expect(chaptersForMode('all', scope, catalog.availableChapters)).toEqual([6, 7, 8, 9, 10, 11, 12])
  expect(chaptersForMode('p2', scope, catalog.availableChapters)).toEqual([7, 8, 9, 10, 11, 12])
})

test('storage validators and mergeImportPayload deduplicate and respect newer pins', () => {
  const now = Date.now()
  const q1 = bank[0]!
  const q2 = bank[1]!
  const ev1: Attempt = {
    id: `abcde-${q1.id}`,
    q: q1.id,
    v: q1.answer,
    t: now - 5000,
    run: 'abcde',
    exam: false
  }
  const ev2: Attempt = {
    id: `fghij-${q2.id}`,
    q: q2.id,
    v: q2.answer,
    t: now - 2000,
    run: 'fghij',
    exam: false
  }

  expect(validEvent(ev1, catalog.Q)).toBe(true)
  expect(validEvent({ ...ev1, id: 'wrong-id' }, catalog.Q)).toBe(false)
  expect(validPin(String(q1.id), { on: true, t: now - 4000 }, catalog.Q)).toBe(true)
  expect(validPlan({ codes: ['6.4'], size: 5 }, catalog.sections, bank.length)).toBe(true)
  expect(validPlan({ codes: ['9.99'], size: 5 }, catalog.sections, bank.length)).toBe(false)

  const db = { log: [ev1], pins: { [String(q1.id)]: { on: true, t: now - 4000 } } }
  const merged = mergeImportPayload(
    { version: 1, log: [ev1, ev2], pins: { [String(q1.id)]: { on: false, t: now - 1000 } } },
    db,
    catalog.Q
  )
  expect(merged.added).toBe(1)
  expect(merged.log.length).toBe(2)
  expect(merged.pins[String(q1.id)]?.on).toBe(false)
})

test('progress helpers compute SRS intervals, totals, queue priority and overload loadStage', () => {
  const d0 = Date.UTC(2026, 11, 20, 12, 0, 0)
  const dayMs = 86400000
  const qA = bank[0]!
  const qB = bank[1]!
  const log: Attempt[] = [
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

  expect(isGood(qA, map, nowDay)).toBe(true)
  expect(isDue(qB, map, nowDay)).toBe(true)
  expect(totals([qA, qB], map, nowDay).retained).toBe(1)

  const qList = buildQueue(bank.slice(0, 10), 5, map, daily, nowDay)
  expect(qList.length).toBe(5)
  expect(loadStage(29, 30)).toBe('normal')
  expect(loadStage(30, 30)).toBe('goal')
  expect(loadStage(49, 30)).toBe('goal')
  expect(loadStage(50, 30)).toBe('overload')
  expect(loadStage(74, 30)).toBe('overload')
  expect(loadStage(75, 30)).toBe('critical')
  expect(loadStage(99, 30)).toBe('critical')
  expect(loadStage(100, 30)).toBe('legend')
  expect(loadStage(120, 30)).toBe('legend')
})

test('Repeating a question or reviewing yesterday’s answers cannot inflate the daily achievement', () => {
  const now = Date.now()
  const events = bank.slice(0, 100).map((q, i) => ({
    q: q.id,
    v: q.answer,
    t: i === 99 ? now - 86400000 : now,
    exam: false,
    run: 'trial',
    id: 'trial-' + q.id
  }))
  const repeat = { ...events[0]!, run: 'again', id: 'again-' + events[0]!.q }
  const { allDaily, daily } = computeProgress(bank, catalog.Q, [...events, repeat], [6])
  expect(daily.size).toBe(22)
  expect(allDaily.size).toBe(99)
  expect(loadStage(allDaily.size)).toBe('critical')
})
