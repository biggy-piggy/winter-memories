import {
  type Catalog,
  type PickFilter,
  type Session,
  type Snapshot,
  type Mode,
  pickDefaults,
} from '../../contracts/model'
import { buildQueue } from '../../domain/queue'

export function filterForWork(catalog: Catalog, workId: string | null): PickFilter {
  if (!workId) return pickDefaults()
  const editions = catalog.editions.filter((e) => e.workId === workId)
  const anime = editions.filter((e) => e.format === 'anime')
  return { ...pickDefaults(), workId, editionIds: (anime.length ? anime : editions).map((e) => e.id) }
}
export function partsFor(catalog: Catalog, editionIds: string[], chosen: string) {
  if (!chosen) return []
  const selected = catalog.editions.filter((e) => editionIds.includes(e.id))
  const partFormat = selected.find((e) => e.parts.some((p) => p.id === chosen))?.format
  if (!partFormat) return []
  return [
    chosen,
    ...selected.filter((e) => e.format !== partFormat).flatMap((e) => e.parts.map((p) => p.id)),
  ]
}
export function sessionFor(catalog: Catalog, state: Snapshot, filter: PickFilter, mode: Mode): Session {
  return {
    filter,
    version: catalog.version,
    mode,
    cursor: 0,
    added: 0,
    undo: null,
    ids: buildQueue(catalog, state, filter, mode, Math.random),
  }
}
export const formatNames = { anime: 'Аниме', manga: 'Манга', manhwa: 'Манхва', manhua: 'Маньхуа' }

export function sameFilter(a: PickFilter, b: PickFilter) {
  const same = (xs: string[], ys: string[]) => xs.length === ys.length && xs.every((x) => ys.includes(x))
  return (
    a.workId === b.workId &&
    a.includeFillers === b.includeFillers &&
    same(a.editionIds, b.editionIds) &&
    same(a.genders, b.genders) &&
    same(a.partIds, b.partIds)
  )
}
