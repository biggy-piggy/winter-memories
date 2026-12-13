import type { Catalog, Id } from '../contracts/model'

type Names = { ru: string; en: string; aliases?: string[] }

function normalize(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\u0304/g, '') // Allow romanized long vowels without macrons.
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\s\p{P}]+/gu, '')
}

function variants(record: Names) {
  return [record.ru, record.en, ...(record.aliases ?? [])].map(normalize)
}

export function matchesName(record: Names, query: string) {
  const needle = normalize(query)
  return variants(record).some((name) => name.includes(needle))
}

const indexes = new WeakMap<Catalog, Map<Id, string[]>>()

export function search(catalog: Catalog, query: string): Id[] {
  let index = indexes.get(catalog)
  if (!index) {
    index = new Map(catalog.works.map((work) => [work.id, variants(work)]))
    for (const edition of catalog.editions) {
      index.get(edition.workId)?.push(...variants(edition))
    }
    indexes.set(catalog, index)
  }
  const needle = normalize(query)
  const ids: Id[] = []
  for (const [id, names] of index) {
    if (names.some((name) => name.includes(needle))) ids.push(id)
  }
  return ids
}
