import { useEffect } from 'react'

interface QuizShortcutOptions {
  active: boolean
  optionCount: number
  done: boolean
  canPrev: boolean
  canAdvance: boolean
  onAnswer: (choice: number, fromKeyboard: boolean) => void
  onToggleFocus: () => void
  onPause: () => void
  onPrev: () => void
  onNext: () => void
}

export function useQuizShortcuts({
  active,
  optionCount,
  done,
  canPrev,
  canAdvance,
  onAnswer,
  onToggleFocus,
  onPause,
  onPrev,
  onNext
}: QuizShortcutOptions): void {
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
      if (e.repeat) {
        if (e.key === 'Enter') e.preventDefault()
        return
      }
      const key = e.key.toLowerCase()

      if (/^[a-g]$/.test(key)) {
        const idx = key.charCodeAt(0) - 97
        if (!done && idx < optionCount) {
          e.preventDefault()
          onAnswer(idx, true)
        }
        return
      }
      if (/^[1-7]$/.test(key)) {
        const idx = Number(key) - 1
        if (!done && idx < optionCount) {
          e.preventDefault()
          onAnswer(idx, true)
        }
        return
      }
      if (key === '0') {
        if (!done) {
          e.preventDefault()
          onAnswer(-1, true)
        }
        return
      }
      if (key === 'z') {
        e.preventDefault()
        onToggleFocus()
        return
      }
      if (key === 'escape') {
        e.preventDefault()
        onPause()
        return
      }
      if (key === 'arrowleft') {
        if (canPrev) {
          e.preventDefault()
          onPrev()
        }
        return
      }
      if (key === 'arrowright') {
        if (canAdvance) {
          e.preventDefault()
          onNext()
        }
        return
      }
      if (
        key === 'enter' &&
        !(e.target instanceof Element && e.target.closest('button,summary,a'))
      ) {
        if (canAdvance) {
          e.preventDefault()
          onNext()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [
    active,
    optionCount,
    done,
    canPrev,
    canAdvance,
    onAnswer,
    onToggleFocus,
    onPause,
    onPrev,
    onNext
  ])
}
