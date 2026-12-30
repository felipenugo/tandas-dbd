import { GUIDE_DEFAULTS } from '../catalog/topics.ts'
import type { ScopeConfig, ScopeMode, ScopeSummary } from '../types.ts'

export const SCOPE_KEY = 'tandas.scope'

export const sameList = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i])

export function validChapterList(arr: unknown): number[] | null {
  if (!Array.isArray(arr)) return null
  return [
    ...new Set(arr.filter((n): n is number => Number.isInteger(n) && n >= 0 && n <= 12))
  ].sort((a, b) => a - b)
}

export function createDefaultScope(availableChapters: readonly number[]): ScopeConfig {
  return {
    mode: 'all',
    p1: GUIDE_DEFAULTS.p1.slice(),
    p2: GUIDE_DEFAULTS.p2.slice(),
    custom: availableChapters.slice()
  }
}

export function chaptersForMode(
  mode: ScopeMode,
  scope: ScopeConfig,
  availableChapters: readonly number[]
): number[] {
  if (mode === 'all') return availableChapters.slice()
  const picked = mode === 'p1' ? scope.p1 : mode === 'p2' ? scope.p2 : scope.custom
  return availableChapters.filter((k) => picked.includes(k))
}

function isScopeMode(value: unknown): value is ScopeMode {
  return value === 'all' || value === 'p1' || value === 'p2' || value === 'custom'
}

export function loadScope(
  availableChapters: readonly number[],
  hasP1: boolean,
  storage: Pick<Storage, 'getItem'> = globalThis.localStorage
): ScopeConfig {
  const scope = createDefaultScope(availableChapters)
  try {
    const raw = storage.getItem(SCOPE_KEY)
    const rawScope: unknown = raw ? JSON.parse(raw) : null
    if (rawScope && typeof rawScope === 'object' && !Array.isArray(rawScope)) {
      const obj = rawScope as Record<string, unknown>
      const p1 = validChapterList(obj.p1)
      const p2 = validChapterList(obj.p2)
      const custom = validChapterList(obj.custom)
      if (p1) scope.p1 = p1
      if (p2) scope.p2 = p2
      if (custom) scope.custom = custom
      if (isScopeMode(obj.mode)) {
        const allowed = obj.mode !== 'p1' || hasP1
        scope.mode =
          allowed && chaptersForMode(obj.mode, scope, availableChapters).length ? obj.mode : 'all'
      }
    }
  } catch {
    /* storage unavailable */
  }
  return scope
}

export function saveScope(
  scope: ScopeConfig,
  storage: Pick<Storage, 'setItem'> = globalThis.localStorage
): void {
  try {
    storage.setItem(SCOPE_KEY, JSON.stringify(scope))
  } catch {
    /* storage unavailable */
  }
}

export function chapterRangeLabel(list: readonly number[]): string {
  if (!list.length) return 'sin temas'
  if (list.length === 1) return `tema ${list[0]}`
  const ranges: string[] = []
  let start = list[0]!
  let prev = start
  for (let i = 1; i <= list.length; i++) {
    const cur = list[i]
    if (cur === prev + 1) {
      prev = cur
    } else {
      ranges.push(start === prev ? String(start) : `${start}–${prev}`)
      if (cur !== undefined) {
        start = cur
        prev = cur
      }
    }
  }
  return 'temas ' + ranges.join(', ')
}

export function compactRange(list: readonly number[]): string {
  return chapterRangeLabel(list).replace(/^temas?\s+/, '')
}

export function scopeSummary(scope: ScopeConfig, activeList: readonly number[]): ScopeSummary {
  const names: Record<ScopeMode, string> = {
    all: 'Todo el temario',
    p1: 'Parcial 1',
    p2: 'Parcial 2',
    custom: 'Personalizado'
  }
  const shorts: Record<ScopeMode, string> = {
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
