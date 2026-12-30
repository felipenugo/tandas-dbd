import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildCatalog } from './catalog/topics.ts'
import { BuilderDialog } from './components/BuilderDialog.tsx'
import type { BuilderStartOptions } from './components/BuilderDialog.tsx'
import { DevTools } from './components/DevTools.tsx'
import { SettingsDialog } from './components/SettingsDialog.tsx'
import { Footer, Header, PausedBanner } from './components/Shell.tsx'
import {
  buildQueue,
  computeProgress,
  isDue,
  isSeen,
  isWrong,
  totals as computeTotals
} from './state/progress.ts'
import {
  chaptersForMode,
  loadScope as loadStoredScope,
  saveScope as saveStoredScope,
  SCOPE_KEY,
  scopeSummary as buildScopeSummary
} from './state/scope.ts'
import {
  DB_KEY,
  loadDbFromStorage,
  mergeImportPayload,
  saveDbToStorage,
  validChoice
} from './state/storage.ts'
import type {
  Question,
  QuizPlan,
  QuizRun,
  ReviewFilter,
  ScopeConfig,
  StoredDb,
  ViewName
} from './types.ts'
import { day, id, mix, normalize } from './utils/format.ts'
import { ExamView } from './views/ExamView.tsx'
import { HomeView } from './views/HomeView.tsx'
import { QuizView } from './views/QuizView.tsx'
import { RecapView } from './views/RecapView.tsx'
import { ReviewView } from './views/ReviewView.tsx'
import { StatsView } from './views/StatsView.tsx'

const THEME_KEY = 'tandas.theme'
const FOCUS_KEY = 'tandas.focus'
const QTY_KEY = 'tandas.qty'

const FILTER_SLUGS: Record<ReviewFilter, string> = {
  wrong: 'fallos',
  due: 'pendientes',
  pins: 'guardadas',
  all: 'historial'
}
const SLUG_FILTERS: Record<string, ReviewFilter> = {
  fallos: 'wrong',
  pendientes: 'due',
  guardadas: 'pins',
  historial: 'all'
}

interface BeginOptions {
  pool: readonly Question[]
  count?: number
  label?: string
  exam?: boolean
  random?: boolean
  plan?: QuizPlan | null
  chapter?: number | null
}

function getRouteHash(view: ViewName, filter: ReviewFilter): string {
  if (view === 'errors') return `#repaso/${FILTER_SLUGS[filter]}`
  if (view === 'exam') return '#simulacro'
  if (view === 'stats') return '#progreso'
  if (view === 'result') return '#resultado'
  return '#hoy'
}

function syncHash(view: ViewName, filter: ReviewFilter, replace = false): void {
  if (view === 'quiz') return
  const next = getRouteHash(view, filter)
  if (location.hash === next) return
  try {
    const url = location.href.split('#')[0] + next
    if (replace) history.replaceState(history.state, '', url)
    else history.pushState(history.state, '', url)
  } catch {
    /* history unavailable */
  }
}

function readInitialDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved) return saved === 'dark'
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

function readInitialFocus(): boolean {
  try {
    return localStorage.getItem(FOCUS_KEY) === '1'
  } catch {
    return false
  }
}

function readInitialQty(): number {
  try {
    const savedQty = Number(sessionStorage.getItem(QTY_KEY))
    if ([10, 15, 20, 30].includes(savedQty)) return savedQty
  } catch {
    /* storage unavailable */
  }
  return 15
}

function shortcutAction(pressed: string, target: EventTarget | null): string | undefined {
  if (/^[a-g]$/.test(pressed)) return 'answer:' + (pressed.charCodeAt(0) - 97)
  if (/^[0-7]$/.test(pressed)) return 'answer:' + (Number(pressed) - 1)
  if (pressed === 'enter' && !(target instanceof Element && target.closest('button,summary,a'))) {
    return 'next'
  }
  const keys: Record<string, string> = {
    escape: 'pause',
    z: 'focus',
    arrowleft: 'prev',
    arrowright: 'next'
  }
  return keys[pressed]
}

export function App({ questions }: { questions: readonly Question[] }) {
  const catalog = useMemo(() => buildCatalog(questions), [questions])
  const { Q, availableChapters, hasP1, sections, chapterQuestions, chapters, searchIndex } = catalog

  const [dark, setDark] = useState<boolean>(readInitialDark)
  const [focusMode, setFocusMode] = useState<boolean>(readInitialFocus)
  const [scope, setScope] = useState<ScopeConfig>(() => loadStoredScope(availableChapters, hasP1))
  const [qty, setQty] = useState<number>(readInitialQty)

  const initialLoaded = useMemo(() => {
    const nextDb: StoredDb = { log: [], pins: {}, run: null }
    const msg = loadDbFromStorage(nextDb, Q, sections, questions.length)
    return { db: nextDb, msg }
  }, [Q, sections, questions.length])

  const [db, setDb] = useState<StoredDb>(initialLoaded.db)
  const [notice, setNotice] = useState<string>(initialLoaded.msg)
  const [safe, setSafe] = useState<boolean>(true)
  const [transferStatus, setTransferStatus] = useState<string>('')
  const [currentDay, setCurrentDay] = useState<number>(() => day(Date.now()))

  const [view, setView] = useState<ViewName>('home')
  const [filter, setFilter] = useState<ReviewFilter>('wrong')
  const [query, setQuery] = useState<string>('')
  const [direction, setDirection] = useState<string>('')

  const [settingsOpen, setSettingsOpen] = useState<boolean>(false)
  const [builderState, setBuilderState] = useState<{
    chapter?: number | null
    previous?: QuizPlan
  } | null>(null)

  const mainRef = useRef<HTMLElement | null>(null)
  const dbRef = useRef<StoredDb>(db)
  dbRef.current = db

  const activeChapters = useMemo(() => {
    const list = chaptersForMode(scope.mode, scope, availableChapters)
    return list.length ? list : availableChapters.slice()
  }, [scope, availableChapters])

  const activePool = useMemo(() => {
    const set = new Set(activeChapters)
    return questions.filter((q) => set.has(q.chapter))
  }, [questions, activeChapters])

  const goal = Math.min(30, activePool.length)
  const info = useMemo(() => buildScopeSummary(scope, activeChapters), [scope, activeChapters])

  const progress = useMemo(
    () => computeProgress(questions, Q, db.log, activeChapters, currentDay),
    [questions, Q, db.log, activeChapters, currentDay]
  )
  const { map, daily } = progress

  const due = useCallback((q: Question) => isDue(q, map, currentDay), [map, currentDay])
  const wrong = useCallback((q: Question) => isWrong(q, map), [map])
  const seen = useCallback((q: Question) => isSeen(q, map), [map])
  const pinned = useCallback((q: Question) => Boolean(db.pins[String(q.id)]?.on), [db.pins])
  const totalsFor = useCallback(
    (pool: readonly Question[]) => computeTotals(pool, map, currentDay),
    [map, currentDay]
  )

  const itemsOf = useCallback(
    (f: ReviewFilter): Question[] => {
      if (f === 'wrong') return activePool.filter(wrong)
      if (f === 'due') return activePool.filter(due)
      if (f === 'pins') return activePool.filter(pinned)
      return activePool.filter(seen)
    },
    [activePool, wrong, due, pinned, seen]
  )

  const reviewItems = useMemo(() => {
    const term = normalize(query)
    if (!term) return itemsOf(filter)
    const numberMatch = term.match(/^#?\s*(\d{3})$/)?.[1]
    if (numberMatch) {
      const q = Q[Number(numberMatch)]
      return q ? [q] : []
    }
    const words = term.split(/\s+/)
    return searchIndex.filter(([, text]) => words.every((w) => text.includes(w))).map(([q]) => q)
  }, [query, filter, itemsOf, Q, searchIndex])

  // Sync theme to document root & meta tag
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = dark ? '#0c1422' : '#f6f8fc'
  }, [dark])

  const commitDb = useCallback((nextDb: StoredDb) => {
    dbRef.current = nextDb
    setDb(nextDb)
    setSafe(saveDbToStorage(nextDb))
  }, [])

  const applyHashRoute = useCallback((): boolean => {
    const number = location.hash.match(/^#q=(\d{3})$/)?.[1]
    if (number && Q[Number(number)]) {
      setBuilderState(null)
      setSettingsOpen(false)
      setQuery(number)
      setView('errors')
      setDirection('')
      return true
    }
    const raw = location.hash.toLowerCase()
    if (!raw || raw === '#' || raw === '#hoy') {
      setView('home')
      setDirection('')
      return false
    }
    const repasoMatch = raw.match(/^#repaso(?:\/([a-z]+))?$/)
    if (repasoMatch) {
      const slug = repasoMatch[1]
      const mapped = slug ? SLUG_FILTERS[slug] : undefined
      if (mapped) setFilter(mapped)
      setQuery('')
      setView('errors')
      setDirection('')
      return true
    }
    if (raw === '#simulacro') {
      setView('exam')
      setDirection('')
      return true
    }
    if (raw === '#progreso') {
      setView('stats')
      setDirection('')
      return true
    }
    if (raw === '#resultado') {
      setView(dbRef.current.last ? 'result' : 'home')
      setDirection('')
      return true
    }
    return false
  }, [Q])

  useEffect(() => {
    applyHashRoute()
    window.addEventListener('hashchange', applyHashRoute)
    return () => window.removeEventListener('hashchange', applyHashRoute)
  }, [applyHashRoute])

  // Clear #q=NNN when leaving that review search
  useEffect(() => {
    const number = location.hash.match(/^#q=(\d{3})$/)?.[1]
    if (!number || (view === 'errors' && query === number)) return
    try {
      history.replaceState(history.state, '', location.href.split('#')[0])
    } catch {
      /* history unavailable */
    }
  }, [view, query])

  // Cross-tab storage sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === DB_KEY) {
        const nextDb: StoredDb = { log: [], pins: {}, run: null }
        loadDbFromStorage(nextDb, Q, sections, questions.length)
        setDb(nextDb)
        setView((prev) => {
          if (prev === 'quiz' && !nextDb.run) return 'home'
          if (prev === 'result' && !nextDb.last) return 'home'
          return prev
        })
      } else if (e.key === SCOPE_KEY) {
        setScope(loadStoredScope(availableChapters, hasP1))
      } else if (e.key === THEME_KEY) {
        const saved = localStorage.getItem(THEME_KEY)
        if (saved) setDark(saved === 'dark')
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [Q, sections, questions.length, availableChapters, hasP1])

  // Midnight refresh
  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden) {
        const today = day(Date.now())
        if (today !== currentDay) setCurrentDay(today)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [currentDay])

  // Global keyboard shortcuts during quiz
  useEffect(() => {
    if (view !== 'quiz') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
      if (settingsOpen || builderState) return
      if (e.repeat) {
        if (e.key === 'Enter') e.preventDefault()
        return
      }
      const action = shortcutAction(e.key.toLowerCase(), e.target)
      if (!action) return
      const el = mainRef.current?.querySelector<HTMLButtonElement>(`[data-a="${action}"]`)
      if (el && !el.disabled) {
        e.preventDefault()
        el.click()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [view, settingsOpen, builderState])

  // Import file listener wired to hidden #import input in index.html
  useEffect(() => {
    const importEl = document.getElementById('import')
    if (!(importEl instanceof HTMLInputElement)) return
    const onChange = (e: Event) => {
      const target = e.target
      if (!(target instanceof HTMLInputElement)) return
      const file = target.files?.[0]
      if (!file) return
      void (async () => {
        try {
          if (file.size > 5e6) throw Error('File too large')
          const obj: unknown = JSON.parse(await file.text())
          const merged = mergeImportPayload(obj, dbRef.current, Q)
          const nextDb: StoredDb = { ...dbRef.current, pins: merged.pins, log: merged.log }
          commitDb(nextDb)
          setTransferStatus(`Intentos añadidos: ${merged.added}.`)
        } catch {
          setTransferStatus(
            'No se ha podido leer esta copia. Usa un archivo exportado desde Tandas.'
          )
        }
        target.value = ''
      })()
    }
    importEl.addEventListener('change', onChange)
    return () => importEl.removeEventListener('change', onChange)
  }, [Q, commitDb])

  function navigate(dest: ViewName, push = true): void {
    if (dest !== 'errors') setQuery('')
    if (dest !== 'stats') setTransferStatus('')
    setNotice('')
    setDirection('')
    setView(dest)
    if (push && dest !== 'quiz') syncHash(dest, filter)
    window.scrollTo(0, 0)
  }

  function toggleTheme(): void {
    const next = !dark
    setDark(next)
    try {
      localStorage.setItem(THEME_KEY, next ? 'dark' : 'light')
    } catch {
      /* storage unavailable */
    }
  }

  function toggleFocus(): void {
    const h1 = mainRef.current?.querySelector<HTMLElement>('h1')
    const top = h1?.getBoundingClientRect().top ?? 0
    const prevY = window.scrollY
    const next = !focusMode
    setFocusMode(next)
    try {
      localStorage.setItem(FOCUS_KEY, next ? '1' : '0')
    } catch {
      /* storage unavailable */
    }
    requestAnimationFrame(() => {
      const nextH1 = mainRef.current?.querySelector<HTMLElement>('h1')
      if (prevY && nextH1) window.scrollBy(0, nextH1.getBoundingClientRect().top - top)
    })
  }

  function begin({
    pool,
    count = 5,
    label = 'Repaso',
    exam = false,
    random = false,
    plan = null,
    chapter = null
  }: BeginOptions): void {
    if (!pool.length) return
    if (
      dbRef.current.run &&
      !confirm('Hay una tanda en pausa. ¿Sustituirla? Se conservarán los intentos corregidos.')
    ) {
      return
    }
    const chosen =
      exam || random ? mix(pool).slice(0, count) : buildQueue(pool, count, map, daily, currentDay)
    const run: QuizRun = {
      list: chosen.map((q) => q.id),
      i: 0,
      label,
      exam,
      answers: [],
      started: Date.now(),
      id: id()
    }
    if (chapter != null) run.chapter = chapter
    const nextDb: StoredDb = { ...dbRef.current, run }
    if (plan) {
      nextDb.plan = plan
      run.plan = plan
    }
    commitDb(nextDb)
    setDirection('')
    setNotice('')
    setView('quiz')
    window.scrollTo(0, 0)
  }

  function handleAnswer(choice: number): void {
    const r = dbRef.current.run
    if (!r) return
    const qid = r.list[r.i]
    if (qid === undefined || !validChoice(qid, choice, Q) || (!r.exam && r.answers[r.i] != null)) {
      return
    }
    const nextAnswers = r.answers.slice()
    nextAnswers[r.i] = choice
    const nextRun: QuizRun = { ...r, answers: nextAnswers }
    const nextLog = r.exam
      ? dbRef.current.log
      : [
          ...dbRef.current.log,
          { id: `${r.id}-${qid}`, q: qid, v: choice, t: Date.now(), run: r.id, exam: r.exam }
        ]
    commitDb({ ...dbRef.current, run: nextRun, log: nextLog })
  }

  function handleMove(step: -1 | 1): void {
    const r = dbRef.current.run
    if (!r) return
    if (step === -1 && (!r.exam || r.i === 0)) return
    if (step === 1) {
      if (r.answers[r.i] == null) return
      if (r.i === r.list.length - 1) {
        const nextLog = r.exam
          ? [
              ...dbRef.current.log,
              ...r.list
                .map((q, i) => {
                  const ans = r.answers[i]
                  if (ans === undefined) return null
                  return { id: `${r.id}-${q}`, q, v: ans, t: Date.now(), run: r.id, exam: true }
                })
                .filter((a): a is NonNullable<typeof a> => a !== null)
            ]
          : dbRef.current.log
        commitDb({ ...dbRef.current, log: nextLog, last: r, run: null })
        setDirection('')
        setView('result')
        syncHash('result', filter, true)
        window.scrollTo(0, 0)
        return
      }
    }
    commitDb({ ...dbRef.current, run: { ...r, i: r.i + step } })
    setDirection(step === 1 ? 'forward' : 'backward')
    window.scrollTo(0, 0)
  }

  function handleTogglePin(qid: number): void {
    const q = Q[qid]
    if (!q) return
    const nextPins = {
      ...dbRef.current.pins,
      [String(qid)]: { on: !dbRef.current.pins[String(qid)]?.on, t: Date.now() }
    }
    commitDb({ ...dbRef.current, pins: nextPins })
  }

  function handleCancelRun(): void {
    if (!confirm('¿Cerrar la tanda? Se conservan las respuestas ya corregidas.')) return
    commitDb({ ...dbRef.current, run: null })
  }

  function handleSelectQty(n: number): void {
    setQty(n)
    try {
      sessionStorage.setItem(QTY_KEY, String(n))
    } catch {
      /* storage unavailable */
    }
  }

  function handleExport(): void {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, log: dbRef.current.log, pins: dbRef.current.pins })], {
        type: 'application/json'
      })
    )
    const el = document.createElement('a')
    el.href = url
    el.download = `tandas-dbd-${Date.now()}.json`
    el.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    setTransferStatus('Descarga de la copia iniciada.')
  }

  const isQuiz = view === 'quiz' && Boolean(db.run)
  const effectiveView: ViewName = view === 'quiz' && !db.run ? 'home' : view
  const noticeMsg =
    (!safe ? 'El navegador no permite guardar el progreso. Exporta tus intentos. ' : '') + notice

  const handleDevApply = useCallback(
    (nextDb: StoredDb, targetView?: ViewName) => {
      commitDb(nextDb)
      setNotice('')
      if (targetView) {
        setView(targetView)
        if (targetView !== 'quiz') syncHash(targetView, filter)
      }
    },
    [commitDb, filter]
  )

  return (
    <>
      {(!isQuiz || !focusMode) && (
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
      )}
      {noticeMsg && (
        <p className="notice" role="status">
          {noticeMsg}
        </p>
      )}

      {isQuiz && db.run ? (
        <>
          {!focusMode && (
            <Header
              view="quiz"
              quiz
              dark={dark}
              info={info}
              onNavigate={navigate}
              onOpenSettings={() => setSettingsOpen(true)}
              onToggleTheme={toggleTheme}
            />
          )}
          <QuizView
            run={db.run}
            Q={Q}
            dark={dark}
            focusMode={focusMode}
            direction={direction}
            isPinned={pinned}
            mainRef={mainRef}
            onPause={() => navigate('home')}
            onToggleFocus={toggleFocus}
            onToggleTheme={toggleTheme}
            onTogglePin={handleTogglePin}
            onAnswer={handleAnswer}
            onPrev={() => handleMove(-1)}
            onNext={() => handleMove(1)}
          />
          {!focusMode && <Footer extra=" quiz-foot" />}
        </>
      ) : (
        <>
          <Header
            view={effectiveView}
            quiz={false}
            dark={dark}
            info={info}
            onNavigate={navigate}
            onOpenSettings={() => setSettingsOpen(true)}
            onToggleTheme={toggleTheme}
          />
          <main
            ref={mainRef}
            id="contenido"
            tabIndex={-1}
            className={
              effectiveView === 'home' ? 'wide' : effectiveView === 'stats' ? 'progress' : undefined
            }
          >
            {db.run && effectiveView !== 'home' && (
              <PausedBanner
                run={db.run}
                onResume={() => navigate('quiz')}
                onCancel={handleCancelRun}
              />
            )}

            {effectiveView === 'home' && (
              <HomeView
                pool={activePool}
                activeChapters={activeChapters}
                goal={goal}
                daily={daily}
                map={map}
                run={db.run}
                info={info}
                chapterQuestions={chapterQuestions}
                isDue={due}
                isSeen={seen}
                isPinned={pinned}
                onStartDaily={() => begin({ pool: activePool, label: 'Tanda rápida' })}
                onResume={() => navigate('quiz')}
                onCancelRun={handleCancelRun}
                onCustomize={(ch) => setBuilderState({ chapter: ch ?? null, previous: db.plan })}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenFilter={(f) => {
                  setQuery('')
                  setFilter(f)
                  setView('errors')
                  syncHash('errors', f)
                  window.scrollTo(0, 0)
                }}
              />
            )}

            {effectiveView === 'errors' && (
              <ReviewView
                data={questions}
                pool={activePool}
                filter={filter}
                query={query}
                hasRun={Boolean(db.run)}
                map={map}
                items={reviewItems}
                countFor={(f) => itemsOf(f).length}
                isSeen={seen}
                isPinned={pinned}
                onQueryChange={setQuery}
                onFilterChange={(f) => {
                  setQuery('')
                  setFilter(f)
                  syncHash('errors', f, true)
                }}
                onRetryItems={() => begin({ pool: reviewItems })}
                onPracticeSingle={(qid) => {
                  const q = Q[qid]
                  if (q) begin({ pool: [q] })
                }}
                onTogglePin={handleTogglePin}
                onStartDaily={() => begin({ pool: activePool, label: 'Tanda rápida' })}
              />
            )}

            {effectiveView === 'exam' && (
              <ExamView
                poolLength={activePool.length}
                activeChapters={activeChapters}
                qty={qty}
                onSelectQty={handleSelectQty}
                onStartMock={(count) => {
                  const clamped = Math.min(count || qty, activePool.length)
                  setQty(clamped)
                  begin({ pool: activePool, count: clamped, label: 'Simulacro', exam: true })
                }}
              />
            )}

            {effectiveView === 'stats' && (
              <StatsView
                pool={activePool}
                activeChapters={activeChapters}
                info={info}
                hasLast={Boolean(db.last)}
                log={db.log}
                Q={Q}
                chapterQuestions={chapterQuestions}
                transferStatus={transferStatus}
                totalsFor={totalsFor}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenLast={() => navigate('result')}
                onOpenChapter={(ch) => setBuilderState({ chapter: ch, previous: db.plan })}
                onGoExam={() => navigate('exam')}
                onExport={handleExport}
                onImport={() => document.getElementById('import')?.click()}
              />
            )}

            {effectiveView === 'result' && db.last && (
              <RecapView
                run={db.last}
                Q={Q}
                sections={sections}
                totalQuestions={questions.length}
                isPinned={pinned}
                onTogglePin={handleTogglePin}
                onRedoMisses={() => {
                  if (!db.last) return
                  const missed = db.last.list
                    .filter((n, i) => Q[n]?.answer !== db.last?.answers[i])
                    .map((n) => Q[n])
                    .filter((q): q is Question => Boolean(q))
                  begin({
                    pool: missed,
                    count: missed.length,
                    label: 'Repaso de fallos',
                    random: true
                  })
                }}
                onStartMock={(count) =>
                  begin({
                    pool: activePool,
                    count: Math.min(count, activePool.length),
                    label: 'Simulacro',
                    exam: true
                  })
                }
                onEditPlan={(plan) => setBuilderState({ chapter: null, previous: plan })}
                onOpenChapter={(ch) => setBuilderState({ chapter: ch, previous: db.plan })}
                onStartDaily={() => begin({ pool: activePool, label: 'Tanda rápida' })}
                onGoHome={() => navigate('home')}
              />
            )}
          </main>
          <Footer />
        </>
      )}

      {settingsOpen && (
        <SettingsDialog
          scope={scope}
          availableChapters={availableChapters}
          hasP1={hasP1}
          totalQuestions={questions.length}
          chapterQuestions={chapterQuestions}
          onApply={(next) => {
            setScope(next)
            saveStoredScope(next)
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {builderState && (
        <BuilderDialog
          data={questions}
          chapters={chapters}
          chapterQuestions={chapterQuestions}
          sections={sections}
          activeChapters={activeChapters}
          scope={scope}
          chapter={builderState.chapter}
          previous={builderState.previous}
          onStart={(opts: BuilderStartOptions) => begin(opts)}
          onClose={() => setBuilderState(null)}
        />
      )}

      {__TANDAS_DEV__ && (
        <DevTools
          allQuestions={questions}
          activePool={activePool}
          db={db}
          dailyCount={daily.size}
          onApplyDb={handleDevApply}
        />
      )}
    </>
  )
}
