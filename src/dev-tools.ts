// Herramientas de desarrollador aisladas (solo en rama local dev-tools).
// Nunca modifica src/app.ts ni src/style.css para facilitar futuros merges desde main.

import type { Attempt, PinEntry, Question, QuizPlan, QuizRun, ScopeConfig } from './types.ts'

const DB_KEY = 'tandas.dbd.2026.1'
const SCOPE_KEY = 'tandas.scope'
const EASTER_DAY_KEY = 'tandas.easter.day'
const BACKUP_KEY = 'tandas.devtools.backup'
const OPEN_KEY = 'tandas.devtools.open'
const ACC_KEY = 'tandas.devtools.acc'
const LEGEND_KEY = 'tandas.devtools.legend'

type LegendMode = 'turbo' | 'vortex' | 'ember' | 'orbits'

interface DevDbState {
  log: Attempt[]
  pins: Record<string, PinEntry>
  run: QuizRun | null
  last: QuizRun | null
  plan: QuizPlan | null
}

const GUIDE_P2 = [7, 8, 9, 10, 11, 12]
const PRESETS = [0, 29, 30, 50, 75, 100, 115]

const isLegendMode = (v: unknown): v is LegendMode =>
  v === 'turbo' || v === 'vortex' || v === 'ember' || v === 'orbits'

const wrenchSvg =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/></svg>'
const closeSvg =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>'

const makeId = (): string =>
  'dev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

function readActivePool(questions: readonly Question[]): Question[] {
  const all = questions.slice().sort((a, b) => a.id - b.id)
  try {
    const rawStr = localStorage.getItem(SCOPE_KEY)
    const raw: unknown = rawStr ? JSON.parse(rawStr) : null
    if (!raw || typeof raw !== 'object') return all
    const scope = raw as Partial<ScopeConfig>
    let allowed: number[] | null = null
    if (scope.mode === 'p2') allowed = Array.isArray(scope.p2) ? scope.p2 : GUIDE_P2
    else if (scope.mode === 'p1')
      allowed = Array.isArray(scope.p1) ? scope.p1 : [0, 1, 2, 3, 4, 5, 6]
    else if (scope.mode === 'custom') allowed = Array.isArray(scope.custom) ? scope.custom : null
    if (!allowed) return all
    const set = new Set(allowed)
    const filtered = all.filter((q) => set.has(q.chapter))
    return filtered.length ? filtered : all
  } catch {
    return all
  }
}

function readDb(): DevDbState {
  try {
    const rawStr = localStorage.getItem(DB_KEY)
    const raw: unknown = rawStr ? JSON.parse(rawStr) : null
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const obj = raw as Record<string, unknown>
      return {
        log: Array.isArray(obj.log) ? (obj.log as Attempt[]) : [],
        pins:
          obj.pins && typeof obj.pins === 'object' && !Array.isArray(obj.pins)
            ? (obj.pins as Record<string, PinEntry>)
            : {},
        run: obj.run && typeof obj.run === 'object' ? (obj.run as QuizRun) : null,
        last: obj.last && typeof obj.last === 'object' ? (obj.last as QuizRun) : null,
        plan: obj.plan && typeof obj.plan === 'object' ? (obj.plan as QuizPlan) : null
      }
    }
  } catch {
    /* ignore */
  }
  return { log: [], pins: {}, run: null, last: null, plan: null }
}

function backupOnce(): void {
  try {
    if (localStorage.getItem(BACKUP_KEY) !== null) return
    const current = localStorage.getItem(DB_KEY)
    localStorage.setItem(BACKUP_KEY, current === null ? '__EMPTY__' : current)
  } catch {
    /* ignore */
  }
}

function hasBackup(): boolean {
  try {
    return localStorage.getItem(BACKUP_KEY) !== null
  } catch {
    return false
  }
}

function todayCount(questions: readonly Question[]): number {
  const poolSet = new Set(readActivePool(questions).map((q) => q.id))
  const now = new Date()
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`
  const seen = new Set<number>()
  for (const ev of readDb().log) {
    if (!poolSet.has(ev.q)) continue
    const d = new Date(ev.t)
    if (`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` === todayKey) seen.add(ev.q)
  }
  return seen.size
}

function stageLabel(n: number): string {
  if (n >= 100) return '100+ SERIALIZABLE'
  if (n >= 75) return 'I/O al límite'
  if (n >= 50) return 'Sobrecarga'
  if (n >= 30) return 'Meta'
  return 'Normal'
}

const pickWrongChoice = (q: Question): number => (q.answer + 1) % q.options.length

let isInternalDispatch = false

function dispatchDbStorage(): void {
  isInternalDispatch = true
  try {
    window.dispatchEvent(new StorageEvent('storage', { key: DB_KEY }))
  } finally {
    isInternalDispatch = false
  }
}

function makeDailyDb(
  questions: readonly Question[],
  count: number,
  accuracyPct: number
): DevDbState {
  const pool = readActivePool(questions)
  const target = Math.max(0, Math.min(count, pool.length))
  const hitsTarget = Math.round((target * accuracyPct) / 100)
  const runId = makeId()
  const baseTime = Date.now() - Math.max(1, target) * 1000
  const log: Attempt[] = []
  for (let i = 0; i < target; i++) {
    const q = pool[i]
    if (!q) continue
    const isHit =
      Math.floor(((i + 1) * hitsTarget) / target) > Math.floor((i * hitsTarget) / target)
    log.push({
      id: `${runId}-${q.id}`,
      q: q.id,
      v: isHit ? q.answer : pickWrongChoice(q),
      t: baseTime + i * 1000,
      run: runId,
      exam: false
    })
  }
  return { log, pins: {}, run: null, last: null, plan: null }
}

function makeRecapDb(
  questions: readonly Question[],
  total: number,
  hits: number,
  exam = false
): DevDbState {
  const pool = readActivePool(questions)
  const chosen = pool.slice(0, Math.min(total, pool.length))
  const runId = makeId()
  const now = Date.now()
  const answers = chosen.map((q, i) => (i < hits ? q.answer : pickWrongChoice(q)))
  const db = readDb()
  const newEvents: Attempt[] = chosen.map((q, i) => ({
    id: `${runId}-${q.id}`,
    q: q.id,
    v: answers[i] ?? -1,
    t: now - (chosen.length - i) * 500,
    run: runId,
    exam
  }))
  const last: QuizRun = {
    id: runId,
    list: chosen.map((q) => q.id),
    i: Math.max(0, chosen.length - 1),
    label: exam ? 'Simulacro' : 'Tanda rápida',
    exam,
    answers,
    started: now - chosen.length * 1000
  }
  return {
    log: [...db.log, ...newEvents],
    pins: db.pins,
    run: null,
    last,
    plan: db.plan
  }
}

function makePausedDb(questions: readonly Question[]): DevDbState {
  const pool = readActivePool(questions)
  const chosen = pool.slice(0, 5)
  const first = chosen[0]
  if (!first) return readDb()
  const runId = makeId()
  const now = Date.now()
  const answers = [first.answer]
  const db = readDb()
  return {
    log: [
      ...db.log,
      {
        id: `${runId}-${first.id}`,
        q: first.id,
        v: first.answer,
        t: now - 1500,
        run: runId,
        exam: false
      }
    ],
    pins: db.pins,
    run: {
      id: runId,
      list: chosen.map((q) => q.id),
      i: 1,
      label: 'Tanda rápida',
      exam: false,
      answers,
      started: now - 5000
    },
    last: db.last,
    plan: db.plan
  }
}

function makeRichReviewDb(questions: readonly Question[]): DevDbState {
  const pool = readActivePool(questions)
  const now = Date.now()
  const dayMs = 86400000
  const log: Attempt[] = []
  const pins: Record<string, PinEntry> = {}
  const dueRun = makeId()
  for (let i = 0; i < Math.min(20, pool.length); i++) {
    const q = pool[i]
    if (!q) continue
    const ok = i % 3 !== 0
    log.push({
      id: `${dueRun}-${q.id}`,
      q: q.id,
      v: ok ? q.answer : pickWrongChoice(q),
      t: now - 2 * dayMs + i * 1000,
      run: dueRun,
      exam: false
    })
    if (i < 5) pins[String(q.id)] = { on: true, t: now - dayMs + i * 100 }
  }
  const scores = [7, 8, 9, 8, 10]
  for (let e = 0; e < scores.length; e++) {
    const score = scores[e] ?? 0
    const examId = makeId() + e
    const offset = (scores.length - e) * 3600 * 1000
    for (let i = 0; i < 10; i++) {
      const q = pool[(e * 10 + i) % pool.length]
      if (!q) continue
      const ok = i < score
      log.push({
        id: `${examId}-${q.id}`,
        q: q.id,
        v: ok ? q.answer : pickWrongChoice(q),
        t: now - offset + i * 1000,
        run: examId,
        exam: true
      })
    }
  }
  return { log, pins, run: null, last: null, plan: null }
}

function starPath(cx: number, cy: number, r: number): string {
  const k = +(r * 0.31).toFixed(1)
  return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`
}

function buildLegendSvg(variant: LegendMode): string | null {
  const primaryBack = 'M136 74A64 22 0 0 0 8 74'
  const primaryFront = 'M8 74A64 22 0 0 0 136 74'
  const counterBack = 'M134 68A62 19 0 0 0 10 68'
  const counterFront = 'M10 68A62 19 0 0 0 134 68'
  const eqBack = 'M137 69A65 14 0 0 0 7 69'
  const eqFront = 'M7 69A65 14 0 0 0 137 69'

  if (variant === 'orbits') {
    const palette = ['#b4263b', '#cc3b3a', '#e35538', '#f57338', '#ff963f', '#ffbc4d']
    const levels = palette
      .map((c, i) => {
        const y = 92 - i * 12
        const topFill = i === 5 ? '#ffe07d' : c
        return `<g transform="translate(0 ${y})"><path d="M34 0v9a38 11.5 0 0 0 76 0V0" fill="${c}" stroke="#142746" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="72" cy="0" rx="38" ry="11.5" fill="${topFill}" stroke="#142746" stroke-width="1.5"/><circle cx="95.5" cy="13.2" r="1.9" fill="#142746"/><circle class="stack-led" cx="102.2" cy="10.8" r="1.9" fill="#fff4cc"/></g>`
      })
      .join('')
    const orbitBack =
      `<g transform="rotate(-4 72 69)"><path d="${eqBack}" fill="none" stroke="#fff0b3" stroke-width="1.6" stroke-dasharray="6 5" opacity="0.52"/></g>` +
      `<g transform="rotate(24 72 68)"><path d="${counterBack}" fill="none" stroke="#e04f39" stroke-width="2.5" stroke-linecap="round" opacity="0.52"/></g>` +
      `<g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ff963f" stroke-width="2.6" stroke-linecap="round" opacity="0.52"/></g>`
    const orbitFront =
      `<g transform="rotate(-4 72 69)"><path d="${eqFront}" fill="none" stroke="#0e1d35" stroke-width="3.4" stroke-dasharray="6 5" opacity="0.38"/><path class="stack-eq-flow" d="${eqFront}" fill="none" stroke="#fff4cc" stroke-width="1.7" stroke-dasharray="6 5"/><circle class="stack-node" cx="126" cy="76.8" r="3.4" fill="#fff4cc" stroke="#142746" stroke-width="1"/></g>` +
      `<g transform="rotate(24 72 68)"><path d="${counterFront}" fill="none" stroke="#0e1d35" stroke-width="5" stroke-linecap="round" opacity="0.42"/><path d="${counterFront}" fill="none" stroke="#e04f39" stroke-width="3.4" stroke-linecap="round"/><path d="${counterFront}" fill="none" stroke="#ffe38a" stroke-width="1.6" stroke-linecap="round"/><path class="stack-flow-rev" d="${counterFront}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="14 130"/><circle class="stack-node" cx="32" cy="82.5" r="4" fill="#ffe38a" stroke="#142746" stroke-width="1.1"/></g>` +
      `<g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="5.4" stroke-linecap="round" opacity="0.44"/><path d="${primaryFront}" fill="none" stroke="#e04f39" stroke-width="3.6" stroke-linecap="round"/><path d="${primaryFront}" fill="none" stroke="#fff8de" stroke-width="1.8" stroke-linecap="round"/><path class="stack-flow" d="${primaryFront}" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="18 140"/><circle class="stack-node" cx="116" cy="90" r="4.6" fill="#fff0a6" stroke="#142746" stroke-width="1.1"/><circle class="stack-node" cx="28" cy="90" r="3.5" fill="#ff963f" stroke="#142746" stroke-width="1"/></g>`
    const stars =
      `<path class="stack-spark" d="${starPath(122, 16, 9.2)}" fill="#ffe066"/>` +
      `<path class="stack-spark" d="${starPath(21, 22, 5.6)}" fill="#ff963f"/>` +
      `<path class="stack-spark" d="${starPath(15, 70, 5.2)}" fill="#fff4cc"/>`
    return `<svg class="stack stack--legend" data-dev-legend="orbits" aria-hidden="true" viewBox="0 0 144 124">${orbitBack}${levels}${orbitFront}${stars}</svg>`
  }

  if (variant === 'vortex') {
    const palette = ['#8f1832', '#b92639', '#dc4134', '#f46734', '#ff903a', '#ffb845']
    const levels = palette
      .map((c, i) => {
        const y = 92 - i * 12
        const topFill = i === 5 ? '#ffd257' : c
        const core =
          i === 5
            ? '<ellipse class="stack-ripple" cx="72" cy="0" rx="21" ry="5.8" fill="none" stroke="#fff2b3" stroke-width="1.5" opacity="0.88"/>'
            : ''
        return `<g transform="translate(0 ${y})"><path d="M34 0v9a38 11.5 0 0 0 76 0V0" fill="${c}" stroke="#142746" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="72" cy="0" rx="38" ry="11.5" fill="${topFill}" stroke="#142746" stroke-width="1.5"/>${core}<circle class="stack-led" cx="95.5" cy="13.2" r="1.9" fill="#ffe885"/><circle class="stack-led" cx="102.2" cy="10.8" r="1.9" fill="#fff4b8"/></g>`
      })
      .join('')
    const eqBackZero = 'M136 62A64 13 0 0 0 8 62'
    const eqFrontZero = 'M8 62A64 13 0 0 0 136 62'
    const xBack = 'M135 66A63 22 0 0 0 9 66'
    const xFront = 'M9 66A63 22 0 0 0 135 66'
    const orbitBack =
      `<ellipse class="stack-outer-flow" cx="72" cy="64" rx="66" ry="44" fill="none" stroke="#ff963f" stroke-width="1.35" stroke-dasharray="4 7" opacity="0.52"/>` +
      `<path d="${eqBackZero}" fill="none" stroke="#ffd257" stroke-width="1.8" stroke-dasharray="6 5" opacity="0.56"/>` +
      `<g transform="rotate(30 72 66)"><path d="${xBack}" fill="none" stroke="#dc3d34" stroke-width="2.6" stroke-linecap="round" opacity="0.54"/></g>` +
      `<g transform="rotate(-30 72 66)"><path d="${xBack}" fill="none" stroke="#ff903a" stroke-width="2.6" stroke-linecap="round" opacity="0.54"/></g>`
    const orbitFront =
      `<path d="${eqFrontZero}" fill="none" stroke="#0e1d35" stroke-width="3.6" stroke-dasharray="6 5" opacity="0.4"/>` +
      `<path class="stack-eq-flow" d="${eqFrontZero}" fill="none" stroke="#ffe885" stroke-width="1.8" stroke-dasharray="6 5"/>` +
      `<g transform="rotate(30 72 66)"><path d="${xFront}" fill="none" stroke="#0e1d35" stroke-width="5" stroke-linecap="round" opacity="0.42"/><path d="${xFront}" fill="none" stroke="#dc3d34" stroke-width="3.4" stroke-linecap="round"/><path d="${xFront}" fill="none" stroke="#ffd257" stroke-width="1.6" stroke-linecap="round"/><path class="stack-flow-rev" d="${xFront}" fill="none" stroke="#fff4cc" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="15 130"/><circle class="stack-node" cx="24" cy="79.5" r="4.1" fill="#ffd257" stroke="#142746" stroke-width="1.1"/></g>` +
      `<g transform="rotate(-30 72 66)"><path d="${xFront}" fill="none" stroke="#0e1d35" stroke-width="5.2" stroke-linecap="round" opacity="0.44"/><path d="${xFront}" fill="none" stroke="#f46734" stroke-width="3.6" stroke-linecap="round"/><path d="${xFront}" fill="none" stroke="#ffe885" stroke-width="1.7" stroke-linecap="round"/><path class="stack-flow" d="${xFront}" fill="none" stroke="#fff8de" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="18 140"/><circle class="stack-node" cx="120" cy="79.5" r="4.4" fill="#ffe885" stroke="#142746" stroke-width="1.1"/></g>` +
      `<circle class="stack-node" cx="72" cy="75" r="3.6" fill="#fff4b8" stroke="#142746" stroke-width="1.1"/>`
    const stars =
      `<path class="stack-spark" d="${starPath(122, 16, 9.2)}" fill="#ffe066"/>` +
      `<path class="stack-spark" d="${starPath(20, 18, 5.8)}" fill="#ff963f"/>` +
      `<path class="stack-spark" d="${starPath(16, 96, 4.8)}" fill="#fff4cc"/>` +
      `<path class="stack-spark" d="${starPath(127, 98, 4.8)}" fill="#ffb845"/>`
    return `<svg class="stack stack--legend" data-dev-legend="vortex" aria-hidden="true" viewBox="0 0 144 124">${orbitBack}${levels}${orbitFront}${stars}</svg>`
  }

  if (variant === 'ember') {
    const palette = ['#7a1026', '#9e1b30', '#c62e2f', '#e24b2c', '#f56d32', '#ff9138']
    const levels = palette
      .map((c, i) => {
        const y = 92 - i * 12
        const topFill = i === 5 ? '#ffbc47' : c
        const core =
          i === 5
            ? '<ellipse class="stack-ripple" cx="72" cy="0" rx="23" ry="6.2" fill="none" stroke="#ffe885" stroke-width="1.7" opacity="0.92"/>'
            : ''
        return `<g transform="translate(0 ${y})"><path d="M34 0v9a38 11.5 0 0 0 76 0V0" fill="${c}" stroke="#2d0c18" stroke-width="1.55" stroke-linejoin="round"/><ellipse cx="72" cy="0" rx="38" ry="11.5" fill="${topFill}" stroke="#2d0c18" stroke-width="1.55"/>${core}<circle class="stack-led" cx="95.5" cy="13.2" r="2" fill="#ffd257"/><circle class="stack-led" cx="102.2" cy="10.8" r="2" fill="#fff4b8"/></g>`
      })
      .join('')
    const orbitBack =
      `<g transform="rotate(-28 72 74)"><ellipse class="stack-outer-flow" cx="72" cy="74" rx="68" ry="24.5" fill="none" stroke="#ffd257" stroke-width="1.4" stroke-dasharray="5 6" opacity="0.62"/></g>` +
      `<g transform="rotate(-4 72 69)"><path d="${eqBack}" fill="none" stroke="#ffbc47" stroke-width="1.7" stroke-dasharray="6 5" opacity="0.58"/></g>` +
      `<g transform="rotate(24 72 68)"><path d="${counterBack}" fill="none" stroke="#e24b2c" stroke-width="2.7" stroke-linecap="round" opacity="0.58"/></g>` +
      `<g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ff9138" stroke-width="2.9" stroke-linecap="round" opacity="0.6"/></g>`
    const orbitFront =
      `<g transform="rotate(-4 72 69)"><path d="${eqFront}" fill="none" stroke="#2d0c18" stroke-width="3.6" stroke-dasharray="6 5" opacity="0.46"/><path class="stack-eq-flow" d="${eqFront}" fill="none" stroke="#ffe885" stroke-width="1.9" stroke-dasharray="6 5"/><circle class="stack-node" cx="126" cy="76.8" r="3.4" fill="#ffd257" stroke="#2d0c18" stroke-width="1.1"/></g>` +
      `<g transform="rotate(24 72 68)"><path d="${counterFront}" fill="none" stroke="#2d0c18" stroke-width="5.2" stroke-linecap="round" opacity="0.5"/><path d="${counterFront}" fill="none" stroke="#e24b2c" stroke-width="3.6" stroke-linecap="round"/><path d="${counterFront}" fill="none" stroke="#ffd257" stroke-width="1.7" stroke-linecap="round"/><path class="stack-flow-rev" d="${counterFront}" fill="none" stroke="#fff4cc" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="15 130"/><circle class="stack-node" cx="32" cy="82.5" r="4.2" fill="#ffd257" stroke="#2d0c18" stroke-width="1.1"/></g>` +
      `<g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#2d0c18" stroke-width="5.6" stroke-linecap="round" opacity="0.52"/><path d="${primaryFront}" fill="none" stroke="#f56d32" stroke-width="3.9" stroke-linecap="round"/><path d="${primaryFront}" fill="none" stroke="#ffe885" stroke-width="1.9" stroke-linecap="round"/><path class="stack-flow" d="${primaryFront}" fill="none" stroke="#fff8de" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="19 140"/><circle class="stack-node" cx="116" cy="90" r="4.8" fill="#ffe885" stroke="#2d0c18" stroke-width="1.1"/><circle class="stack-node" cx="28" cy="90" r="3.7" fill="#ff9138" stroke="#2d0c18" stroke-width="1"/></g>`
    const stars =
      `<path class="stack-spark" d="${starPath(122, 16, 9.2)}" fill="#ffe885"/>` +
      `<path class="stack-spark" d="${starPath(20, 20, 5.8)}" fill="#ff9138"/>` +
      `<path class="stack-spark" d="${starPath(14, 68, 5.2)}" fill="#ffd257"/>` +
      `<path class="stack-spark" d="${starPath(128, 90, 4.4)}" fill="#ffbc47"/>` +
      `<circle class="dev-ember-dot" cx="56" cy="14" r="2.2" fill="#ff9138"/>` +
      `<circle class="dev-ember-dot" cx="88" cy="10" r="1.9" fill="#ffd257"/>`
    return `<svg class="stack stack--legend" data-dev-legend="ember" aria-hidden="true" viewBox="0 0 144 124">${orbitBack}${levels}${orbitFront}${stars}</svg>`
  }

  return null
}

function makeFullProgressDb(questions: readonly Question[]): DevDbState {
  const pool = readActivePool(questions)
  const now = Date.now()
  const dayMs = 86400000
  const todayStart = new Date(
    new Date(now).getFullYear(),
    new Date(now).getMonth(),
    new Date(now).getDate()
  ).getTime()
  const safeToday = (msAgo: number): number => Math.max(todayStart + 1000, now - msAgo)
  const log: Attempt[] = []
  const offsets = [18 * dayMs, 10 * dayMs, 2 * dayMs]
  for (const offset of offsets) {
    const runId = makeId()
    const base = now - offset
    for (let i = 0; i < pool.length; i++) {
      const q = pool[i]
      if (!q) continue
      log.push({
        id: `${runId}-${q.id}`,
        q: q.id,
        v: q.answer,
        t: base + i * 100,
        run: runId,
        exam: false
      })
    }
  }
  const exam1 = makeId()
  const e1Base = safeToday(20 * 60 * 1000)
  for (let i = 0; i < Math.min(10, pool.length); i++) {
    const q = pool[i]
    if (!q) continue
    log.push({
      id: `${exam1}-${q.id}`,
      q: q.id,
      v: q.answer,
      t: e1Base + i * 100,
      run: exam1,
      exam: true
    })
  }
  const exam2 = makeId()
  const e2Base = safeToday(10 * 60 * 1000)
  for (let i = 10; i < Math.min(20, pool.length); i++) {
    const q = pool[i]
    if (!q) continue
    log.push({
      id: `${exam2}-${q.id}`,
      q: q.id,
      v: q.answer,
      t: e2Base + i * 100,
      run: exam2,
      exam: true
    })
  }
  const todayRun = makeId()
  const tBase = safeToday(5 * 60 * 1000)
  for (let i = 20; i < Math.min(30, pool.length); i++) {
    const q = pool[i]
    if (!q) continue
    log.push({
      id: `${todayRun}-${q.id}`,
      q: q.id,
      v: q.answer,
      t: tBase + i * 100,
      run: todayRun,
      exam: false
    })
  }
  log.sort((a, b) => a.t - b.t)
  return { log, pins: {}, run: null, last: null, plan: null }
}

export function mountDevTools(questions: readonly Question[]): void {
  if (document.querySelector('.dev-fab')) return
  const pool = readActivePool(questions)
  const maxSlider = Math.min(130, pool.length)
  let acc = 88
  try {
    const savedAcc = Number(sessionStorage.getItem(ACC_KEY))
    if (Number.isFinite(savedAcc) && savedAcc >= 0 && savedAcc <= 100) acc = savedAcc
  } catch {
    /* ignore */
  }
  let open = false
  try {
    open = sessionStorage.getItem(OPEN_KEY) === '1'
  } catch {
    /* ignore */
  }
  let legendMode: LegendMode = 'turbo'
  try {
    const savedLegend = sessionStorage.getItem(LEGEND_KEY)
    if (isLegendMode(savedLegend)) legendMode = savedLegend
  } catch {
    /* ignore */
  }

  const fab = document.createElement('button')
  fab.type = 'button'
  fab.className = 'dev-fab'
  fab.setAttribute('aria-label', 'Herramientas de desarrollador')
  fab.setAttribute('title', 'Herramientas de desarrollador (rama local dev-tools)')
  fab.setAttribute('aria-expanded', String(open))
  fab.innerHTML = wrenchSvg

  const panel = document.createElement('aside')
  panel.className = 'dev-panel'
  panel.setAttribute('aria-label', 'Panel de desarrollador')
  panel.hidden = !open

  const current = todayCount(questions)
  panel.innerHTML = `
    <div class="dev-head">
      <div>
        <b>Dev Tools</b>
        <small>Solo rama local dev-tools</small>
      </div>
      <button type="button" class="dev-close" data-dev="close" aria-label="Cerrar panel">${closeSvg}</button>
    </div>

    <div class="dev-section">
      <div class="dev-row">
        <label for="dev-count">Preguntas de hoy</label>
        <span class="dev-stat" id="dev-count-out">${current} · ${stageLabel(current)}</span>
      </div>
      <input id="dev-count" type="range" min="0" max="${maxSlider}" step="1" value="${Math.min(current, maxSlider)}">
      <div class="dev-chips">
        ${PRESETS.filter((n) => n <= maxSlider)
          .map((n) => `<button type="button" data-dev="preset:${n}">${n}</button>`)
          .join('')}
      </div>
      <div class="dev-row dev-row-sub">
        <label for="dev-acc">Porcentaje de acierto</label>
        <span class="dev-stat" id="dev-acc-out">${acc}%</span>
      </div>
      <input id="dev-acc" type="range" min="0" max="100" step="1" value="${acc}">
    </div>

    <div class="dev-section">
      <span class="dev-lbl">Simular fin de tanda</span>
      <div class="dev-grid">
        <button type="button" data-dev="recap:5:5:0">5/5</button>
        <button type="button" data-dev="recap:5:4:0">4/5</button>
        <button type="button" data-dev="recap:5:2:0">2/5</button>
        <button type="button" data-dev="recap:15:12:1">Sim 12/15</button>
      </div>
    </div>

    <div class="dev-section">
      <span class="dev-lbl">Propuesta 100+</span>
      <div class="dev-seg" role="group" aria-label="Propuesta de ilustración 100+">
        <button type="button" data-dev="legend:turbo" aria-pressed="${legendMode === 'turbo'}" class="${legendMode === 'turbo' ? 'on' : ''}">Turbo</button>
        <button type="button" data-dev="legend:vortex" aria-pressed="${legendMode === 'vortex'}" class="${legendMode === 'vortex' ? 'on' : ''}">Vórtice</button>
        <button type="button" data-dev="legend:ember" aria-pressed="${legendMode === 'ember'}" class="${legendMode === 'ember' ? 'on' : ''}">Brasa</button>
        <button type="button" data-dev="legend:orbits" aria-pressed="${legendMode === 'orbits'}" class="${legendMode === 'orbits' ? 'on' : ''}">Órbitas</button>
      </div>
    </div>

    <div class="dev-section">
      <span class="dev-lbl">Estados rápidos</span>
      <div class="dev-grid">
        <button type="button" data-dev="empty">Vacío (0)</button>
        <button type="button" data-dev="paused">En pausa</button>
        <button type="button" data-dev="rich">Repaso lleno</button>
        <button type="button" data-dev="almost">Casi pleno</button>
        <button type="button" data-dev="full">Progreso 100%</button>
        <button type="button" data-dev="easter">Modal 100+</button>
        <button type="button" data-dev="quiz">Ver Quiz</button>
        <button type="button" data-dev="pre100">Test 99→100</button>
      </div>
    </div>

    <div class="dev-foot">
      <button type="button" class="dev-restore" data-dev="restore" ${hasBackup() ? '' : 'disabled'}>Restaurar mis datos</button>
      <button type="button" class="dev-clear" data-dev="clear">Limpiar todo</button>
    </div>
  `

  const countInput = panel.querySelector<HTMLInputElement>('#dev-count')!
  const countOut = panel.querySelector<HTMLElement>('#dev-count-out')!
  const accInput = panel.querySelector<HTMLInputElement>('#dev-acc')!
  const accOut = panel.querySelector<HTMLElement>('#dev-acc-out')!
  const restoreBtn = panel.querySelector<HTMLButtonElement>('[data-dev="restore"]')!
  const presetButtons = [
    ...panel.querySelectorAll<HTMLButtonElement>('button[data-dev^="preset:"]')
  ]
  const legendButtons = [
    ...panel.querySelectorAll<HTMLButtonElement>('button[data-dev^="legend:"]')
  ]

  let patchingLegend = false
  function applyLegendOverride(): void {
    if (patchingLegend || legendMode === 'turbo') return
    const markup = buildLegendSvg(legendMode)
    if (!markup) return
    patchingLegend = true
    try {
      for (const el of document.querySelectorAll<SVGElement>('svg.stack--legend')) {
        if (el.dataset.devLegend === legendMode) continue
        const tpl = document.createElement('template')
        tpl.innerHTML = markup
        const next = tpl.content.firstElementChild
        if (next) el.replaceWith(next)
      }
    } finally {
      patchingLegend = false
    }
  }

  function syncLegendButtons(): void {
    for (const btn of legendButtons) {
      const mode = btn.dataset.dev?.split(':')[1]
      const on = mode === legendMode
      btn.classList.toggle('on', on)
      btn.setAttribute('aria-pressed', String(on))
    }
  }

  const legendObserver = new MutationObserver(() => {
    if (!patchingLegend && legendMode !== 'turbo') applyLegendOverride()
  })
  legendObserver.observe(document.body, { childList: true, subtree: true })

  function syncControls(): void {
    const activeMax = Math.min(130, readActivePool(questions).length)
    const nowCount = todayCount(questions)
    countInput.max = String(activeMax)
    countInput.value = String(Math.min(nowCount, activeMax))
    countOut.textContent = `${nowCount} · ${stageLabel(nowCount)}`
    accInput.value = String(acc)
    accOut.textContent = `${acc}%`
    for (const btn of presetButtons) {
      const val = Number(btn.dataset.dev?.split(':')[1])
      btn.disabled = val > activeMax
    }
    restoreBtn.disabled = !hasBackup()
  }

  function applyDbLive(nextDb: DevDbState, targetHash = '', syncUi = true): void {
    backupOnce()
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(nextDb))
    } catch {
      /* ignore */
    }
    dispatchDbStorage()
    if (targetHash && location.hash !== targetHash) {
      location.hash = targetHash
    }
    if (syncUi) syncControls()
  }

  let rafId = 0
  let pendingDaily: { n: number; a: number } | null = null

  function flushDailyLive(): void {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    if (!pendingDaily) return
    const { n, a } = pendingDaily
    pendingDaily = null
    const leaveSpecial = location.hash === '#resultado' || Boolean(document.querySelector('.quiz'))
    applyDbLive(makeDailyDb(questions, n, a), leaveSpecial ? '#hoy' : '', false)
    restoreBtn.disabled = !hasBackup()
  }

  function scheduleDailyLive(n: number, a: number): void {
    pendingDaily = { n, a }
    if (rafId) return
    rafId = requestAnimationFrame(flushDailyLive)
  }

  function setOpen(next: boolean): void {
    open = next
    panel.hidden = !open
    fab.setAttribute('aria-expanded', String(open))
    if (open) syncControls()
    try {
      sessionStorage.setItem(OPEN_KEY, open ? '1' : '0')
    } catch {
      /* ignore */
    }
  }

  fab.addEventListener('click', () => setOpen(!open))

  for (const slider of [countInput, accInput]) {
    slider.addEventListener('pointerdown', () => {
      slider.focus({ preventScroll: true })
    })
  }

  countInput.addEventListener('input', () => {
    const n = Number(countInput.value)
    countOut.textContent = `${n} · ${stageLabel(n)}`
    scheduleDailyLive(n, acc)
  })
  countInput.addEventListener('change', () => {
    const n = Number(countInput.value)
    countOut.textContent = `${n} · ${stageLabel(n)}`
    pendingDaily = { n, a: acc }
    flushDailyLive()
  })

  accInput.addEventListener('input', () => {
    acc = Number(accInput.value)
    accOut.textContent = `${acc}%`
    try {
      sessionStorage.setItem(ACC_KEY, String(acc))
    } catch {
      /* ignore */
    }
    const activeCount = Number(countInput.value) || todayCount(questions)
    if (activeCount > 0) {
      countOut.textContent = `${activeCount} · ${stageLabel(activeCount)}`
      scheduleDailyLive(activeCount, acc)
    }
  })
  accInput.addEventListener('change', () => {
    acc = Number(accInput.value)
    accOut.textContent = `${acc}%`
    const activeCount = Number(countInput.value) || todayCount(questions)
    if (activeCount > 0) {
      pendingDaily = { n: activeCount, a: acc }
      flushDailyLive()
    }
  })

  window.addEventListener('storage', (e: StorageEvent) => {
    if (isInternalDispatch) return
    if (e.key === null || e.key === DB_KEY || e.key === SCOPE_KEY) {
      syncControls()
    }
  })

  panel.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      setOpen(false)
      fab.focus()
    }
  })

  panel.addEventListener('click', (e: MouseEvent) => {
    const btn = e.target instanceof Element ? e.target.closest('button[data-dev]') : null
    if (!(btn instanceof HTMLButtonElement) || btn.disabled) return
    const parts = (btn.dataset.dev ?? '').split(':')
    const cmd = parts[0]
    if (cmd === 'close') {
      setOpen(false)
      return
    }
    if (cmd === 'preset') {
      const n = Number(parts[1])
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      pendingDaily = null
      applyDbLive(makeDailyDb(questions, n, acc), '#hoy')
      return
    }
    if (cmd === 'recap') {
      const total = Number(parts[1])
      const hits = Number(parts[2])
      const isExam = parts[3] === '1'
      applyDbLive(makeRecapDb(questions, total, hits, isExam), '#resultado')
      return
    }
    if (cmd === 'empty') {
      applyDbLive({ log: [], pins: {}, run: null, last: null, plan: null }, '#hoy')
      return
    }
    if (cmd === 'paused') {
      applyDbLive(makePausedDb(questions), '#repaso/fallos')
      return
    }
    if (cmd === 'rich') {
      applyDbLive(makeRichReviewDb(questions), '#progreso')
      return
    }
    if (cmd === 'almost') {
      applyDbLive(makeDailyDb(questions, Math.max(0, questions.length - 1), 92), '#progreso')
      return
    }
    if (cmd === 'legend') {
      const next = parts[1]
      if (!isLegendMode(next)) return
      legendMode = next
      try {
        sessionStorage.setItem(LEGEND_KEY, next)
      } catch {
        /* ignore */
      }
      syncLegendButtons()
      const ensure105 = todayCount(questions) < 100
      if (next === 'turbo') {
        if (ensure105) {
          applyDbLive(
            makeDailyDb(questions, Math.min(105, readActivePool(questions).length), acc),
            '#hoy'
          )
        } else {
          dispatchDbStorage()
          const openEaster = document.querySelector('.easter-dialog[open]')
          if (
            openEaster instanceof HTMLDialogElement &&
            openEaster.querySelector('svg.stack--legend')
          ) {
            openEaster.close()
            requestAnimationFrame(() => document.querySelector<HTMLElement>('.stack-btn')?.click())
          }
        }
        return
      }
      if (ensure105) {
        applyDbLive(
          makeDailyDb(questions, Math.min(105, readActivePool(questions).length), acc),
          '#hoy'
        )
      }
      applyLegendOverride()
      return
    }
    if (cmd === 'full') {
      applyDbLive(makeFullProgressDb(questions), '#progreso')
      return
    }
    if (cmd === 'easter') {
      const target = Math.min(105, readActivePool(questions).length)
      applyDbLive(makeDailyDb(questions, target, acc), '#hoy')
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('.stack-btn')?.click()
      })
      return
    }
    if (cmd === 'quiz') {
      applyDbLive(makePausedDb(questions), '#hoy')
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.querySelector<HTMLElement>('[data-a="resume"]')?.click()
        })
      })
      return
    }
    if (cmd === 'pre100') {
      try {
        localStorage.removeItem(EASTER_DAY_KEY)
      } catch {
        /* ignore */
      }
      const target = Math.min(99, readActivePool(questions).length)
      applyDbLive(makeDailyDb(questions, target, acc), '#hoy')
      return
    }
    if (cmd === 'restore') {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      pendingDaily = null
      try {
        const saved = localStorage.getItem(BACKUP_KEY)
        if (saved === '__EMPTY__') localStorage.removeItem(DB_KEY)
        else if (saved !== null) localStorage.setItem(DB_KEY, saved)
        localStorage.removeItem(BACKUP_KEY)
      } catch {
        /* ignore */
      }
      dispatchDbStorage()
      syncControls()
      return
    }
    if (cmd === 'clear') {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      pendingDaily = null
      try {
        localStorage.removeItem(DB_KEY)
        localStorage.removeItem(BACKUP_KEY)
        localStorage.removeItem(EASTER_DAY_KEY)
      } catch {
        /* ignore */
      }
      dispatchDbStorage()
      if (location.hash !== '#hoy') location.hash = '#hoy'
      syncControls()
    }
  })

  syncControls()
  syncLegendButtons()
  document.body.append(fab, panel)
  applyLegendOverride()
}

async function bootDevTools(): Promise<void> {
  try {
    const res = await fetch(new URL('../data/questions.json', import.meta.url))
    if (!res.ok) return
    const questions: unknown = await res.json()
    if (Array.isArray(questions) && questions.length) {
      mountDevTools(questions as Question[])
    }
  } catch (err: unknown) {
    console.warn('Dev Tools no pudo cargar el banco de preguntas', err)
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void bootDevTools(), { once: true })
  } else {
    void bootDevTools()
  }
}
