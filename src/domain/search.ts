import type { Catalog, Id } from '../contracts/model'

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\s\p{P}]+/gu, '')
}

export function matchesName(record: { ru: string; en: string; aliases?: string[] }, query: string) {
  const needle = normalize(query)
  return [record.ru, record.en, ...(record.aliases ?? [])].some((name) =>
    normalize(name).includes(needle),
  )
}

export function search(catalog: Catalog, query: string): Id[] {
  const matching = new Set(
    catalog.editions.filter((e) => matchesName(e, query)).map((e) => e.workId),
  )
  return catalog.works.filter((w) => matching.has(w.id) || matchesName(w, query)).map((w) => w.id)
}
