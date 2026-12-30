import { TOPICS } from '../catalog/topics.ts'
import type {
  Attempt,
  PinEntry,
  Question,
  QuizPlan,
  QuizRun,
  SectionInfo,
  StoredDb
} from '../types.ts'

export const DB_KEY = 'tandas.dbd.2026.1'

export const validTime = (t: unknown): t is number =>
  typeof t === 'number' && Number.isSafeInteger(t) && t > 0 && t <= Date.now() + 86400000

export const validId = (s: unknown): s is string =>
  typeof s === 'string' && /^[a-z0-9]{5,32}$/.test(s)

export function validChoice(n: unknown, v: unknown, Q: Record<number, Question>): v is number {
  if (typeof n !== 'number' || !Number.isInteger(n)) return false
  const q = Q[n]
  return (
    Boolean(q) && typeof v === 'number' && Number.isInteger(v) && v >= -1 && v < q!.options.length
  )
}

export function validEvent(a: unknown, Q: Record<number, Question>): a is Attempt {
  if (!a || typeof a !== 'object') return false
  const ev = a as Record<string, unknown>
  return (
    typeof ev.q === 'number' &&
    validChoice(ev.q, ev.v, Q) &&
    validTime(ev.t) &&
    validId(ev.run) &&
    ev.id === `${ev.run}-${ev.q}` &&
    typeof ev.exam === 'boolean'
  )
}

export function validPin(k: string, p: unknown, Q: Record<number, Question>): p is PinEntry {
  if (!/^\d{3}$/.test(k) || !Q[Number(k)] || !p || typeof p !== 'object') return false
  const pin = p as Record<string, unknown>
  return typeof pin.on === 'boolean' && validTime(pin.t)
}

export function validPlan(
  p: unknown,
  sections: ReadonlyMap<string, SectionInfo>,
  totalQuestions: number
): p is QuizPlan {
  if (!p || typeof p !== 'object') return false
  const plan = p as Record<string, unknown>
  if (!Array.isArray(plan.codes)) return false
  const codes = plan.codes
  return (
    codes.length > 0 &&
    codes.length <= sections.size &&
    new Set(codes).size === codes.length &&
    codes.every((c): c is string => typeof c === 'string' && sections.has(c)) &&
    (plan.size === 'all' ||
      (typeof plan.size === 'number' &&
        Number.isInteger(plan.size) &&
        plan.size >= 1 &&
        plan.size <= totalQuestions))
  )
}

export function validRun(
  r: unknown,
  Q: Record<number, Question>,
  totalQuestions: number,
  complete = false
): r is QuizRun {
  if (!r || typeof r !== 'object') return false
  const run = r as Record<string, unknown>
  if (
    !validId(run.id) ||
    !validTime(run.started) ||
    typeof run.label !== 'string' ||
    typeof run.exam !== 'boolean'
  ) {
    return false
  }
  if (!Array.isArray(run.list) || !Array.isArray(run.answers) || typeof run.i !== 'number') {
    return false
  }
  if (!Number.isInteger(run.i)) return false
  const n = run.list.length
  const list = run.list
  const answers = run.answers
  return (
    n > 0 &&
    n <= (run.exam ? 30 : totalQuestions) &&
    run.i >= 0 &&
    run.i < n &&
    new Set(list).size === n &&
    list.every((k): k is number => typeof k === 'number' && Number.isInteger(k) && Boolean(Q[k])) &&
    (run.chapter == null ||
      (typeof run.chapter === 'number' &&
        Number.isInteger(run.chapter) &&
        Boolean(TOPICS[run.chapter]))) &&
    answers.length >= (complete ? n : run.i) &&
    answers.length <= (run.exam ? n : run.i + 1) &&
    answers.every((v, i) => validChoice(list[i], v, Q))
  )
}

export function loadDbFromStorage(
  db: StoredDb,
  Q: Record<number, Question>,
  sections: ReadonlyMap<string, SectionInfo>,
  totalQuestions: number,
  storage: Pick<Storage, 'getItem'> = globalThis.localStorage
): string {
  db.log = []
  db.pins = {}
  db.run = null
  delete db.last
  delete db.plan
  let msg = ''
  try {
    const rawStr = storage.getItem(DB_KEY)
    const raw: unknown = rawStr ? JSON.parse(rawStr) : null
    if (raw !== null) {
      if (typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid root')
      const obj = raw as Record<string, unknown>
      const history = Array.isArray(obj.log) ? obj.log : []
      const pinEntries =
        obj.pins && typeof obj.pins === 'object' && !Array.isArray(obj.pins)
          ? Object.entries(obj.pins as Record<string, unknown>)
          : []
      db.log = history.filter((a): a is Attempt => validEvent(a, Q))
      db.pins = Object.fromEntries(
        pinEntries.filter((entry): entry is [string, PinEntry] => validPin(entry[0], entry[1], Q))
      )
      if (validPlan(obj.plan, sections, totalQuestions)) db.plan = obj.plan
      if (validRun(obj.run, Q, totalQuestions)) db.run = obj.run
      if (validRun(obj.last, Q, totalQuestions, true)) db.last = obj.last
      if (
        !Array.isArray(obj.log) ||
        db.log.length !== history.length ||
        Object.keys(db.pins).length !== pinEntries.length ||
        (obj.run && !db.run) ||
        (obj.last && !db.last)
      ) {
        msg = 'Se ha recuperado el progreso válido. Algunos datos estaban dañados.'
      }
    }
  } catch {
    msg = 'No se ha podido leer el progreso local. Puedes importar una copia en Progreso.'
  }
  return msg
}

export function saveDbToStorage(
  db: StoredDb,
  storage: Pick<Storage, 'setItem'> = globalThis.localStorage
): boolean {
  try {
    storage.setItem(DB_KEY, JSON.stringify(db))
    return true
  } catch {
    return false
  }
}

export function mergeImportPayload(
  obj: unknown,
  db: Pick<StoredDb, 'log' | 'pins'>,
  Q: Record<number, Question>
): { log: Attempt[]; pins: Record<string, PinEntry>; added: number } {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw Error('Invalid backup format')
  }
  const payload = obj as Record<string, unknown>
  if (
    payload.version !== 1 ||
    !Array.isArray(payload.log) ||
    !payload.pins ||
    Array.isArray(payload.pins) ||
    typeof payload.pins !== 'object'
  ) {
    throw Error('Invalid backup format')
  }
  const events = new Map<string, Attempt>(db.log.map((a) => [a.id, a]))
  for (const a of payload.log) {
    if (!validEvent(a, Q)) throw Error('Invalid attempt record')
    if (!events.has(a.id)) {
      events.set(a.id, { id: a.id, q: a.q, t: a.t, v: a.v, run: a.run, exam: a.exam })
    }
  }
  const pins: Record<string, PinEntry> = { ...db.pins }
  for (const [k, item] of Object.entries(payload.pins as Record<string, unknown>)) {
    if (!validPin(k, item, Q)) throw Error('Invalid pin record')
    const current = pins[k]
    if (!current || current.t < item.t) pins[k] = { on: item.on, t: item.t }
  }
  const added = events.size - db.log.length
  return {
    log: [...events.values()].sort((a, b) => a.t - b.t),
    pins,
    added
  }
}
