import type { Catalog, Id, PickFilter, Session, Snapshot } from '../contracts/model'
import { roomQueue } from './rooms'

function shuffle(ids: Id[], random: () => number) {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids
}

export function matchingIds(catalog: Catalog, filter: PickFilter): Id[] {
  const editions = new Set(
    catalog.editions
      .filter(
        (e) =>
          (filter.workId === null || e.workId === filter.workId) &&
          (!filter.editionIds.length || filter.editionIds.includes(e.id)),
      )
      .map((e) => e.id),
  )
  const parts = new Set(filter.partIds)
  const matching = new Set<Id>()
  // A single eligible non-filler or unclassified appearance is enough.
  for (const a of catalog.appearances) {
    if (!editions.has(a.editionId) || (parts.size && !parts.has(a.partId))) continue
    if (filter.includeFillers || a.fillerOnly !== true) matching.add(a.heroId)
  }
  return catalog.heroes
    .filter(
      (hero) =>
        matching.has(hero.id) && (!filter.genders.length || filter.genders.includes(hero.gender)),
    )
    .map((hero) => hero.id)
}

export function buildQueue(
  catalog: Catalog,
  state: Snapshot,
  filter: PickFilter,
  mode: Session['mode'],
  random: () => number,
): Id[] {
  if (mode === 'sort') return roomQueue(state)
  const ids = matchingIds(catalog, filter)
  if (mode === 'pick')
    return shuffle(
      ids.filter((id) => !Object.hasOwn(state.decisions, id)),
      random,
    )

  const skipped = ids.filter((id) => state.decisions[id]?.status === 'skipped')
  const rejected = ids.filter((id) => state.decisions[id]?.status === 'rejected')
  return [...shuffle(skipped, random), ...shuffle(rejected, random)]
}
