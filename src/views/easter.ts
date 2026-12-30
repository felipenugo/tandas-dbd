import { getEntry } from '../state/progress.ts'
import { button, ico, stack } from '../ui/icons.ts'
import type { ProgressMap } from '../types.ts'

export const EASTER_DAY_KEY = 'tandas.easter.day'

export interface EasterEggContext {
  daily: ReadonlySet<number>
  map: ProgressMap
  goal: number
  currentDay: number
}

export function openEasterEggDialog(ctx: EasterEggContext): void {
  const ids = [...ctx.daily]
  const hits = ids.filter((k) => !getEntry(ctx.map, k).fail).length
  const total = ids.length
  const goal = ctx.goal
  const dialog = document.createElement('dialog')
  dialog.className = 'builder easter-dialog'
  dialog.setAttribute('aria-labelledby', 'easter-title')
  const ratio = total ? ((100 * hits) / total).toFixed(1) : '0.0'
  dialog.innerHTML = `<div class="builder-head">
      <h2 id="easter-title">EXPLAIN (ANALYZE, BUFFERS)</h2>${button(ico('close'), 'e-close', 'icon', 'aria-label="Cerrar" autofocus')}
    </div>
    <div class="easter-body">
      <div class="easter-art">${stack(total, goal)}</div>
      <pre class="explain-plan"><code>Bitmap Heap Scan on dbd_brain  (actual rows=${total} loops=1)
  Buffers: shared hit=${hits}  miss=${total - hits}  disk read=0
  Target rows: ${goal}  (overload factor: ${(total / Math.max(1, goal)).toFixed(2)}x)
  Hit ratio: ${ratio}%
  Isolation level: SERIALIZABLE
  Status: BUFFER OVERFLOW [LEGENDARY]
Planning Time: 0.01 ms
Execution Time: puro aura</code></pre>
      <p>El optimizador estima 10/10 — dale un respiro al disco.</p>
    </div>
    <div class="builder-foot">
      <button type="button" class="primary" data-a="e-close">COMMIT y seguir</button>
    </div>`
  dialog.addEventListener('click', (e: MouseEvent) => {
    if (e.target === dialog) {
      const bounds = dialog.getBoundingClientRect()
      if (
        e.clientX < bounds.left ||
        e.clientX > bounds.right ||
        e.clientY < bounds.top ||
        e.clientY > bounds.bottom
      ) {
        dialog.close()
      }
      return
    }
    if (e.target instanceof Element && e.target.closest('[data-a="e-close"]')) {
      dialog.close()
    }
  })
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  document.body.append(dialog)
  dialog.showModal()
}

export function maybeTriggerEasterEgg(ctx: EasterEggContext): boolean {
  if (ctx.daily.size < 100 || document.querySelector('dialog[open]')) return false
  try {
    if (localStorage.getItem(EASTER_DAY_KEY) === String(ctx.currentDay)) return false
    localStorage.setItem(EASTER_DAY_KEY, String(ctx.currentDay))
  } catch {
    /* storage unavailable */
  }
  openEasterEggDialog(ctx)
  return true
}
