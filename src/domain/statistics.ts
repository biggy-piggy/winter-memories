import type {
  Catalog,
  Distribution,
  Gender,
  Id,
  Room,
  Selection,
  Snapshot,
} from '../contracts/model'
import { currentEntry, titleFor } from './selection'

export const roomLabels: Record<Room, string> = {
  crush: 'Просто краш',
  favorite: 'Фавориты',
  dirty: 'Грязнульки',
}

export const genderLabels: Record<Gender, string> = {
  male: 'Мужской',
  female: 'Женский',
  nonbinary: 'Небинарный',
  unknown: 'Не указан',
}

type Counts = Map<string, { label: string; count: number }>

function count(group: Counts, key: string, label = key) {
  group.set(key, { label, count: (group.get(key)?.count ?? 0) + 1 })
}

function distribution(group: Counts, total: number): Distribution[] {
  return [...group.values()]
    .map((row) => ({ ...row, share: row.count / total }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ru'))
}

export function statistics(catalog: Catalog, state: Snapshot, selection: Selection) {
  const works: Counts = new Map()
  const genres: Counts = new Map()
  const genders: Counts = new Map()
  const rooms: Counts = new Map()
  let total = 0
  for (const id of new Set(selection.ids)) {
    const d = state.decisions[id]
    if (d?.status !== 'kept') continue
    total++
    const { hero, editions } = currentEntry(catalog, d.entry)
    count(rooms, d.room, roomLabels[d.room])
    count(genders, hero.gender, genderLabels[hero.gender])
    const titles = new Set<Id>()
    for (const edition of editions) {
      if (titles.has(edition.workId)) continue
      titles.add(edition.workId)
      count(works, edition.workId, titleFor(catalog, edition))
    }
    for (const genre of new Set(editions.flatMap((e) => e.genres))) count(genres, genre)
  }
  return {
    works: distribution(works, total),
    genres: distribution(genres, total),
    genders: distribution(genders, total),
    rooms: distribution(rooms, total),
  }
}
