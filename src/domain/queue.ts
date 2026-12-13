import type { Catalog, Id, PickFilter, Session, Snapshot } from '../contracts/model'

function shuffle(ids: Id[], random: () => number) {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids
}

export function buildQueue(
  catalog: Catalog,
  state: Snapshot,
  filter: PickFilter,
  mode: Session['mode'],
  random: () => number,
): Id[] {
  const editions = new Set(
    catalog.editions
      .filter(
        (e) =>
          (filter.workId === null || e.workId === filter.workId) &&
          (!filter.editionIds.length || filter.editionIds.includes(e.id)),
      )
      .map((e) => e.id),
  )
  const matching = new Set(
    catalog.appearances.filter((a) => editions.has(a.editionId)).map((a) => a.heroId),
  )
  const ids = catalog.heroes.filter((hero) => matching.has(hero.id)).map((hero) => hero.id)
  if (mode === 'pick')
    return shuffle(
      ids.filter((id) => !Object.hasOwn(state.decisions, id)),
      random,
    )
  if (mode === 'review') {
    const skipped = ids.filter((id) => state.decisions[id]?.status === 'skipped')
    const rejected = ids.filter((id) => state.decisions[id]?.status === 'rejected')
    return [...shuffle(skipped, random), ...shuffle(rejected, random)]
  }
  return []
}
