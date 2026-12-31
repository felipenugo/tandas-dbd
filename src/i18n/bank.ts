import { sectionCode } from '../catalog/topics.ts'
import type { BankLocalePack, Question } from '../types.ts'
import { normalize } from '../utils/format.ts'
import type { I18nController, LangCode } from './index.ts'

export function applyBankPack(base: readonly Question[], pack?: BankLocalePack | null): Question[] {
  if (!pack) return base.slice()
  return base.map((q) => {
    const ov = pack[String(q.id)]
    if (!ov) return q
    return {
      ...q,
      question: ov.question ?? q.question,
      options: ov.options ?? q.options,
      why: ov.why ?? q.why
    }
  })
}

export function createFetchBankPack(
  baseUrl: string
): (lang: LangCode) => Promise<BankLocalePack | null> {
  const cache = new Map<LangCode, BankLocalePack>()
  return async (lang: LangCode): Promise<BankLocalePack | null> => {
    const cached = cache.get(lang)
    if (cached) return cached
    try {
      const url = new URL(`../data/bank/${lang}.json`, baseUrl)
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
      if (!res.ok) return null
      const data: unknown = await res.json()
      if (!data || typeof data !== 'object' || Array.isArray(data)) return null
      const pack = data as BankLocalePack
      cache.set(lang, pack)
      return pack
    } catch {
      return null
    }
  }
}

export function buildLocalizedSearchIndex(
  localized: readonly Question[],
  base: readonly Question[],
  i18n: I18nController
): Array<[Question, string]> {
  const baseById = new Map(base.map((q) => [q.id, q]))
  return localized.map((q) => {
    const code = sectionCode(q)
    const orig = baseById.get(q.id)
    const parts = [
      i18n.topicName(q.chapter),
      i18n.sectionTitle(code, q.section),
      code,
      q.question,
      ...q.options
    ]
    if (orig && orig !== q) {
      parts.push(orig.question, ...orig.options)
    }
    return [q, normalize(parts.join(' '))]
  })
}
