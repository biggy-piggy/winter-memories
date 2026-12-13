import {
  pickDefaults,
  type Catalog,
  type Format,
  type Id,
  type PickFilter,
  type Snapshot,
} from '../contracts/model'
import { matchingIds } from './queue'

export function progress(catalog: Catalog, state: Snapshot, workId: Id | null, format?: Format) {
  const versions = catalog.editions.filter((e) => workId === null || e.workId === workId)
  // Print and screen adaptations can have different exclusive characters.
  const primary =
    format ?? (workId !== null && versions.some((e) => e.format === 'anime') ? 'anime' : undefined)
  const editionIds = versions.filter((e) => !primary || e.format === primary).map((e) => e.id)
  const cast = editionIds.length
    ? matchingIds(catalog, { ...pickDefaults(), workId, editionIds })
    : []
  const resolved = cast.filter((id) => {
    const status = state.decisions[id]?.status
    return status === 'kept' || status === 'rejected'
  }).length
  return { resolved, total: cast.length, complete: cast.length > 0 && resolved === cast.length }
}

export function hiddenCount(catalog: Catalog, state: Snapshot, filter: PickFilter): number {
  const { workId, editionIds } = filter
  const baseline = { ...pickDefaults(), workId }
  if (workId !== null && editionIds.length) {
    // All parts and seasons of the selected formats, excluding print-only extras for anime.
    const editions = catalog.editions.filter((e) => e.workId === workId)
    const formats = new Set(editions.filter((e) => editionIds.includes(e.id)).map((e) => e.format))
    baseline.editionIds = editions.filter((e) => formats.has(e.format)).map((e) => e.id)
  }
  const visible = new Set(matchingIds(catalog, filter))
  return matchingIds(catalog, baseline).filter(
    (id) => !Object.hasOwn(state.decisions, id) && !visible.has(id),
  ).length
}
