import { useEffect, useMemo, useRef, useState } from 'react'
import { sectionCode } from '../catalog/topics.ts'
import { useI18n } from '../i18n/I18nProvider.tsx'
import { compactRange } from '../state/scope.ts'
import { validPlan } from '../state/storage.ts'
import type { ChapterGroup, Question, QuizPlan, ScopeConfig, SectionInfo } from '../types.ts'
import { Icon } from './Icons.tsx'
import { ModalDialog } from './ModalDialog.tsx'
import { BTN_HOVER, SUBHEAD } from './ui.ts'

const SIZES: ReadonlyArray<number | 'all'> = [5, 10, 20, 'all']

function readSize(value: string | number, total: number): { amount: number; invalid: boolean } {
  if (!total) return { amount: 0, invalid: false }
  if (value === 'all') return { amount: total, invalid: false }
  const s = String(value)
  const n = /^[0-9]+$/.test(s) ? Number(s) : 0
  return { amount: n, invalid: n < 1 || n > total }
}

function ChapterCheckbox({
  checked,
  indeterminate,
  ariaLabel,
  onChange
}: {
  checked: boolean
  indeterminate: boolean
  ariaLabel: string
  onChange: (nextChecked: boolean) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.checked)}
    />
  )
}

export interface BuilderStartOptions {
  pool: Question[]
  count: number
  label: string
  plan: QuizPlan
  chapter: number | null
}

export function BuilderDialog({
  data,
  chapters,
  chapterQuestions,
  sections,
  activeChapters,
  scope,
  chapter,
  previous,
  onStart,
  onClose
}: {
  data: readonly Question[]
  chapters: readonly ChapterGroup[]
  chapterQuestions: ReadonlyMap<number, Question[]>
  sections: ReadonlyMap<string, SectionInfo>
  activeChapters: readonly number[]
  scope: ScopeConfig
  chapter?: number | null
  previous?: QuizPlan
  onStart: (opts: BuilderStartOptions) => void
  onClose: () => void
}) {
  const i18n = useI18n()
  const visibleChapters = useMemo(() => {
    const activeSet = new Set(activeChapters)
    if (chapter != null) activeSet.add(chapter)
    return chapters.filter((g) => activeSet.has(g.k))
  }, [activeChapters, chapter, chapters])

  const visibleKeys = useMemo(() => visibleChapters.map((g) => g.k), [visibleChapters])
  const p2Subset = useMemo(
    () => visibleKeys.filter((k) => scope.p2.includes(k)),
    [visibleKeys, scope.p2]
  )
  const visibleCodes = useMemo(
    () => new Set(visibleChapters.flatMap((g) => g.parts.map((s) => s.code))),
    [visibleChapters]
  )
  const visibleTotal = useMemo(
    () => visibleChapters.reduce((sum, g) => sum + (chapterQuestions.get(g.k)?.length ?? 0), 0),
    [visibleChapters, chapterQuestions]
  )

  const initialSelected = useMemo(() => {
    const chapterEntry = chapter != null ? chapters.find((g) => g.k === chapter) : undefined
    if (chapterEntry) return new Set(chapterEntry.parts.map((s) => s.code))
    if (validPlan(previous, sections, data.length)) {
      return new Set(previous.codes.filter((c) => visibleCodes.has(c)))
    }
    return new Set<string>()
  }, [chapter, chapters, data.length, previous, sections, visibleCodes])

  const initialSizeState = useMemo<{ size: number | 'all' | 'other'; custom: string }>(() => {
    if (chapter == null && validPlan(previous, sections, data.length)) {
      if (previous.size === 'all' || SIZES.includes(previous.size)) {
        return { size: previous.size, custom: '' }
      }
      return { size: 'other', custom: String(previous.size) }
    }
    return { size: 5, custom: '' }
  }, [chapter, data.length, previous, sections])

  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(initialSelected)
  const [size, setSize] = useState<number | 'all' | 'other'>(initialSizeState.size)
  const [customSize, setCustomSize] = useState<string>(initialSizeState.custom)
  const [expanded, setExpanded] = useState<Set<number>>(() => {
    if (chapter != null) return new Set([chapter])
    const partial = visibleChapters.filter((g) => {
      const n = g.parts.filter((s) => initialSelected.has(s.code)).length
      return n > 0 && n < g.parts.length
    })
    return partial.length === 1 && partial[0] ? new Set([partial[0].k]) : new Set()
  })

  const dialogRef = useRef<HTMLDialogElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const totalSelected = useMemo(() => {
    let sum = 0
    for (const code of selectedCodes) {
      sum += sections.get(code)?.count ?? 0
    }
    return sum
  }, [selectedCodes, sections])

  const effectiveSize: number | 'all' | 'other' =
    totalSelected > 0 && typeof size === 'number' && size > totalSelected ? 'all' : size
  const { amount, invalid } = readSize(
    effectiveSize === 'other' ? customSize.trim() : effectiveSize,
    totalSelected
  )

  const p2Set = useMemo(() => new Set(p2Subset), [p2Subset])
  const isP2Exact = visibleChapters.every((g) => {
    const checkedParts = g.parts.filter((s) => selectedCodes.has(s.code)).length
    return p2Set.has(g.k) ? checkedParts === g.parts.length : checkedParts === 0
  })

  function toggleChapter(group: ChapterGroup, nextChecked: boolean): void {
    setSelectedCodes((prev) => {
      const next = new Set(prev)
      for (const part of group.parts) {
        if (nextChecked) next.add(part.code)
        else next.delete(part.code)
      }
      return next
    })
  }

  function togglePart(code: string): void {
    setSelectedCodes((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }

  function toggleExpand(k: number, btn: HTMLButtonElement): void {
    setExpanded((prev) => {
      const next = new Set(prev)
      const opening = !next.has(k)
      if (opening) next.add(k)
      else next.delete(k)
      if (opening) {
        requestAnimationFrame(() => {
          const list = listRef.current
          const parent = btn.parentElement
          if (!list || !parent) return
          const area = list.getBoundingClientRect()
          const bounds = parent.getBoundingClientRect()
          if (bounds.bottom > area.bottom || bounds.top < area.top) {
            list.scrollTop += bounds.top - area.top
          }
        })
      }
      return next
    })
  }

  function handleBulk(mode: 'core' | 'all' | 'reset'): void {
    if (mode === 'all') {
      setSelectedCodes(new Set(visibleCodes))
      return
    }
    if (mode === 'core') {
      const next = new Set<string>()
      for (const g of visibleChapters) {
        if (p2Set.has(g.k)) for (const p of g.parts) next.add(p.code)
      }
      setSelectedCodes(next)
      return
    }
    setSelectedCodes(new Set())
    setCustomSize('')
    setSize(5)
  }

  function handleStart(): void {
    if (!totalSelected || invalid) return
    const codes = [...selectedCodes]
    const pool = data.filter((q) => selectedCodes.has(sectionCode(q)))
    const first = pool[0]
    if (!first) return
    const singleChapter = pool.every((q) => q.chapter === first.chapter)
    const label = singleChapter
      ? i18n.topicName(first.chapter) || i18n.t('labels.custom')
      : i18n.t('labels.custom')
    onStart({
      pool,
      count: amount,
      label,
      plan: { codes, size: effectiveSize === 'all' ? 'all' : amount },
      chapter: singleChapter ? first.chapter : null
    })
    dialogRef.current?.close()
  }

  const showP2Btn = p2Subset.length > 0 && p2Subset.length < visibleChapters.length
  const availabilityText = invalid
    ? totalSelected === 1
      ? i18n.t('builder.onlyOne')
      : i18n.t('builder.chooseRange', { total: totalSelected })
    : i18n.plural('available', totalSelected)

  const bulkBtnBase = `min-h-[44px] text-[0.9rem] px-3 py-1.5 disabled:opacity-50 max-[365px]:text-[0.86rem] [@media(max-height:440px)_and_(min-width:550px)]:text-[0.86rem] [@media(max-height:440px)_and_(min-width:550px)]:px-2 ${BTN_HOVER}`

  return (
    <ModalDialog
      title={i18n.t('builder.title')}
      titleId="builder-title"
      dialogRef={dialogRef}
      onClose={onClose}
    >
      <div className="flex items-center gap-1 px-(--gutter) pb-1.5 border-b border-line flex-none [@media(max-height:440px)_and_(min-width:550px)]:py-0.5">
        {showP2Btn && (
          <button
            type="button"
            className={`${bulkBtnBase} -ml-3 text-blue [@media(max-height:440px)_and_(min-width:550px)]:-ml-2 ${
              isP2Exact ? 'bg-accent-bg' : ''
            }`}
            aria-pressed={isP2Exact}
            aria-label={i18n.t('builder.p2Aria', { range: compactRange(p2Subset, i18n) })}
            onClick={() => handleBulk('core')}
          >
            {i18n.t('builder.p2Btn', { range: compactRange(p2Subset, i18n) })}
          </button>
        )}
        <button
          type="button"
          className={`${bulkBtnBase} text-blue ${!showP2Btn ? '-ml-3 ' : ''}${
            totalSelected === visibleTotal ? 'bg-accent-bg' : ''
          }`}
          aria-pressed={totalSelected === visibleTotal}
          aria-label={i18n.t('builder.allAria')}
          onClick={() => handleBulk('all')}
        >
          {i18n.t('builder.all')}
        </button>
        <button
          type="button"
          className={`${bulkBtnBase} ml-auto -mr-2.5 text-muted`}
          disabled={!totalSelected && !customSize}
          onClick={() => handleBulk('reset')}
        >
          {i18n.t('builder.reset')}
        </button>
      </div>

      <div
        ref={listRef}
        className="pick-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scroll-padding-block:5px] [@media(max-height:520px)]:min-h-[56px]"
        role="group"
        aria-label={i18n.t('builder.treeAria')}
      >
        {visibleChapters.map((group) => {
          const chTotal = chapterQuestions.get(group.k)?.length ?? 0
          const checkedParts = group.parts.filter((s) => selectedCodes.has(s.code))
          const chCount = checkedParts.reduce((sum, s) => sum + s.count, 0)
          const isAll = chCount === chTotal && chTotal > 0
          const isIndeterminate = chCount > 0 && chCount < chTotal
          const isOpen = expanded.has(group.k)
          const hasSelection = isAll || isIndeterminate
          return (
            <div
              key={group.k}
              className={`flex flex-wrap items-center border-b border-line last:border-0 ${
                hasSelection ? 'bg-tint' : ''
              }`}
            >
              <label className="flex items-center self-stretch justify-center min-w-[44px] min-h-[clamp(52px,7.8dvh,64px)] [@media(max-height:520px)]:min-h-[52px] ml-[calc(var(--gutter)-12px)] cursor-pointer hover:bg-tint">
                <ChapterCheckbox
                  checked={isAll}
                  indeterminate={isIndeterminate}
                  ariaLabel={i18n.t('builder.wholeAria', {
                    k: group.k,
                    name: i18n.topicName(group.k)
                  })}
                  onChange={(nextChecked) => toggleChapter(group, nextChecked)}
                />
              </label>
              <button
                type="button"
                className={`flex-1 min-w-0 flex items-center text-left gap-3 py-3 pr-(--gutter) pl-0 min-h-[55px] leading-[1.35] font-[720] rounded-[8px] [scroll-margin-block:6px] max-[600px]:text-[0.94rem] max-[600px]:gap-[7px] max-[365px]:text-[0.89rem] max-[365px]:gap-1 [@media(max-height:440px)_and_(min-width:550px)]:text-[0.91rem] [@media(max-height:440px)_and_(min-width:550px)]:gap-1.5 ${BTN_HOVER}`}
                aria-expanded={isOpen}
                aria-controls={`parts-${group.k}`}
                onClick={(e) => toggleExpand(group.k, e.currentTarget)}
              >
                <span className="text-[0.875rem] text-blue min-w-[21px]">{group.k}</span>
                <span className="flex-1 min-w-0">
                  {i18n.topicName(group.k)}
                  {isIndeterminate && !isOpen && (
                    <small className="text-blue font-[680] wrap-anywhere mt-[3px] text-[0.8rem]">
                      {checkedParts.map((p) => p.code).join(' · ')}
                    </small>
                  )}
                </span>
                <span
                  className={`text-[0.86rem] ${hasSelection ? 'text-blue font-[750]' : 'text-muted font-semibold'}`}
                  aria-label={i18n.t('builder.tallyAria', { selected: chCount, total: chTotal })}
                >
                  {chCount ? `${chCount}/${chTotal}` : chTotal}
                </span>
                <span
                  className={`inline-flex w-[17px] shrink-0 text-muted transition-transform duration-150 ${
                    isOpen ? 'rotate-90' : '-rotate-90'
                  }`}
                >
                  <Icon name="back" />
                </span>
              </button>
              <div
                id={`parts-${group.k}`}
                className="w-full pt-[3px] pb-[9px] bg-surface"
                hidden={!isOpen}
              >
                {group.parts.map((s) => {
                  const isChecked = selectedCodes.has(s.code)
                  return (
                    <label
                      key={s.code}
                      className="flex items-center gap-3 py-2.5 pr-[calc(var(--gutter)+29px)] pl-[calc(var(--gutter)+31px)] cursor-pointer text-[0.94rem] leading-[1.4] min-h-[46px] [scroll-margin-block:6px] hover:bg-tint max-[600px]:px-[calc(var(--gutter)+18px)] max-[600px]:pr-[calc(var(--gutter)+24px)] max-[600px]:gap-[9px] max-[365px]:text-[0.86rem] [@media(max-height:440px)_and_(min-width:550px)]:pl-6 [@media(max-height:440px)_and_(min-width:550px)]:pr-[18px] [@media(max-height:440px)_and_(min-width:550px)]:text-[0.89rem] [@media(max-height:440px)_and_(min-width:550px)]:gap-2"
                    >
                      <input
                        type="checkbox"
                        value={s.code}
                        checked={isChecked}
                        onChange={() => togglePart(s.code)}
                      />
                      <span
                        className={`text-[0.875rem] text-blue min-w-[29px] ${
                          isChecked ? 'font-extrabold' : 'font-[650]'
                        }`}
                      >
                        {s.code}
                      </span>
                      <span className="flex-1 min-w-0" title={s.title}>
                        {i18n.sectionTitle(s.code, s.title)}
                      </span>
                      <span className="text-[0.86rem] text-muted font-semibold">{s.count}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <div className="builder-foot flex-none px-(--gutter) pt-4 pb-[calc(20px+env(safe-area-inset-bottom))] border-t border-line max-[600px]:pt-3 max-[600px]:pb-[calc(14px+env(safe-area-inset-bottom))] [@media(max-height:520px)]:py-1.5">
        <div
          className={`${SUBHEAD} [@media(max-height:440px)_and_(min-width:550px)]:gap-1 [@media(max-height:440px)_and_(min-width:550px)]:flex-wrap [@media(max-height:440px)_and_(min-width:550px)]:text-[0.92rem]`}
        >
          <b>{i18n.t('builder.questionsLabel')}</b>
          <span
            id="available"
            role="status"
            className={`text-[0.875rem] [@media(max-height:440px)_and_(min-width:550px)]:text-[0.81rem] ${
              invalid ? 'text-red' : 'text-muted'
            }`}
          >
            {availabilityText}
          </span>
        </div>
        <div
          className="amount flex items-center gap-1.5 my-2.5 mb-[15px] max-[600px]:my-2 max-[600px]:mb-3 [@media(max-height:520px)]:my-[5px]"
          role="group"
          aria-label={i18n.t('builder.countAria')}
        >
          {SIZES.map((n) => {
            const pressed = Boolean(totalSelected && String(n) === String(effectiveSize))
            return (
              <button
                key={String(n)}
                type="button"
                data-size={String(n)}
                className={`${n === 'all' ? 'flex-[1.35]' : 'flex-1'} min-w-0 h-[46px] p-0 rounded-[11px] border font-[650] text-center max-[365px]:text-[0.9rem] disabled:opacity-50 ${
                  pressed
                    ? 'text-blue bg-accent-bg border-blue'
                    : `border-line text-ink bg-transparent ${BTN_HOVER}`
                }`}
                disabled={!totalSelected || (n !== 'all' && n > totalSelected)}
                aria-pressed={pressed}
                onClick={() => {
                  setCustomSize('')
                  setSize(n)
                }}
              >
                {n === 'all' ? i18n.t('builder.sizeAll') : n}
              </button>
            )
          })}
          <input
            type="text"
            inputMode="numeric"
            enterKeyHint="done"
            id="custom-size"
            placeholder={i18n.t('builder.otherPlaceholder')}
            aria-label={i18n.t('builder.otherAria')}
            aria-describedby="available"
            aria-invalid={invalid}
            disabled={!totalSelected}
            autoComplete="off"
            value={customSize}
            className={`flex-[1.35] min-w-0 h-[46px] p-0 rounded-[11px] border font-[650] text-center placeholder:text-muted placeholder:opacity-100 placeholder:font-[550] focus-visible:outline-offset-1 disabled:opacity-50 ${
              invalid
                ? 'border-red text-red bg-transparent focus-visible:outline-red'
                : customSize
                  ? 'text-blue bg-accent-bg border-blue'
                  : 'border-line text-ink bg-transparent'
            }`}
            onChange={(e) => {
              setCustomSize(e.target.value)
              setSize('other')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleStart()
              }
            }}
          />
        </div>
        <button
          type="button"
          className="w-full min-h-[54px] font-[780] text-[1.05rem] bg-orange text-[#152139] hover:bg-[#ffa87c] hover:text-[#152139] focus-visible:outline-[3px] focus-visible:outline-[#152139] focus-visible:-outline-offset-[5px] disabled:opacity-100 disabled:bg-tint disabled:text-muted max-[600px]:text-[1rem] [@media(max-height:520px)]:min-h-[44px] [@media(max-height:440px)_and_(min-width:550px)]:text-[0.92rem] [@media(max-height:440px)_and_(min-width:550px)]:p-2"
          disabled={!totalSelected || invalid}
          onClick={handleStart}
        >
          {!totalSelected
            ? i18n.t('builder.goSelectPrompt')
            : invalid
              ? i18n.t('builder.goInvalid')
              : i18n.t('builder.goStart', { questions: i18n.plural('question', amount) })}
        </button>
      </div>
    </ModalDialog>
  )
}
