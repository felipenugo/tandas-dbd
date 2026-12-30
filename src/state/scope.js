import { GUIDE_DEFAULTS } from '../catalog/topics.js'

export const SCOPE_KEY = 'tandas.scope'

export const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

export const validChapterList = (arr) =>
  Array.isArray(arr)
    ? [...new Set(arr.filter((n) => Number.isInteger(n) && n >= 0 && n <= 12))].sort(
        (a, b) => a - b
      )
    : null

export function createDefaultScope(availableChapters) {
  return {
    mode: 'all',
    p1: GUIDE_DEFAULTS.p1.slice(),
    p2: GUIDE_DEFAULTS.p2.slice(),
    custom: availableChapters.slice()
  }
}

export function chaptersForMode(mode, scope, availableChapters) {
  if (mode === 'all') return availableChapters.slice()
  const picked = mode === 'p1' ? scope.p1 : mode === 'p2' ? scope.p2 : scope.custom
  return availableChapters.filter((k) => picked.includes(k))
}

export function loadScope(availableChapters, hasP1, storage = globalThis.localStorage) {
  const scope = createDefaultScope(availableChapters)
  try {
    const rawScope = JSON.parse(storage.getItem(SCOPE_KEY))
    if (rawScope && typeof rawScope === 'object' && !Array.isArray(rawScope)) {
      const p1 = validChapterList(rawScope.p1)
      const p2 = validChapterList(rawScope.p2)
      const custom = validChapterList(rawScope.custom)
      if (p1) scope.p1 = p1
      if (p2) scope.p2 = p2
      if (custom) scope.custom = custom
      if (['all', 'p1', 'p2', 'custom'].includes(rawScope.mode)) {
        const allowed = rawScope.mode !== 'p1' || hasP1
        scope.mode =
          allowed && chaptersForMode(rawScope.mode, scope, availableChapters).length
            ? rawScope.mode
            : 'all'
      }
    }
  } catch {
    /* storage unavailable */
  }
  return scope
}

export function saveScope(scope, storage = globalThis.localStorage) {
  try {
    storage.setItem(SCOPE_KEY, JSON.stringify(scope))
  } catch {
    /* storage unavailable */
  }
}

export function chapterRangeLabel(list) {
  if (!list.length) return 'sin temas'
  if (list.length === 1) return `tema ${list[0]}`
  const ranges = []
  let start = list[0],
    prev = list[0]
  for (let i = 1; i <= list.length; i++) {
    const cur = list[i]
    if (cur === prev + 1) {
      prev = cur
    } else {
      ranges.push(start === prev ? String(start) : `${start}–${prev}`)
      start = prev = cur
    }
  }
  return 'temas ' + ranges.join(', ')
}

export function compactRange(list) {
  return chapterRangeLabel(list).replace(/^temas?\s+/, '')
}

export function scopeSummary(scope, activeList) {
  const names = {
    all: 'Todo el temario',
    p1: 'Parcial 1',
    p2: 'Parcial 2',
    custom: 'Personalizado'
  }
  const shorts = {
    all: 'Todo',
    p1: 'Parcial 1',
    p2: 'Parcial 2',
    custom: 'Personalizado'
  }
  return {
    mode: scope.mode,
    name: names[scope.mode],
    short: shorts[scope.mode],
    range: compactRange(activeList),
    rangeText: chapterRangeLabel(activeList),
    isPartial: scope.mode !== 'all'
  }
}
