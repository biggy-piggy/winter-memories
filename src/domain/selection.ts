import type {
  Catalog,
  CollectionFilter,
  Edition,
  Entry,
  Id,
  Selection,
  Snapshot,
} from '../contracts/model'
import { matchesName } from './search'

// A catalog is a static snapshot. Reuse its ID index across lists, reports and exports.
const indexes = new WeakMap<Catalog, Map<Id, Entry>>()

function entries(catalog: Catalog) {
  const cached = indexes.get(catalog)
  if (cached) return cached
  const byHero = new Map<Id, Set<Id>>()
  for (const a of catalog.appearances) {
    const versions = byHero.get(a.heroId) ?? new Set<Id>()
    versions.add(a.editionId)
    byHero.set(a.heroId, versions)
  }
  const index = new Map<Id, Entry>()
  for (const hero of catalog.heroes) {
    const versions = byHero.get(hero.id)
    const editions = catalog.editions.filter((e) => versions?.has(e.id))
    index.set(hero.id, { hero, editions })
  }
  indexes.set(catalog, index)
  return index
}

export function entryFor(catalog: Catalog, id: Id): Entry {
  const entry = entries(catalog).get(id)
  if (!entry) throw new Error('В каталоге нет персонажа с ID ' + id)
  return entry
}

export function currentEntry(catalog: Catalog, saved: Entry): Entry {
  const current = entries(catalog).get(saved.hero.id)
  if (!current) return saved
  return current.editions.length ? current : { ...current, editions: saved.editions }
}

export function titleFor(catalog: Catalog, edition: Edition): string {
  const work = catalog.works.find((w) => w.id === edition.workId)
  return work?.ru || work?.en || edition.ru || edition.en
}

const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' })

export function selectCollection(
  catalog: Catalog,
  state: Snapshot,
  filter: CollectionFilter,
): Selection {
  const rows: { id: Id; addedAt: number; name: string; title: string }[] = []
  let total = 0
  for (const [id, d] of Object.entries(state.decisions)) {
    if (d.status !== 'kept' || (filter.scope !== null && d.room !== filter.scope)) continue
    total++
    if (filter.rooms.length && !filter.rooms.includes(d.room)) continue
    const { hero, editions } = currentEntry(catalog, d.entry)
    if (filter.genders.length && !filter.genders.includes(hero.gender)) continue
    if (filter.workIds.length && !editions.some((e) => filter.workIds.includes(e.workId))) continue
    if (filter.formats.length && !editions.some((e) => filter.formats.includes(e.format))) continue
    if (filter.name && !matchesName(hero, filter.name)) continue
    const title = editions.length ? titleFor(catalog, editions[0]) : ''
    rows.push({ id, addedAt: d.addedAt, name: hero.ru || hero.en, title })
  }
  rows.sort((a, b) => {
    if (filter.order === 'newest') return b.addedAt - a.addedAt
    if (filter.order === 'title') {
      const byTitle = collator.compare(a.title, b.title)
      if (byTitle) return byTitle
    }
    return collator.compare(a.name, b.name)
  })
  return { ids: rows.map((r) => r.id), total }
}
