export const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

export function day(t) {
  const d = new Date(t)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

export const shortDate = (d) =>
  new Date(d * 86400000).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  })

export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)

export function mix(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

export const countText = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)

// Evitar que el redondeo anuncie un pleno antes del último acierto.
export function percentageLabel(n, total) {
  const value = Math.round((100 * n) / total)
  if (value === 100 && n < total) return '&gt;99'
  if (value === 0 && n > 0) return '&lt;1'
  return value
}

export const pct = (hits, attempts) => (attempts ? percentageLabel(hits, attempts) + ' %' : '—')

export const letter = (n) => (n < 0 ? 'En blanco' : String.fromCharCode(65 + n))
