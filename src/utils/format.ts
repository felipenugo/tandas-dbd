export const esc = (v: unknown): string =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

export function day(t: number): number {
  const d = new Date(t)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

export const shortDate = (d: number): string =>
  new Date(d * 86400000).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  })

export const id = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)

export function mix<T>(arr: readonly T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = a[i]!
    a[i] = a[j]!
    a[j] = tmp
  }
  return a
}

export const normalize = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

export const countText = (n: number, one: string, many = one + 's'): string =>
  n + ' ' + (n === 1 ? one : many)

// Evitar que el redondeo anuncie un pleno antes del último acierto.
export function percentageLabel(n: number, total: number): string | number {
  const value = Math.round((100 * n) / total)
  if (value === 100 && n < total) return '&gt;99'
  if (value === 0 && n > 0) return '&lt;1'
  return value
}

export const pct = (hits: number, attempts: number): string =>
  attempts ? percentageLabel(hits, attempts) + ' %' : '—'

export const letter = (n: number): string => (n < 0 ? 'En blanco' : String.fromCharCode(65 + n))
