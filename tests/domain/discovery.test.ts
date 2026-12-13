import { expect, test } from 'vitest'
import {
  initialSnapshot,
  pickDefaults,
  type Catalog,
  type PickFilter,
} from '../../src/contracts/model'
import { reduceAction } from '../../src/domain/decisions'
import { buildQueue } from '../../src/domain/queue'
import { hiddenCount, progress } from '../../src/domain/progress'
import { search } from '../../src/domain/search'
import { small } from '../fixtures/pilot'
import { anime, start, swipe } from './scenario'

test('D01. Searches work titles and edition aliases, returning one ID per matching work', () => {
  const catalog: Catalog = {
    ...small,
    works: [
      { id: 'X', ru: 'Хайкью', en: 'Haikyuu', aliases: ['Волейбол!!'] },
      { id: 'Y', ru: 'Гачиакута', en: 'Gachiakuta', aliases: [] },
    ],
    editions: small.editions.map((e) =>
      e.workId === 'X'
        ? { ...e, ru: 'Волейбол!!', en: 'Haikyu', aliases: ['Haikyuu!! To the Top'] }
        : e,
    ),
  }
  for (const query of ['Хайкью', '  волеЙбол!! ', 'Haikyuu', '  TO   the    top ', 'HAIKYU']) {
    expect(search(catalog, query)).toEqual(['X'])
  }
  for (const query of ['Gachiakuta', 'Гачиакута', '  ГаЧиА ']) {
    expect(search(catalog, query)).toEqual(['Y'])
  }
  expect(search(catalog, '  ')).toEqual(['X', 'Y'])
  expect(search(catalog, 'Сакура')).toEqual([])
})

test('D01. Variants with macrons and ё stay searchable across catalog versions', () => {
  const title = { id: 'X', ru: 'Чёрный клевер', en: 'Black Clover', aliases: ['Burakku Kurōbā'] }
  const catalog = { ...small, works: [title] }
  expect(search(catalog, 'black-clover')).toEqual(['X'])
  expect(search(catalog, 'черный')).toEqual(['X'])
  expect(search(catalog, 'Burakku Kuroba')).toEqual(['X'])
  const newer = { ...catalog, version: 'v2', works: [{ ...title, aliases: ['Новый перевод'] }] }
  expect(search(newer, 'Новый перевод')).toEqual(['X'])
  expect(search(newer, 'Burakku Kuroba')).toEqual([])
})

test('nonblank searches are retained newest first, including repeated submissions', () => {
  const initial = initialSnapshot()
  expect(reduceAction(initial, { type: 'search', query: '   ' })).toBe(initial)
  const state = ['X', 'Y', '  X  '].reduce(
    (s, query) => reduceAction(s, { type: 'search', query }),
    initial,
  )
  expect(state.history).toEqual(['X', 'Y', 'X'])
  expect(state.revision).toBe(3)
})

test('D03. Filler exclusion considers all and only matching parts, and retains unknowns', () => {
  const state = initialSnapshot()
  const filter = { ...anime, includeFillers: false }
  const picked = (options: PickFilter) =>
    buildQueue(small, state, options, 'pick', Math.random).sort()
  expect(picked(filter)).toEqual(['a', 'b', 'c', 'd'])
  expect(picked({ ...filter, genders: ['female', 'unknown'] })).toEqual(['b', 'c'])
  expect(picked({ ...filter, partIds: ['s2'] })).toEqual(['d'])
  expect(picked({ ...pickDefaults(), genders: ['male'] })).toEqual(['a', 'e', 'g'])
  expect(picked({ ...pickDefaults(), workId: 'X' })).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
})

test('Q05. Hidden count excludes other formats, already kept, skipped, and rejected heroes', () => {
  const state = swipe(start(['a', 'b', 'c']), 'a', 'right')
  const male: PickFilter = { ...anime, genders: ['male'] }
  expect(hiddenCount(small, state, male)).toBe(3)
  expect(hiddenCount(small, state, { ...male, includeFillers: false })).toBe(4)
  expect(hiddenCount(small, state, { ...anime, partIds: ['s2'] })).toBe(2)
  const later = swipe(swipe(state, 'b', 'skip'), 'c', 'left')
  expect(hiddenCount(small, later, male)).toBe(1)
  expect(hiddenCount(small, later, pickDefaults())).toBe(0)
})

test('Q06. Counts unique full cast irrespective of active filters and skipped cards', () => {
  const xCatalog: Catalog = {
    ...small,
    editions: [small.editions[0]],
    appearances: small.appearances.filter((a) => a.editionId === 'XA'),
  }
  const male: PickFilter = { ...anime, genders: ['male'] }
  let state = swipe(start(['a', 'e'], 'pick', initialSnapshot(), male), 'a', 'right')
  state = swipe(state, 'e', 'left')
  expect(progress(xCatalog, state, 'X')).toEqual({ resolved: 2, total: 5, complete: false })
  state = start(['b', 'd', 'c'], 'pick', state)
  state = swipe(state, 'b', 'right')
  state = swipe(state, 'd', 'left')
  state = swipe(state, 'c', 'skip')
  expect(progress(xCatalog, state, 'X')).toEqual({ resolved: 4, total: 5, complete: false })
  state = swipe(start(['c'], 'review', state, pickDefaults()), 'c', 'right')
  expect(progress(xCatalog, state, 'X')).toEqual({ resolved: 5, total: 5, complete: true })
  expect(progress(small, state, 'X').complete).toBe(true)
  expect(progress(small, state, 'X', 'manga')).toEqual({ resolved: 3, total: 4, complete: false })
  expect(progress(small, state, null)).toEqual({ resolved: 5, total: 7, complete: false })
  expect(progress(small, state, 'missing')).toEqual({ resolved: 0, total: 0, complete: false })
})

test('Q06. Additional seasons and volumes reopen completed casts, seen parts stay per edition', () => {
  const printOnly: Catalog = {
    ...small,
    editions: [small.editions[1]],
    appearances: small.appearances.filter((a) => a.editionId === 'XM'),
  }
  let state = initialSnapshot()
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) state.decisions[id] = { status: 'rejected' }
  expect(progress(printOnly, state, 'X')).toEqual({ resolved: 4, total: 4, complete: true })
  state = reduceAction(state, { type: 'seen', editionId: 'XA', partIds: ['s1', 's2'] })
  state = reduceAction(state, { type: 'seen', editionId: 'XM', partIds: ['mx'] })
  const updated: Catalog = {
    ...small,
    version: 'v2',
    editions: small.editions.map((e) => ({
      ...e,
      parts: [...e.parts, { id: 'new', name: 'new' }],
    })),
    appearances: [
      ...small.appearances,
      ...['XA', 'XM'].map((editionId) => ({
        ...small.appearances[0],
        editionId,
        partId: 'new',
        heroId: 'g',
      })),
    ],
  }
  expect(progress(updated, state, 'X')).toEqual({ resolved: 5, total: 6, complete: false })
  expect(progress(updated, state, 'X', 'manga')).toEqual({ resolved: 4, total: 5, complete: false })
  expect(state.seenParts).toEqual({ XA: ['s1', 's2'], XM: ['mx'] })
  expect(reduceAction(state, { type: 'seen', editionId: 'XM', partIds: ['mx'] })).toBe(state)
  expect(
    reduceAction(state, { type: 'seen', editionId: 'XM', partIds: ['new'] }).seenParts.XM,
  ).toEqual(['mx', 'new'])
})
