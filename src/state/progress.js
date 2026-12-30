import { day, mix } from '../utils/format.js'

export function computeProgress(data, Q, log, activeChapterList, nowDay = day(Date.now())) {
  const activeSet = new Set(activeChapterList)
  const map = {}
  const daily = new Set()
  for (const q of data) {
    map[q.id] = { n: 0, hits: 0, streak: 0, last: -1, due: 0, fail: false, first: null }
  }
  for (const a of log) {
    const q = Q[a.q]
    if (!q) continue
    const s = map[a.q]
    const d = day(a.t)
    const ok = a.v === q.answer
    if (activeSet.has(q.chapter) && d === nowDay) daily.add(q.id)
    if (!s.n) s.first = d
    s.n++
    s.hits += Number(ok)
    s.fail = !ok
    if (!ok) {
      s.streak = 0
      s.due = d + 1
    } else if (d >= s.due && d !== s.last) {
      s.streak++
      s.due = d + [1, 3, 7, 14][Math.min(3, s.streak - 1)]
    }
    s.last = d
    s.choice = a.v
  }
  return { map, daily, current: nowDay }
}

export const isDue = (q, map, current) => Boolean(map[q.id].n && map[q.id].due <= current)
export const isWrong = (q, map) => map[q.id].fail
export const isSeen = (q, map) => map[q.id].n > 0
export const isGood = (q, map, current) => map[q.id].streak >= 3 && !isDue(q, map, current)

export function totals(pool, map, current) {
  let viewed = 0,
    retained = 0,
    attempts = 0,
    hits = 0
  for (const q of pool) {
    const entry = map[q.id]
    if (isSeen(q, map)) viewed++
    if (isGood(q, map, current)) retained++
    attempts += entry.n
    hits += entry.hits
  }
  return { viewed, retained, hits, attempts, total: pool.length }
}

export function buildQueue(pool, n, map, daily, current) {
  const fresh = [...daily].filter((k) => map[k].first === current).length
  const rank = (q) => {
    const s = map[q.id]
    if (s.last === current) return 9
    if (!s.n && fresh < 15) return 0
    if (isDue(q, map, current) && isWrong(q, map)) return 1
    if (isDue(q, map, current)) return 2
    if (!s.n) return 3
    return 4 + Math.min(s.streak, 4)
  }
  return mix(pool)
    .sort((a, b) => rank(a) - rank(b) || map[a.id].due - map[b.id].due)
    .slice(0, n)
}

export function loadStage(count, goal = 30) {
  return count >= goal ? 'goal' : 'normal'
}
