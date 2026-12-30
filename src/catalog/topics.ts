import type { CatalogIndex, ChapterGroup, Question, SectionInfo } from '../types.ts'
import { normalize } from '../utils/format.ts'

export const TOPICS: Record<number, string> = {
  0: 'Introducción',
  1: 'Traducción relacional I',
  2: 'Traducción relacional II',
  3: 'Normalización',
  4: 'DW y OLAP',
  5: 'NoSQL',
  6: 'Vistas materializadas',
  7: 'Diseño físico',
  8: 'Fases de optimización',
  9: 'Selección, orden y proyección',
  10: 'Costes de join',
  11: 'Parámetros y tuning',
  12: 'Transacciones'
}

export const SECTION_NAMES: Record<string, string> = {
  6.4: 'Actualización de vistas',
  6.5: 'Reescritura de consultas',
  6.6: 'Selección de vistas materializadas',
  6.7: 'Ejemplo de selección de vistas',
  7.1: 'Tareas, criterios y dificultades',
  7.2: 'Catálogo',
  7.3: 'Estructuras de acceso',
  7.4: 'Tamaño de las estructuras',
  7.5: 'Costes de acceso',
  7.6: 'Elección de índices',
  8.1: 'Fases de optimización',
  8.2: 'Optimización semántica',
  8.3: 'Optimización sintáctica',
  8.4: 'Reglas de equivalencia',
  8.5: 'Optimización física',
  9.1: 'Resultados intermedios',
  9.2: 'Selección',
  9.3: 'Ordenación',
  9.4: 'Proyección',
  10.1: 'Estructura agrupada',
  10.2: 'Nested Loops',
  10.3: 'Hash Join',
  10.4: 'Sort-Match',
  10.5: 'Pipelining',
  11.1: 'Tablespaces',
  11.2: 'Parámetros',
  11.3: 'Índices de mapa de bits',
  11.4: 'Tuning',
  11.5: 'Ejemplo de selección de índices',
  12.1: 'Aislamiento',
  12.2: 'Control de concurrencia multiversión',
  12.3: 'Atomicidad y durabilidad',
  12.4: 'Transaction Chopping',
  12.5: 'Arquitecturas alternativas del gestor de transacciones'
}

export const GUIDE_DEFAULTS: { p1: number[]; p2: number[] } = {
  p1: [0, 1, 2, 3, 4, 5, 6],
  p2: [7, 8, 9, 10, 11, 12]
}

export const sectionCode = (q: Question): string => q.section.split(' ')[0] ?? q.section

export function buildCatalog(data: readonly Question[]): CatalogIndex {
  const Q: Record<number, Question> = Object.fromEntries(data.map((q) => [q.id, q]))
  const availableChapters = [...new Set(data.map((q) => q.chapter))].sort((a, b) => a - b)
  const hasP1 = availableChapters.some((k) => k < 6)
  const sections = new Map<string, SectionInfo>()
  for (const q of data) {
    const code = sectionCode(q)
    const existing = sections.get(code)
    if (!existing) {
      sections.set(code, { code, chapter: q.chapter, title: q.section, count: 1 })
    } else {
      existing.count++
    }
  }
  const chapterQuestions = new Map<number, Question[]>(
    availableChapters.map((k) => [k, data.filter((q) => q.chapter === k)])
  )
  const chapters: ChapterGroup[] = availableChapters.map((k) => ({
    k,
    parts: [...sections.values()].filter((s) => s.chapter === k)
  }))
  const searchIndex: Array<[Question, string]> = data.map((q) => [
    q,
    normalize(
      [
        TOPICS[q.chapter] ?? '',
        SECTION_NAMES[sectionCode(q)] ?? '',
        q.section,
        q.question,
        ...q.options
      ].join(' ')
    )
  ])
  return { Q, availableChapters, hasP1, sections, chapterQuestions, chapters, searchIndex }
}
