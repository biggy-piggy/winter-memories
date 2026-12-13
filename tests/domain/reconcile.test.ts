import { test, expect } from 'vitest'
import { reconcile } from '../../src/domain/reconcile'
import { small } from '../fixtures/pilot'
import { initialSnapshot, pickDefaults } from '../../src/contracts/model'
test('removed characters remain exportable and the next available ID becomes current', () => {
  const state = initialSnapshot()
  state.session = {
    version: 'v1',
    mode: 'pick',
    filter: pickDefaults(),
    ids: ['b', 'c', 'e', 'a', 'd'],
    cursor: 1,
    undo: null,
    added: 1,
  }
  state.decisions.b = {
    status: 'kept',
    room: 'favorite',
    addedAt: 100,
    tags: ['A'],
    entry: { hero: small.heroes[1], editions: small.editions.slice(0, 1) },
  }
  const catalog = {
    ...small,
    version: 'v2',
    heroes: small.heroes.filter((h) => !['b', 'c'].includes(h.id)),
  }
  const result = reconcile(state, catalog)
  expect(result.session?.ids[result.session.cursor]).toBe('e')
  expect(result.decisions.b).toEqual(state.decisions.b)
  expect(result.session?.version).toBe('v2')
  expect(reconcile(result, catalog)).toBe(result)
})
test('a later deletion preserves the most recently available name', () => {
  const state = initialSnapshot()
  state.decisions.a = {
    status: 'kept',
    room: 'crush',
    addedAt: 2,
    tags: ['test'],
    entry: { hero: small.heroes[0], editions: small.editions.slice(0, 1) },
  }
  const renamed = { ...small.heroes[0], ru: 'Новое имя' }
  const updated = reconcile(state, {
    ...small,
    heroes: [renamed, ...small.heroes.slice(1)],
    version: 'v2',
  })
  const removed = reconcile(updated, { ...small, heroes: small.heroes.slice(1), version: 'v3' })
  expect(removed.decisions.a).toMatchObject({ entry: { hero: { ru: 'Новое имя' } }, tags: ['test'] })
})

test('on a catalog change, both queues omit pending cards which lost their eligible appearance', () => {
  const state = initialSnapshot()
  const pick = {
    version: 'v1',
    mode: 'pick' as const,
    filter: { ...pickDefaults(), workId: 'X', partIds: ['s1'] },
    ids: ['c', 'a', 'b'],
    cursor: 1,
    undo: null,
    added: 0,
  }
  const next = {
    ...small,
    version: 'v2',
    appearances: small.appearances.filter((a) => a.heroId !== 'a' || a.partId !== 's1'),
  }
  expect(reconcile({ ...state, session: pick }, next).session?.ids).toEqual(['c', 'b'])
  const sort = { ...pick, mode: 'sort' as const, ids: [], cursor: 0 }
  expect(reconcile({ ...state, session: sort, suspendedPick: pick }, next).suspendedPick?.ids).toEqual([
    'c',
    'b',
  ])
})
