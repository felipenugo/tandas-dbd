import { TOPICS } from '../catalog/topics.js'

export const DB_KEY = 'tandas.dbd.2026.1'

export const validTime = (t) => Number.isSafeInteger(t) && t > 0 && t <= Date.now() + 86400000

export const validId = (s) => typeof s === 'string' && /^[a-z0-9]{5,32}$/.test(s)

export const validChoice = (n, v, Q) =>
  Number.isInteger(n) && !!Q[n] && Number.isInteger(v) && v >= -1 && v < Q[n].options.length

export const validEvent = (a, Q) =>
  Boolean(a) &&
  validChoice(a.q, a.v, Q) &&
  validTime(a.t) &&
  validId(a.run) &&
  a.id === a.run + '-' + a.q &&
  typeof a.exam === 'boolean'

export const validPin = (k, p, Q) =>
  /^\d{3}$/.test(k) && Boolean(Q[k]) && Boolean(p) && typeof p.on === 'boolean' && validTime(p.t)

export function validPlan(p, sections, totalQuestions) {
  return Boolean(
    p &&
    Array.isArray(p.codes) &&
    p.codes.length > 0 &&
    p.codes.length <= sections.size &&
    new Set(p.codes).size === p.codes.length &&
    p.codes.every((c) => sections.has(c)) &&
    (p.size === 'all' || (Number.isInteger(p.size) && p.size >= 1 && p.size <= totalQuestions))
  )
}

export function validRun(r, Q, totalQuestions, complete = false) {
  if (
    !r ||
    !validId(r.id) ||
    !validTime(r.started) ||
    typeof r.label !== 'string' ||
    typeof r.exam !== 'boolean'
  )
    return false
  if (!Array.isArray(r.list) || !Array.isArray(r.answers) || !Number.isInteger(r.i)) return false
  const n = r.list.length
  return (
    n > 0 &&
    n <= (r.exam ? 30 : totalQuestions) &&
    r.i >= 0 &&
    r.i < n &&
    new Set(r.list).size === n &&
    r.list.every((k) => Number.isInteger(k) && Boolean(Q[k])) &&
    (r.chapter == null || (Number.isInteger(r.chapter) && Boolean(TOPICS[r.chapter]))) &&
    r.answers.length >= (complete ? n : r.i) &&
    r.answers.length <= (r.exam ? n : r.i + 1) &&
    r.answers.every((v, i) => validChoice(r.list[i], v, Q))
  )
}

export function loadDbFromStorage(
  db,
  Q,
  sections,
  totalQuestions,
  storage = globalThis.localStorage
) {
  db.log = []
  db.pins = {}
  db.run = null
  delete db.last
  delete db.plan
  let msg = ''
  try {
    const raw = JSON.parse(storage.getItem(DB_KEY))
    if (raw !== null) {
      if (typeof raw !== 'object' || Array.isArray(raw)) throw Error()
      const history = Array.isArray(raw.log) ? raw.log : []
      const pins = Object.entries(raw.pins || {})
      db.log = history.filter((a) => validEvent(a, Q))
      db.pins = Object.fromEntries(pins.filter(([k, p]) => validPin(k, p, Q)))
      if (validPlan(raw.plan, sections, totalQuestions)) db.plan = raw.plan
      if (validRun(raw.run, Q, totalQuestions)) db.run = raw.run
      if (validRun(raw.last, Q, totalQuestions, true)) db.last = raw.last
      if (
        !Array.isArray(raw.log) ||
        db.log.length !== history.length ||
        Object.keys(db.pins).length !== pins.length ||
        (raw.run && !db.run) ||
        (raw.last && !db.last)
      ) {
        msg = 'Se ha recuperado el progreso válido. Algunos datos estaban dañados.'
      }
    }
  } catch {
    msg = 'No se ha podido leer el progreso local. Puedes importar una copia en Progreso.'
  }
  return msg
}

export function saveDbToStorage(db, storage = globalThis.localStorage) {
  try {
    storage.setItem(DB_KEY, JSON.stringify(db))
    return true
  } catch {
    return false
  }
}

export function mergeImportPayload(obj, db, Q) {
  if (
    !obj ||
    obj.version !== 1 ||
    !Array.isArray(obj.log) ||
    !obj.pins ||
    Array.isArray(obj.pins) ||
    typeof obj.pins !== 'object'
  ) {
    throw Error('Invalid backup format')
  }
  const events = new Map(db.log.map((a) => [a.id, a]))
  for (const a of obj.log) {
    if (!validEvent(a, Q)) throw Error('Invalid attempt record')
    if (!events.has(a.id)) {
      events.set(a.id, { id: a.id, q: a.q, t: a.t, v: a.v, run: a.run, exam: a.exam })
    }
  }
  const pins = { ...db.pins }
  for (const [k, item] of Object.entries(obj.pins)) {
    if (!validPin(k, item, Q)) throw Error('Invalid pin record')
    if (!pins[k] || pins[k].t < item.t) pins[k] = { on: item.on, t: item.t }
  }
  const added = events.size - db.log.length
  return {
    log: [...events.values()].sort((a, b) => a.t - b.t),
    pins,
    added
  }
}
