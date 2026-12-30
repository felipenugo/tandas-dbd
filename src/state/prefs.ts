import type { Attempt, ExportPayload, PinEntry } from '../types.ts'

export const THEME_KEY = 'tandas.theme'
const FOCUS_KEY = 'tandas.focus'
const QTY_KEY = 'tandas.qty'

export function readInitialDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved) return saved === 'dark'
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

export function saveTheme(dark: boolean): void {
  try {
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  } catch {
    /* storage unavailable */
  }
}

export function readInitialFocus(): boolean {
  try {
    return localStorage.getItem(FOCUS_KEY) === '1'
  } catch {
    return false
  }
}

export function saveFocus(focusMode: boolean): void {
  try {
    localStorage.setItem(FOCUS_KEY, focusMode ? '1' : '0')
  } catch {
    /* storage unavailable */
  }
}

export function readInitialQty(): number {
  try {
    const savedQty = Number(sessionStorage.getItem(QTY_KEY))
    if ([10, 15, 20, 30].includes(savedQty)) return savedQty
  } catch {
    /* storage unavailable */
  }
  return 15
}

export function saveQty(qty: number): void {
  try {
    sessionStorage.setItem(QTY_KEY, String(qty))
  } catch {
    /* storage unavailable */
  }
}

export function exportProgressFile(log: Attempt[], pins: Record<string, PinEntry>): void {
  const payload: ExportPayload = { version: 1, log, pins }
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }))
  const el = document.createElement('a')
  el.href = url
  el.download = `tandas-dbd-${Date.now()}.json`
  el.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
