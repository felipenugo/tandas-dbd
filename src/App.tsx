import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildCatalog } from './catalog/topics.ts'
import { ErrorBoundary, StatusPage } from './components/StatusPage.tsx'
import { BuilderDialog } from './components/BuilderDialog.tsx'
import type { BuilderStartOptions } from './components/BuilderDialog.tsx'
import { DevTools } from './components/DevTools.tsx'
import { EasterEggDialog, maybeTriggerEasterEgg } from './components/EasterEggDialog.tsx'
import { SettingsDialog } from './components/SettingsDialog.tsx'
import { Footer, Header, PausedBanner } from './components/Shell.tsx'
import { CONTAINER_NARROW, CONTAINER_WIDE } from './components/ui.ts'
import { useQuizShortcuts } from './hooks/useQuizShortcuts.ts'
import {
  exportProgressFile,
  readInitialDark,
  readInitialFocus,
  readInitialQty,
  saveFocus,
  saveQty,
  saveTheme,
  THEME_KEY
} from './state/prefs.ts'
import {
  buildQueue,
  computeProgress,
  countDaily,
  isDue,
  isSeen,
  isWrong,
  totals as computeTotals
} from './state/progress.ts'
import { clearStaleQuestionLink, parseHashRoute, syncHash } from './state/routing.ts'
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
import type { StorageNoticeCode } from './state/storage.ts'
import type {
  BankLocalePack,
  Question,
  QuizPlan,
  QuizRun,
  ReviewFilter,
  ScopeConfig,
  StoredDb,
  ViewName
} from './types.ts'
import { day, id, mix, normalize } from './utils/format.ts'
import { applyBankPack, buildLocalizedSearchIndex } from './i18n/bank.ts'
import type { LangCode } from './i18n/index.ts'
import { I18nProvider, useI18n } from './i18n/I18nProvider.tsx'
import { ExamView } from './views/ExamView.tsx'
import { HomeView } from './views/HomeView.tsx'
import { QuizView } from './views/QuizView.tsx'
import { RecapView } from './views/RecapView.tsx'
import { ReviewView } from './views/ReviewView.tsx'
import { StatsView } from './views/StatsView.tsx'

// Absent = not requested, null = failed (the user can retry).
type BankPacks = Partial<Record<LangCode, BankLocalePack | null>>

interface BeginOptions {
  pool: readonly Question[]
  count?: number
  label?: string
  exam?: boolean
  random?: boolean
  plan?: QuizPlan | null
  chapter?: number | null
}

export function App({
  questions,
  initialPacks,
  loadBankPack
}: {
  questions: readonly Question[]
  initialPacks?: BankPacks
  loadBankPack?: (lang: LangCode) => Promise<BankLocalePack | null>
}) {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <AppShell questions={questions} initialPacks={initialPacks} loadBankPack={loadBankPack} />
      </I18nProvider>
    </ErrorBoundary>
  )
}

function AppShell({
  questions,
  initialPacks,
  loadBankPack
}: {
  questions: readonly Question[]
  initialPacks?: BankPacks
  loadBankPack?: (lang: LangCode) => Promise<BankLocalePack | null>
}) {
  const i18n = useI18n()
  const lang = i18n.lang()
  const [packs, setPacks] = useState<BankPacks>(() => initialPacks ?? {})

  useEffect(() => {
    if (packs[lang] !== undefined || !loadBankPack) return
    let cancelled = false
    void loadBankPack(lang)
      .catch(() => null)
      .then((pack) => {
        if (cancelled) return
        setPacks((prev) => ({ ...prev, [lang]: pack }))
      })
    return () => {
      cancelled = true
    }
  }, [lang, packs, loadBankPack])

  const activePack = packs[lang]
  const questionLang: LangCode = activePack ? lang : 'ca'
  const whyLang: LangCode = activePack ? lang : 'es'

  const baseCatalog = useMemo(() => buildCatalog(questions), [questions])
  const localizedQuestions = useMemo(
    () => applyBankPack(questions, activePack),
    [questions, activePack]
  )
  const { Q, availableChapters, hasP1, sections, chapterQuestions, chapters } = useMemo(
    () => buildCatalog(localizedQuestions),
    [localizedQuestions]
  )
  const searchIndex = useMemo(
    () => buildLocalizedSearchIndex(localizedQuestions, questions, i18n),
    [localizedQuestions, questions, i18n]
  )

  const [dark, setDark] = useState<boolean>(readInitialDark)
  const [focusMode, setFocusMode] = useState<boolean>(readInitialFocus)
  const [scope, setScope] = useState<ScopeConfig>(() =>
    loadStoredScope(baseCatalog.availableChapters, baseCatalog.hasP1)
  )
  const [qty, setQty] = useState<number>(readInitialQty)
  const [easterDay, setEasterDay] = useState<number | null>(null)
  const shownDay = useRef<number | null>(null)

  const initialLoaded = useMemo(() => {
    const nextDb: StoredDb = { log: [], pins: {}, run: null }
    const msg = loadDbFromStorage(nextDb, baseCatalog.Q, baseCatalog.sections, questions.length)
    return { db: nextDb, msg }
  }, [baseCatalog, questions.length])

  const [db, setDb] = useState<StoredDb>(initialLoaded.db)
  const [notice, setNotice] = useState<StorageNoticeCode>(initialLoaded.msg)
  const [safe, setSafe] = useState<boolean>(true)
  const [transferStatus, setTransferStatus] = useState<string>('')
  const [currentDay, setCurrentDay] = useState<number>(() => day(Date.now()))

  const easterOpen = easterDay === currentDay
  const [initialRoute] = useState(() =>
    parseHashRoute(location.hash, baseCatalog.Q, Boolean(initialLoaded.db.last))
  )
  const [view, setView] = useState<ViewName>(initialRoute.view)
  const [filter, setFilter] = useState<ReviewFilter>(
    initialRoute.view === 'errors' && initialRoute.filter ? initialRoute.filter : 'wrong'
  )
  const [query, setQuery] = useState(initialRoute.view === 'errors' ? initialRoute.query : '')
  const [direction, setDirection] = useState<string>('')
  const [focusNextSignal, setFocusNextSignal] = useState<number>(0)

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
    return localizedQuestions.filter((q) => set.has(q.chapter))
  }, [localizedQuestions, activeChapters])

  const goal = Math.min(30, activePool.length)
  const info = useMemo(
    () => buildScopeSummary(scope, activeChapters, i18n),
    [scope, activeChapters, i18n]
  )

  const { map, daily, allDaily } = useMemo(
    () => computeProgress(localizedQuestions, Q, db.log, activeChapters, currentDay),
    [localizedQuestions, Q, db.log, activeChapters, currentDay]
  )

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

  const applyHashRoute = useCallback(() => {
    const parsed = parseHashRoute(location.hash, baseCatalog.Q, Boolean(dbRef.current.last))
    if (parsed.view === 'notFound') {
      setBuilderState(null)
      setSettingsOpen(false)
      setEasterDay(null)
    }
    if (parsed.view === 'errors') {
      if (parsed.query) {
        setBuilderState(null)
        setSettingsOpen(false)
      }
      if (parsed.filter) setFilter(parsed.filter)
      setQuery(parsed.query)
    }
    setView(parsed.view)
    setDirection('')
  }, [baseCatalog.Q])

  useEffect(() => {
    window.addEventListener('hashchange', applyHashRoute)
    return () => window.removeEventListener('hashchange', applyHashRoute)
  }, [applyHashRoute])

  useEffect(() => {
    clearStaleQuestionLink(view, query)
  }, [view, query])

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
        setDark(readInitialDark())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [Q, sections, questions.length, availableChapters, hasP1])

  useEffect(() => {
    let timer: number
    const refreshDay = () => {
      window.clearTimeout(timer)
      const now = Date.now()
      setCurrentDay(day(now))
      // Local midnight can be 23 or 25 hours away on daylight-saving days.
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      timer = window.setTimeout(refreshDay, midnight.getTime() - now)
    }
    refreshDay()
    document.addEventListener('visibilitychange', refreshDay)
    window.addEventListener('pageshow', refreshDay)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshDay)
      window.removeEventListener('pageshow', refreshDay)
    }
  }, [])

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
          commitDb({ ...dbRef.current, pins: merged.pins, log: merged.log })
          setTransferStatus(i18n.t('stats.importAdded', { count: merged.added }))
        } catch {
          setTransferStatus(i18n.t('stats.importError'))
        }
        target.value = ''
      })()
    }
    importEl.addEventListener('change', onChange)
    return () => importEl.removeEventListener('change', onChange)
  }, [Q, commitDb, i18n])

  const showDailyAchievement = useCallback(
    (log: StoredDb['log']) => {
      const today = day(Date.now())
      if (shownDay.current === today) return
      const total = countDaily(log, Q, availableChapters, today)
      if (maybeTriggerEasterEgg(total, today)) {
        shownDay.current = today
        setCurrentDay(today)
        setEasterDay(today)
      }
    },
    [Q, availableChapters]
  )

  const navigate = useCallback(
    (dest: ViewName, push = true) => {
      if (dest !== 'errors') setQuery('')
      if (dest !== 'stats') setTransferStatus('')
      setNotice('')
      setDirection('')
      setView(dest)
      if (push && dest !== 'quiz') syncHash(dest, filter)
      window.scrollTo(0, 0)
      if (view === 'quiz' && dest !== 'quiz') {
        showDailyAchievement(dbRef.current.log)
      }
    },
    [showDailyAchievement, filter, view]
  )

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev
      saveTheme(next)
      return next
    })
  }, [])

  const toggleFocus = useCallback(() => {
    const h1 = mainRef.current?.querySelector<HTMLElement>('h1')
    const top = h1?.getBoundingClientRect().top ?? 0
    const prevY = window.scrollY
    setFocusMode((prev) => {
      const next = !prev
      saveFocus(next)
      return next
    })
    requestAnimationFrame(() => {
      const nextH1 = mainRef.current?.querySelector<HTMLElement>('h1')
      if (prevY && nextH1) window.scrollBy(0, nextH1.getBoundingClientRect().top - top)
    })
  }, [])

  const begin = useCallback(
    ({
      pool,
      count = 5,
      label = i18n.t('labels.review'),
      exam = false,
      random = false,
      plan = null,
      chapter = null
    }: BeginOptions) => {
      if (!pool.length) return
      if (dbRef.current.run && !confirm(i18n.t('common.replaceRunConfirm'))) {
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
      setFocusNextSignal(0)
      setView('quiz')
      window.scrollTo(0, 0)
    },
    [commitDb, map, daily, currentDay, i18n]
  )

  const handleAnswer = useCallback(
    (choice: number, fromKeyboard: boolean) => {
      const r = dbRef.current.run
      if (!r) return
      const qid = r.list[r.i]
      if (
        qid === undefined ||
        !validChoice(qid, choice, Q) ||
        (!r.exam && r.answers[r.i] != null)
      ) {
        return
      }
      const nextAnswers = r.answers.slice()
      nextAnswers[r.i] = choice
      const nextLog = r.exam
        ? dbRef.current.log
        : [
            ...dbRef.current.log,
            { id: `${r.id}-${qid}`, q: qid, v: choice, t: Date.now(), run: r.id, exam: r.exam }
          ]
      setFocusNextSignal((prev) => (fromKeyboard ? prev + 1 : 0))
      commitDb({ ...dbRef.current, run: { ...r, answers: nextAnswers }, log: nextLog })
    },
    [Q, commitDb]
  )

  const handleMove = useCallback(
    (step: -1 | 1) => {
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
          setFocusNextSignal(0)
          setView('result')
          syncHash('result', filter, true)
          window.scrollTo(0, 0)
          showDailyAchievement(nextLog)
          return
        }
      }
      setFocusNextSignal(0)
      commitDb({ ...dbRef.current, run: { ...r, i: r.i + step } })
      setDirection(step === 1 ? 'forward' : 'backward')
      window.scrollTo(0, 0)
    },
    [commitDb, showDailyAchievement, filter]
  )

  const handleTogglePin = useCallback(
    (qid: number) => {
      if (!Q[qid]) return
      const nextPins = {
        ...dbRef.current.pins,
        [String(qid)]: { on: !dbRef.current.pins[String(qid)]?.on, t: Date.now() }
      }
      commitDb({ ...dbRef.current, pins: nextPins })
    },
    [Q, commitDb]
  )

  const handleCancelRun = useCallback(() => {
    if (!confirm(i18n.t('common.cancelRunConfirm'))) return
    commitDb({ ...dbRef.current, run: null })
  }, [commitDb, i18n])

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

  const isQuiz = view === 'quiz' && Boolean(db.run)
  const effectiveView: ViewName = view === 'quiz' && !db.run ? 'home' : view
  const currentQ = db.run ? Q[db.run.list[db.run.i] ?? -1] : undefined
  const currentAnswer = db.run ? db.run.answers[db.run.i] : undefined
  const quizDone = Boolean(db.run && !db.run.exam && currentAnswer !== undefined)

  useQuizShortcuts({
    active: isQuiz && !settingsOpen && !builderState && !easterOpen,
    optionCount: currentQ?.options.length ?? 0,
    done: quizDone,
    canPrev: Boolean(db.run?.exam && db.run.i > 0),
    canAdvance: Boolean((quizDone || db.run?.exam) && currentAnswer !== undefined),
    onAnswer: handleAnswer,
    onToggleFocus: toggleFocus,
    onPause: () => navigate('home'),
    onPrev: () => handleMove(-1),
    onNext: () => handleMove(1)
  })

  if (effectiveView === 'notFound') return <StatusPage kind="missing" i18n={i18n} />

  const noticeMsg =
    (!safe ? i18n.t('common.noStorage') : '') +
    (notice === 'recovered'
      ? i18n.t('common.recovered')
      : notice === 'loadError'
        ? i18n.t('common.loadError')
        : '')

  return (
    <>
      {(!isQuiz || !focusMode) && (
        <a
          className="absolute -top-[100px] left-2 z-3 p-2.5 bg-surface text-ink border border-line rounded-[8px] focus:top-3"
          href="#contenido"
          onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            mainRef.current?.focus()
            mainRef.current?.scrollIntoView()
          }}
        >
          {i18n.t('common.skip')}
        </a>
      )}
      {activePack === null && (
        <div className="px-4 bg-notice-bg text-ink text-center" role="status">
          {i18n.t('recovery.translation')}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setPacks((prev) => ({ ...prev, [lang]: undefined }))
            }}
          >
            {i18n.t('common.retry')}
          </button>
        </div>
      )}
      {noticeMsg && (
        <p className="py-2.5 px-4 bg-notice-bg text-ink mx-auto w-full text-center" role="status">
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
            focusNextSignal={focusNextSignal}
            isPinned={pinned}
            mainRef={mainRef}
            questionLang={questionLang}
            whyLang={whyLang}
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
              effectiveView === 'home'
                ? `wide ${CONTAINER_WIDE} flex-1 flex flex-col pb-[30px] min-[781px]:[@media(max-height:840px)]:pb-4 max-[781px]:pb-8`
                : effectiveView === 'stats'
                  ? `${CONTAINER_WIDE} flex-1 pb-11 max-[781px]:pb-8`
                  : `${CONTAINER_NARROW} flex-1 pb-11 max-[781px]:pb-8`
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
                allDailyCount={allDaily.size}
                map={map}
                run={db.run}
                info={info}
                chapterQuestions={chapterQuestions}
                isDue={due}
                isSeen={seen}
                isPinned={pinned}
                onStartDaily={() => begin({ pool: activePool, label: i18n.t('labels.quick') })}
                onResume={() => navigate('quiz')}
                onCancelRun={handleCancelRun}
                onCustomize={(ch) => setBuilderState({ chapter: ch ?? null, previous: db.plan })}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenEaster={() => setEasterDay(currentDay)}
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
                data={localizedQuestions}
                pool={activePool}
                filter={filter}
                query={query}
                hasRun={Boolean(db.run)}
                map={map}
                items={reviewItems}
                countFor={(f) => itemsOf(f).length}
                isSeen={seen}
                isPinned={pinned}
                questionLang={questionLang}
                whyLang={whyLang}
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
                onStartDaily={() => begin({ pool: activePool, label: i18n.t('labels.quick') })}
              />
            )}

            {effectiveView === 'exam' && (
              <ExamView
                poolLength={activePool.length}
                activeChapters={activeChapters}
                qty={qty}
                onSelectQty={(n) => {
                  setQty(n)
                  saveQty(n)
                }}
                onStartMock={(count) => {
                  const clamped = Math.min(count || qty, activePool.length)
                  setQty(clamped)
                  begin({
                    pool: activePool,
                    count: clamped,
                    label: i18n.t('labels.exam'),
                    exam: true
                  })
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
                onExport={() => {
                  exportProgressFile(dbRef.current.log, dbRef.current.pins)
                  setTransferStatus(i18n.t('stats.exportStarted'))
                }}
                onImport={() => document.getElementById('import')?.click()}
              />
            )}

            {effectiveView === 'result' && db.last && (
              <RecapView
                run={db.last}
                Q={Q}
                sections={sections}
                totalQuestions={localizedQuestions.length}
                isPinned={pinned}
                questionLang={questionLang}
                whyLang={whyLang}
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
                    label: i18n.t('labels.retryMisses'),
                    random: true
                  })
                }}
                onStartMock={(count) =>
                  begin({
                    pool: activePool,
                    count: Math.min(count, activePool.length),
                    label: i18n.t('labels.exam'),
                    exam: true
                  })
                }
                onEditPlan={(plan) => setBuilderState({ chapter: null, previous: plan })}
                onOpenChapter={(ch) => setBuilderState({ chapter: ch, previous: db.plan })}
                onStartDaily={() => begin({ pool: activePool, label: i18n.t('labels.quick') })}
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

      {easterOpen && (
        <EasterEggDialog
          daily={allDaily}
          map={map}
          goal={Math.min(30, questions.length)}
          dark={dark}
          onClose={() => setEasterDay(null)}
        />
      )}

      {builderState && (
        <BuilderDialog
          data={localizedQuestions}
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
          allQuestions={localizedQuestions}
          activePool={activePool}
          db={db}
          dailyCount={daily.size}
          onApplyDb={handleDevApply}
        />
      )}
    </>
  )
}
