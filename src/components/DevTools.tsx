import { useEffect, useRef, useState } from 'react'
import { DB_KEY } from '../state/storage.ts'
import type { Attempt, PinEntry, Question, QuizRun, StoredDb, ViewName } from '../types.ts'
import { Icon, WrenchIcon } from './Icons.tsx'

const BACKUP_KEY = 'tandas.devtools.backup'
const OPEN_KEY = 'tandas.devtools.open'
const ACC_KEY = 'tandas.devtools.acc'

const PRESETS = [0, 15, 29, 30, 45] as const

const makeId = (): string =>
  'dev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const pickWrongChoice = (q: Question): number => (q.answer + 1) % q.options.length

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

function makeDailyDb(pool: readonly Question[], count: number, accuracyPct: number): StoredDb {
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
  return { log, pins: {}, run: null }
}

function makeRecapDb(
  pool: readonly Question[],
  db: StoredDb,
  total: number,
  hits: number,
  exam = false
): StoredDb {
  const chosen = pool.slice(0, Math.min(total, pool.length))
  const runId = makeId()
  const now = Date.now()
  const answers = chosen.map((q, i) => (i < hits ? q.answer : pickWrongChoice(q)))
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

function makePausedDb(pool: readonly Question[], db: StoredDb): StoredDb {
  const chosen = pool.slice(0, 5)
  const first = chosen[0]
  if (!first) return db
  const runId = makeId()
  const now = Date.now()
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
      answers: [first.answer],
      started: now - 5000
    },
    last: db.last,
    plan: db.plan
  }
}

function makeRichReviewDb(pool: readonly Question[]): StoredDb {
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
      log.push({
        id: `${examId}-${q.id}`,
        q: q.id,
        v: i < score ? q.answer : pickWrongChoice(q),
        t: now - offset + i * 1000,
        run: examId,
        exam: true
      })
    }
  }
  return { log, pins, run: null }
}

function makeFullProgressDb(pool: readonly Question[]): StoredDb {
  const now = Date.now()
  const dayMs = 86400000
  const todayStart = new Date(
    new Date(now).getFullYear(),
    new Date(now).getMonth(),
    new Date(now).getDate()
  ).getTime()
  const safeToday = (msAgo: number): number => Math.max(todayStart + 1000, now - msAgo)
  const log: Attempt[] = []
  for (const offset of [18 * dayMs, 10 * dayMs, 2 * dayMs]) {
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
  const batches: ReadonlyArray<readonly [number, number, number, boolean]> = [
    [0, 10, 20 * 60 * 1000, true],
    [10, 20, 10 * 60 * 1000, true],
    [20, 30, 5 * 60 * 1000, false]
  ]
  for (const [start, end, msAgo, exam] of batches) {
    const runId = makeId()
    const base = safeToday(msAgo)
    for (let i = start; i < Math.min(end, pool.length); i++) {
      const q = pool[i]
      if (!q) continue
      log.push({
        id: `${runId}-${q.id}`,
        q: q.id,
        v: q.answer,
        t: base + i * 100,
        run: runId,
        exam
      })
    }
  }
  log.sort((a, b) => a.t - b.t)
  return { log, pins: {}, run: null }
}

export function DevTools({
  allQuestions,
  activePool,
  db,
  dailyCount,
  onApplyDb
}: {
  allQuestions: readonly Question[]
  activePool: readonly Question[]
  db: StoredDb
  dailyCount: number
  onApplyDb: (nextDb: StoredDb, targetView?: ViewName) => void
}) {
  const maxSlider = Math.min(130, activePool.length)
  const [open, setOpen] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(OPEN_KEY) === '1'
    } catch {
      return false
    }
  })
  const [acc, setAcc] = useState<number>(() => {
    try {
      const saved = Number(sessionStorage.getItem(ACC_KEY))
      if (Number.isFinite(saved) && saved >= 0 && saved <= 100) return saved
    } catch {
      /* ignore */
    }
    return 88
  })
  const [backupExists, setBackupExists] = useState<boolean>(hasBackup)
  const fabRef = useRef<HTMLButtonElement>(null)
  const rafRef = useRef<number>(0)
  const pendingRef = useRef<{ n: number; a: number } | null>(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(OPEN_KEY, open ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [open])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  function applyWithBackup(nextDb: StoredDb, targetView?: ViewName): void {
    backupOnce()
    setBackupExists(hasBackup())
    onApplyDb(nextDb, targetView)
  }

  function flushDaily(): void {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    const pending = pendingRef.current
    if (!pending) return
    pendingRef.current = null
    applyWithBackup(makeDailyDb(activePool, pending.n, pending.a))
  }

  function scheduleDaily(n: number, a: number): void {
    pendingRef.current = { n, a }
    if (rafRef.current) return
    rafRef.current = requestAnimationFrame(flushDaily)
  }

  function handleRestore(): void {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    pendingRef.current = null
    try {
      const saved = localStorage.getItem(BACKUP_KEY)
      if (saved === '__EMPTY__') {
        localStorage.removeItem(DB_KEY)
        localStorage.removeItem(BACKUP_KEY)
        setBackupExists(false)
        onApplyDb({ log: [], pins: {}, run: null }, 'home')
        return
      }
      if (saved !== null) {
        const parsed = JSON.parse(saved) as StoredDb
        localStorage.removeItem(BACKUP_KEY)
        setBackupExists(false)
        onApplyDb(parsed, 'home')
      }
    } catch {
      /* ignore */
    }
  }

  function handleClear(): void {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    pendingRef.current = null
    try {
      localStorage.removeItem(BACKUP_KEY)
    } catch {
      /* ignore */
    }
    setBackupExists(false)
    onApplyDb({ log: [], pins: {}, run: null }, 'home')
  }

  const devBtnCls =
    'min-h-9 px-2.5 py-1.5 text-[0.8rem] font-semibold rounded-[9px] border border-line bg-surface-2 text-ink hover:bg-surface-3 disabled:opacity-45'
  const devRangeCls = 'w-full h-7 my-0.5 accent-blue cursor-pointer bg-transparent'

  return (
    <>
      <button
        ref={fabRef}
        type="button"
        className={`dev-fab fixed right-3.5 bottom-[84px] z-50 w-[46px] h-[46px] min-h-[46px] p-0 rounded-full border-[1.5px] shadow-[0_8px_22px_rgba(12,20,34,0.18)] ${
          open
            ? 'bg-orange text-[#152139] border-[#d9693b] hover:bg-[#ffa87c]'
            : 'bg-ink text-white border-[#2b4468] dark:bg-[#233f69] dark:text-[#e8f1ff] dark:border-[#4f78bd] hover:bg-blue'
        }`}
        aria-label="Herramientas de desarrollador"
        title="Herramientas de desarrollador (TANDAS_DEV=1)"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <WrenchIcon />
      </button>

      {open && (
        <aside
          className="fixed right-3.5 bottom-[140px] z-50 w-[min(332px,calc(100vw-24px))] max-h-[calc(100dvh-170px)] overflow-y-auto [scrollbar-width:thin] rounded-2xl border border-line bg-surface dark:bg-[#121f32] dark:border-[#35475e] text-ink shadow-[0_18px_44px_rgba(6,24,50,0.22)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.4)] p-3.5 text-[0.875rem]"
          aria-label="Panel de desarrollador"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setOpen(false)
              fabRef.current?.focus()
            }
          }}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
            <div>
              <b className="block text-[0.96rem] font-bold">Dev Tools</b>
              <small className="text-[0.78rem] text-muted">
                Flag TANDAS_DEV=1 (eliminado en prod)
              </small>
            </div>
            <button
              type="button"
              className="min-h-9 w-9 p-0 rounded-[9px] border border-line bg-surface-2 text-ink hover:bg-surface-3"
              aria-label="Cerrar panel"
              onClick={() => setOpen(false)}
            >
              <Icon name="close" />
            </button>
          </div>

          <div className="py-3 border-b border-line">
            <div className="flex items-center justify-between text-[0.82rem] mb-1">
              <label htmlFor="dev-count" className="font-semibold">
                Preguntas de hoy
              </label>
              <span className="font-bold text-blue">
                {dailyCount} · {dailyCount >= 30 ? 'Meta' : 'Normal'}
              </span>
            </div>
            <input
              id="dev-count"
              type="range"
              className={devRangeCls}
              min={0}
              max={maxSlider}
              step={1}
              value={Math.min(dailyCount, maxSlider)}
              onChange={(e) => scheduleDaily(Number(e.target.value), acc)}
              onPointerUp={flushDaily}
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {PRESETS.filter((n) => n <= maxSlider).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={devBtnCls}
                  onClick={() => {
                    pendingRef.current = null
                    applyWithBackup(makeDailyDb(activePool, n, acc), 'home')
                  }}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[0.82rem] mt-3 mb-1">
              <label htmlFor="dev-acc" className="font-semibold">
                Porcentaje de acierto
              </label>
              <span className="font-bold text-blue">{acc}%</span>
            </div>
            <input
              id="dev-acc"
              type="range"
              className={devRangeCls}
              min={0}
              max={100}
              step={1}
              value={acc}
              onChange={(e) => {
                const nextAcc = Number(e.target.value)
                setAcc(nextAcc)
                try {
                  sessionStorage.setItem(ACC_KEY, String(nextAcc))
                } catch {
                  /* ignore */
                }
                if (dailyCount > 0) scheduleDaily(dailyCount, nextAcc)
              }}
              onPointerUp={() => {
                if (dailyCount > 0) flushDaily()
              }}
            />
          </div>

          <div className="py-3 border-b border-line">
            <span className="block text-[0.8rem] font-semibold text-muted mb-2">
              Simular fin de tanda
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makeRecapDb(activePool, db, 5, 5, false), 'result')}
              >
                5/5
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makeRecapDb(activePool, db, 5, 4, false), 'result')}
              >
                4/5
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makeRecapDb(activePool, db, 5, 2, false), 'result')}
              >
                2/5
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makeRecapDb(activePool, db, 15, 12, true), 'result')}
              >
                Sim 12/15
              </button>
            </div>
          </div>

          <div className="py-3 border-b border-line">
            <span className="block text-[0.8rem] font-semibold text-muted mb-2">
              Estados rápidos
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup({ log: [], pins: {}, run: null }, 'home')}
              >
                Vacío (0)
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makePausedDb(activePool, db), 'errors')}
              >
                En pausa
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makeRichReviewDb(activePool), 'stats')}
              >
                Repaso lleno
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() =>
                  applyWithBackup(
                    makeDailyDb(allQuestions, Math.max(0, allQuestions.length - 1), 92),
                    'stats'
                  )
                }
              >
                Casi pleno
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makeFullProgressDb(activePool), 'stats')}
              >
                Progreso 100%
              </button>
              <button
                type="button"
                className={devBtnCls}
                onClick={() => applyWithBackup(makePausedDb(activePool, db), 'quiz')}
              >
                Ver Quiz
              </button>
            </div>
          </div>

          <div className="flex gap-2 pt-3">
            <button
              type="button"
              className={`${devBtnCls} flex-1`}
              disabled={!backupExists}
              onClick={handleRestore}
            >
              Restaurar mis datos
            </button>
            <button
              type="button"
              className="min-h-9 px-2.5 py-1.5 text-[0.8rem] font-semibold rounded-[9px] border border-line bg-surface-2 text-red hover:bg-red-bg"
              onClick={handleClear}
            >
              Limpiar todo
            </button>
          </div>
        </aside>
      )}
    </>
  )
}
