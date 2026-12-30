import { useI18n } from '../i18n/I18nProvider.tsx'
import { Icon, SlidersIcon, StackSvg } from '../components/Icons.tsx'
import { ScopePill } from '../components/Shell.tsx'
import { BTN_HOVER, BTN_PRIMARY, SUBHEAD, TRACK } from '../components/ui.ts'
import { BRASA_THRESHOLD, getEntry, loadStage } from '../state/progress.ts'
import { chapterRangeLabel } from '../state/scope.ts'
import type { ProgressMap, Question, QuizRun, ReviewFilter, ScopeSummary } from '../types.ts'

export function HomeView({
  pool,
  activeChapters,
  goal,
  daily,
  allDailyCount,
  map,
  run,
  info,
  chapterQuestions,
  isDue,
  isSeen,
  isPinned,
  onStartDaily,
  onResume,
  onCancelRun,
  onCustomize,
  onOpenSettings,
  onOpenFilter,
  onOpenEaster
}: {
  pool: readonly Question[]
  activeChapters: readonly number[]
  goal: number
  daily: ReadonlySet<number>
  allDailyCount: number
  map: ProgressMap
  run: QuizRun | null
  info: ScopeSummary
  chapterQuestions: ReadonlyMap<number, Question[]>
  isDue: (q: Question) => boolean
  isSeen: (q: Question) => boolean
  isPinned: (q: Question) => boolean
  onStartDaily: () => void
  onResume: () => void
  onCancelRun: () => void
  onCustomize: (chapter?: number) => void
  onOpenSettings: () => void
  onOpenFilter: (filter: ReviewFilter) => void
  onOpenEaster: () => void
}) {
  const i18n = useI18n()
  const ids = [...daily]
  const count = ids.length
  const h = ids.filter((k) => !getEntry(map, k).fail).length
  const left = pool.filter((q) => !isSeen(q)).length
  const stage = allDailyCount >= BRASA_THRESHOLD ? 'legend' : loadStage(count, goal)
  const groupsCount = Math.ceil(goal / 5)
  const todayLabel = i18n.formatDate(Date.now(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })
  const statusLine = !count
    ? i18n.t('home.statusEmpty', { range: chapterRangeLabel(activeChapters, i18n) })
    : i18n.t('home.statusProgress', {
        hits: i18n.plural('correct', h),
        pending: count - h
      })

  return (
    <div className="grid grid-cols-2 gap-(--home-gap) max-[781px]:block">
      <section className="min-w-0">
        <div
          className={`hero${stage !== 'normal' ? ' ' + stage : ''} bg-hero-bg text-white p-[clamp(24px,3vw,34px)] rounded-[24px] min-[781px]:[@media(max-height:840px)]:py-6 max-[781px]:rounded-[18px] max-[781px]:p-[22px] max-[365px]:p-[17px]`}
        >
          <div className={SUBHEAD}>
            <b>{i18n.t('home.goalTitle')}</b>
            <time className="text-[#dbe5f6] max-[450px]:text-[0.84rem]">{todayLabel}</time>
          </div>
          <div className="flex items-center justify-between mt-[9px] mb-[15px] min-[781px]:[@media(max-height:840px)]:mt-1.5 min-[781px]:[@media(max-height:840px)]:mb-3 max-[450px]:mt-2.5 max-[450px]:mb-3.5">
            <h1 className="text-[clamp(3.35rem,6.6vw,5.3rem)] m-0 leading-[1.07] font-bold whitespace-nowrap tracking-[-0.04em] max-[450px]:text-[clamp(2.6rem,14vw,4.1rem)]">
              {count}
              <span className="text-[0.42em] text-[#bed0e6] font-medium"> / {goal}</span>
            </h1>
            {stage === 'legend' ? (
              <button
                type="button"
                className="stack-btn"
                data-a="easter-egg"
                aria-label={
                  i18n.t('easter.inspectAria') + ' · ' + i18n.plural('question', allDailyCount)
                }
                title={i18n.t('easter.inspectAria')}
                aria-haspopup="dialog"
                onClick={onOpenEaster}
              >
                <StackSvg count={allDailyCount} goal={goal} className="w-full max-w-none block" />
              </button>
            ) : (
              <StackSvg count={count} goal={goal} />
            )}
          </div>
          <div
            aria-hidden="true"
            className="flex gap-[clamp(6px,1vw,12px)] mb-3.5 min-[781px]:[@media(max-height:840px)]:mb-2.5"
          >
            {Array.from({ length: groupsCount }, (_, i) => {
              const cells = Math.min(5, goal - i * 5)
              return (
                <span key={i} className="flex-1 flex gap-[3px] max-[365px]:gap-[2px]">
                  {Array.from({ length: cells }, (_cell, j) => {
                    const r = ids[i * 5 + j]
                    const state =
                      r !== undefined
                        ? getEntry(map, r).fail
                          ? 'bg-[#e3657d]'
                          : 'bg-[#49c496]'
                        : 'bg-[#415474]'
                    return (
                      <i
                        key={j}
                        className={`flex-1 h-[25px] rounded-[3px] max-[781px]:h-[21px] ${state}`}
                      />
                    )
                  })}
                </span>
              )
            })}
          </div>
          <p className="text-[#dbe5f6] max-[781px]:text-[0.94rem]">{statusLine}</p>
          <button
            type="button"
            className={`${BTN_PRIMARY} mt-5 font-[780] min-h-[56px] min-[781px]:[@media(max-height:840px)]:mt-2 max-[781px]:mt-3 max-[450px]:text-[1rem]`}
            onClick={run ? onResume : onStartDaily}
          >
            <Icon name="play" filled />
            {run
              ? i18n.t('home.continueRun', {
                  label: i18n.runLabel(run.label, run.chapter).toLowerCase(),
                  current: run.i + 1,
                  total: run.list.length
                })
              : count >= goal
                ? i18n.t('home.practiceMore')
                : i18n.t('home.startFive')}
          </button>
          <button
            type="button"
            className="w-full mt-2.5 border border-[#536985] text-[#f2f6ff] text-[0.95rem] hover:bg-[#2c4364] hover:text-white"
            aria-haspopup="dialog"
            onClick={() => onCustomize()}
          >
            <SlidersIcon />
            {i18n.t('home.customize')}
          </button>
          {run && (
            <div className="mt-2 text-center">
              <button
                type="button"
                className="min-h-[44px] py-1.5 px-3 text-[0.86rem] font-semibold text-[#b8cbe6] hover:bg-[#ffffff1a] hover:text-white"
                onClick={onCancelRun}
              >
                {i18n.t('home.discardRun')}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 mt-4 max-[781px]:gap-[9px]">
          <button
            type="button"
            className={`flex-1 border border-line bg-surface text-left justify-start gap-3 p-3.5 leading-[1.5] [&_svg]:text-blue min-[781px]:[@media(max-height:840px)]:py-2.5 max-[781px]:py-3 max-[781px]:px-1.5 max-[781px]:gap-2 max-[450px]:text-[0.93rem] max-[365px]:[&_svg]:hidden ${BTN_HOVER}`}
            onClick={() => onOpenFilter('due')}
          >
            <Icon name="loop" />
            <span>
              {i18n.t('home.dueTitle')}
              <small className="mt-0.5 max-[450px]:text-[0.84rem]">
                {i18n.plural('review', pool.filter(isDue).length)}
              </small>
            </span>
          </button>
          <button
            type="button"
            className={`flex-1 border border-line bg-surface text-left justify-start gap-3 p-3.5 leading-[1.5] [&_svg]:text-blue min-[781px]:[@media(max-height:840px)]:py-2.5 max-[781px]:py-3 max-[781px]:px-1.5 max-[781px]:gap-2 max-[450px]:text-[0.93rem] max-[365px]:[&_svg]:hidden ${BTN_HOVER}`}
            onClick={() => onOpenFilter('pins')}
          >
            <Icon name="pin" />
            <span>
              {i18n.t('home.pinsTitle')}
              <small className="mt-0.5 max-[450px]:text-[0.84rem]">
                {i18n.plural('question', pool.filter(isPinned).length)}
              </small>
            </span>
          </button>
        </div>

        <div className="mt-7 max-w-[55ch] text-muted min-[781px]:[@media(max-height:840px)]:mt-[19px] max-[781px]:mt-6">
          <h2 className="text-ink max-[781px]:mt-0 max-[781px]:mb-[3px]">
            {i18n.t('home.seenHeading', { seen: pool.length - left, total: pool.length })}
          </h2>
          <p className="max-[781px]:m-0 max-[450px]:text-[0.95rem]">
            {left ? i18n.t('home.seenOngoing') : i18n.t('home.seenDone')}
          </p>
        </div>
      </section>

      <section className="min-w-0 max-[781px]:mt-[26px]">
        <div className={SUBHEAD}>
          <h2 className="m-0 max-[365px]:text-[1.04rem]">{i18n.t('home.topicsTitle')}</h2>
          <ScopePill info={info} onOpen={onOpenSettings} />
        </div>
        {activeChapters.map((k) => {
          const all = chapterQuestions.get(k) ?? []
          const v = all.filter(isSeen).length
          const width = all.length ? (100 * v) / all.length : 0
          return (
            <button
              key={k}
              type="button"
              className={`font-[740] flex gap-3.5 py-4 px-2.5 -mx-2.5 w-[calc(100%+20px)] border-b border-line rounded-[12px] text-left justify-start leading-[1.32] max-[781px]:mx-0 max-[781px]:w-full max-[781px]:px-0.5 max-[781px]:rounded-none ${BTN_HOVER}`}
              aria-haspopup="dialog"
              aria-description={i18n.t('home.topicDesc')}
              onClick={() => onCustomize(k)}
            >
              <span className="text-[0.89rem] font-[650] text-blue bg-blue-soft grid place-items-center w-[37px] h-[37px] rounded-[11px] shrink-0">
                {String(k).padStart(2, '0')}
              </span>
              <span className="flex-1 min-w-0">
                {i18n.topicName(k)}
                <span className={`${TRACK} mt-2 h-1`}>
                  <i className="block bg-blue h-full" style={{ width: `${width}%` }} />
                </span>
              </span>
              <span
                title={i18n.t('home.topicsLegend')}
                className="block text-muted text-[0.875rem] font-medium leading-[1.45] text-right min-w-[54px]"
              >
                {v} / {all.length}
              </span>
            </button>
          )
        })}
      </section>
    </div>
  )
}
