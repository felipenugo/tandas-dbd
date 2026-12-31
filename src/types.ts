export interface Question {
  id: number
  chapter: number
  section: string
  question: string
  options: string[]
  answer: number
  why: string
  ref: string
  page: number
}

export interface QuestionOverlay {
  question?: string
  options?: string[]
  why?: string
}

export type BankLocalePack = Record<string, QuestionOverlay>

export interface Attempt {
  id: string
  q: number
  v: number
  t: number
  run: string
  exam: boolean
}

export interface PinEntry {
  on: boolean
  t: number
}

export interface QuizPlan {
  codes: string[]
  size: number | 'all'
}

export interface QuizRun {
  id: string
  list: number[]
  i: number
  label: string
  exam: boolean
  answers: number[]
  started: number
  chapter?: number
  plan?: QuizPlan
}

export interface StoredDb {
  log: Attempt[]
  pins: Record<string, PinEntry>
  run: QuizRun | null
  last?: QuizRun
  plan?: QuizPlan
}

export interface ExportPayload {
  version: 1
  log: Attempt[]
  pins: Record<string, PinEntry>
}

export type ScopeMode = 'all' | 'p1' | 'p2' | 'custom'

export interface ScopeConfig {
  mode: ScopeMode
  p1: number[]
  p2: number[]
  custom: number[]
}

export interface ScopeSummary {
  mode: ScopeMode
  name: string
  short: string
  range: string
  rangeText: string
}

export interface ProgressEntry {
  n: number
  hits: number
  streak: number
  last: number
  due: number
  fail: boolean
  first: number | null
  choice?: number
}

export type ProgressMap = Record<number, ProgressEntry>

export interface ProgressSnapshot {
  map: ProgressMap
  daily: Set<number>
  allDaily: Set<number>
  current: number
}

export interface SectionInfo {
  code: string
  chapter: number
  title: string
  count: number
}

export interface ChapterGroup {
  k: number
  parts: SectionInfo[]
}

export interface CatalogIndex {
  Q: Record<number, Question>
  availableChapters: number[]
  hasP1: boolean
  sections: Map<string, SectionInfo>
  chapterQuestions: Map<number, Question[]>
  chapters: ChapterGroup[]
  searchIndex: Array<[Question, string]>
}

export interface Totals {
  viewed: number
  retained: number
  hits: number
  attempts: number
  total: number
}

export type LoadStage = 'normal' | 'goal' | 'overload' | 'critical' | 'legend'

export type IconKey =
  | 'download'
  | 'upload'
  | 'home'
  | 'back'
  | 'pin'
  | 'score'
  | 'book'
  | 'close'
  | 'yes'
  | 'test'
  | 'play'
  | 'loop'
  | 'share'
  | 'headphones'
  | 'external'

export type StampKind = 'wrong' | 'due' | 'pins' | 'all' | 'search'

export type ReviewFilter = 'wrong' | 'due' | 'pins' | 'all'

export type ViewName = 'home' | 'errors' | 'exam' | 'stats' | 'quiz' | 'result' | 'notFound'
