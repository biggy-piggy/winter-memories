import { expect, test } from 'vitest'
import { collectionDefaults, type Catalog, type CollectionFilter } from '../../src/contracts/model'
import { currentEntry, entryFor, selectCollection } from '../../src/domain/selection'
import { statistics } from '../../src/domain/statistics'
import { small, collection30, overlap3 } from '../fixtures/pilot'
import { start, swipe } from './scenario'

const filter: CollectionFilter = {
  ...collectionDefaults(),
  workIds: ['X', 'Y'],
  rooms: ['favorite'],
}

test('H04. The denominator depends on scope, and alternatives within filters use union', () => {
  const { catalog, state } = collection30
  const all = selectCollection(catalog, state, filter)
  const room = selectCollection(catalog, state, { ...filter, scope: 'favorite' })
  expect([all.ids.length, all.total, room.ids.length, room.total]).toEqual([3, 30, 3, 8])
  expect(all.ids).toEqual(['03', '02', '01'])
  expect(room.ids).toEqual(all.ids)
  expect(selectCollection(catalog, state, { ...filter, formats: ['manga'] }).ids).toEqual(['01'])
  expect(selectCollection(catalog, state, { ...filter, name: '2' }).ids).toEqual(['02'])
  expect(selectCollection(catalog, state, { ...filter, genders: ['female'] }).ids).toEqual([])
  expect(selectCollection(catalog, state, { ...filter, scope: 'crush' })).toEqual({
    ids: [],
    total: 17,
  })
  expect(
    selectCollection(catalog, state, { ...collectionDefaults(), rooms: ['favorite', 'dirty'] }).ids,
  ).toHaveLength(13)
})

test('H03. Sort by date, translated name or title preserves IDs and falls back to English', () => {
  const { catalog, state } = overlap3
  const custom: Catalog = {
    ...catalog,
    heroes: catalog.heroes.map((h, i) => ({
      ...h,
      ru: ['Женя', 'Аня', ''][i],
      en: ['Zhenya', 'Anya', 'Celine'][i],
    })),
  }
  expect(selectCollection(custom, state, collectionDefaults()).ids).toEqual(['03', '02', '01'])
  expect(selectCollection(custom, state, { ...collectionDefaults(), order: 'name' }).ids).toEqual([
    '02',
    '01',
    '03',
  ])
  expect(selectCollection(custom, state, { ...collectionDefaults(), order: 'title' }).ids).toEqual([
    '01',
    '03',
    '02',
  ])
  expect(selectCollection(custom, state, { ...collectionDefaults(), name: '  ANY  ' }).ids).toEqual(
    ['02'],
  )
})

test('H04. Every distribution is based on the same unique subset and counts works once', () => {
  const { catalog, state } = collection30
  const selected = selectCollection(catalog, state, filter)
  const report = statistics(catalog, state, { ...selected, ids: [...selected.ids, '01'] })
  expect(report.works).toEqual([
    { label: 'X', count: 2, share: 2 / 3 },
    { label: 'Y', count: 1, share: 1 / 3 },
  ])
  expect(report.rooms).toEqual([{ label: 'Фавориты', count: 3, share: 1 }])
  expect(report.genders).toEqual([{ label: 'Мужской', count: 3, share: 1 }])
  expect(report.genres).toEqual([
    { label: 'Драма', count: 3, share: 1 },
    { label: 'Экшен', count: 2, share: 2 / 3 },
  ])
})

test('H05. Overlapping genres count each hero once per genre, empty results have no fractions', () => {
  const { catalog, state } = overlap3
  const selected = selectCollection(catalog, state, collectionDefaults())
  const report = statistics(catalog, state, selected)
  expect(report.genres).toEqual([
    { label: 'Драма', count: 2, share: 2 / 3 },
    { label: 'Экшен', count: 2, share: 2 / 3 },
  ])
  expect(statistics(catalog, state, { ids: [], total: 3 })).toEqual({
    works: [],
    rooms: [],
    genders: [],
    genres: [],
  })
})

test('S04. All current editions are included once, with a saved fallback when the hero disappears', () => {
  const saved = entryFor(small, 'a')
  expect(saved.editions.map((e) => e.id)).toEqual(['XA', 'XM'])
  const state = swipe(start(['a']), 'a', 'right')
  const absent: Catalog = { ...small, heroes: [], works: [], editions: [], appearances: [] }
  expect(currentEntry(absent, saved)).toEqual(saved)
  const selected = selectCollection(absent, state, {
    ...collectionDefaults(),
    workIds: ['X'],
    formats: ['manga'],
  })
  expect(selected).toEqual({ ids: ['a'], total: 1 })
  expect(statistics(absent, state, selected).works).toEqual([{ label: 'XA', share: 1, count: 1 }])
  const updated: Catalog = {
    ...small,
    heroes: [{ ...saved.hero, ru: 'Саша', aliases: ['Шура'], gender: 'unknown' }],
  }
  expect(currentEntry(updated, saved).hero.ru).toBe('Саша')
  const renamed = selectCollection(updated, state, {
    ...collectionDefaults(),
    name: 'шуР',
    genders: ['female', 'unknown'],
  })
  expect(renamed.ids).toEqual(['a'])
  expect(statistics(updated, state, renamed).genders).toEqual([
    { label: 'Не указан', count: 1, share: 1 },
  ])
})
