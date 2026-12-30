import type {
  Attempt,
  LoadStage,
  ProgressEntry,
  ProgressMap,
  ProgressSnapshot,
  Question,
  Totals
} from '../types.ts'
import { day, mix } from '../utils/format.ts'

export const BRASA_THRESHOLD = 100

const INTERVALS = [1, 3, 7, 14] as const

export function getEntry(map: ProgressMap, qid: number): ProgressEntry {
  return (
    map[qid] ?? {
      n: 0,
      hits: 0,
      streak: 0,
      last: -1,
      due: 0,
      fail: false,
      first: null
    }
  )
}

export function computeProgress(
  data: readonly Question[],
  Q: Record<number, Question>,
  log: readonly Attempt[],
  activeChapterList: readonly number[],
  nowDay = day(Date.now())
): ProgressSnapshot {
  const activeSet = new Set(activeChapterList)
  const map: ProgressMap = {}
  const daily = new Set<number>()
  const allDaily = new Set<number>()
  for (const q of data) {
    map[q.id] = { n: 0, hits: 0, streak: 0, last: -1, due: 0, fail: false, first: null }
  }
  for (const a of log) {
    const q = Q[a.q]
    if (!q) continue
    const s = map[a.q]
    if (!s) continue
    const d = day(a.t)
    const ok = a.v === q.answer
    if (d === nowDay) {
      allDaily.add(q.id)
      if (activeSet.has(q.chapter)) daily.add(q.id)
    }
    if (!s.n) s.first = d
    s.n++
    s.hits += Number(ok)
    s.fail = !ok
    if (!ok) {
      s.streak = 0
      s.due = d + 1
    } else if (d >= s.due && d !== s.last) {
      s.streak++
      const idx = Math.min(3, s.streak - 1)
      s.due = d + (INTERVALS[idx] ?? 14)
    }
    s.last = d
    s.choice = a.v
  }
  return { map, daily, allDaily, current: nowDay }
}

export const isDue = (q: Question, map: ProgressMap, current: number): boolean => {
  const e = getEntry(map, q.id)
  return Boolean(e.n && e.due <= current)
}

export const isWrong = (q: Question, map: ProgressMap): boolean => getEntry(map, q.id).fail

export const isSeen = (q: Question, map: ProgressMap): boolean => getEntry(map, q.id).n > 0

export const isGood = (q: Question, map: ProgressMap, current: number): boolean =>
  getEntry(map, q.id).streak >= 3 && !isDue(q, map, current)

export function totals(pool: readonly Question[], map: ProgressMap, current: number): Totals {
  let viewed = 0
  let retained = 0
  let attempts = 0
  let hits = 0
  for (const q of pool) {
    const entry = getEntry(map, q.id)
    if (isSeen(q, map)) viewed++
    if (isGood(q, map, current)) retained++
    attempts += entry.n
    hits += entry.hits
  }
  return { viewed, retained, hits, attempts, total: pool.length }
}

export function buildQueue(
  pool: readonly Question[],
  n: number,
  map: ProgressMap,
  daily: ReadonlySet<number>,
  current: number
): Question[] {
  const fresh = [...daily].filter((k) => getEntry(map, k).first === current).length
  const rank = (q: Question): number => {
    const s = getEntry(map, q.id)
    if (s.last === current) return 9
    if (!s.n && fresh < 15) return 0
    if (isDue(q, map, current) && isWrong(q, map)) return 1
    if (isDue(q, map, current)) return 2
    if (!s.n) return 3
    return 4 + Math.min(s.streak, 4)
  }
  return mix(pool)
    .sort((a, b) => rank(a) - rank(b) || getEntry(map, a.id).due - getEntry(map, b.id).due)
    .slice(0, n)
}

export function countDaily(
  log: readonly Attempt[],
  Q: Record<number, Question>,
  activeChapterList: readonly number[],
  nowDay = day(Date.now())
): number {
  const activeSet = new Set(activeChapterList)
  const seen = new Set<number>()
  for (const a of log) {
    const q = Q[a.q]
    if (q && activeSet.has(q.chapter) && day(a.t) === nowDay) seen.add(q.id)
  }
  return seen.size
}

export function loadStage(count: number, goal = 30): LoadStage {
  if (count >= BRASA_THRESHOLD) return 'legend'
  if (count >= 75) return 'critical'
  if (count >= 50) return 'overload'
  if (count >= goal) return 'goal'
  return 'normal'
}
