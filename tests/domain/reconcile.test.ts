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
