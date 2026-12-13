import { test, expect } from 'vitest'
import { small } from '../fixtures/pilot'
import { filterForWork, partsFor, sessionFor } from '../../src/features/pick/config'
import { initialSnapshot } from '../../src/contracts/model'
import { reduceAction } from '../../src/domain/decisions'
test('queries reflect submissions, including repetitions', () => {
  let snapshot = initialSnapshot()
  for (const query of ['Наруто', 'Naruto', 'Наруто'])
    snapshot = reduceAction(snapshot, { type: 'search', query })
  expect(snapshot.history).toEqual(['Наруто', 'Naruto', 'Наруто'])
})
test('adding a source to one season keeps its own parts and removes duplicates', () => {
  const filter = filterForWork(small, 'X')
  expect(filter.editionIds).toEqual(['XA'])
  const selected = { ...filter, editionIds: ['XA', 'XM'], partIds: partsFor(small, ['XA', 'XM'], 's1') }
  expect(selected.partIds).toEqual(['s1', 'mx'])
  const session = sessionFor(small, initialSnapshot(), selected, 'pick')
  expect([...session.ids].sort()).toEqual(['a', 'b', 'c', 'd', 'f'])
})

test('one commit starts the round and saves its submitted search and known parts', () => {
  const state = initialSnapshot()
  state.seenParts.XA = ['s0']
  const session = sessionFor(small, state, filterForWork(small, 'X'), 'pick')
  const next = reduceAction(state, {
    type: 'start',
    session,
    query: '  X ',
    parts: { XA: ['s1', 's2'], XM: ['mx'] },
  })
  expect(next).toMatchObject({
    revision: 1,
    session,
    history: ['X'],
    recent: ['X'],
    seenParts: { XA: ['s0', 's1', 's2'], XM: ['mx'] },
  })
})
test('leaving sorting restores the pending pick, dropping the prior undo and keeping cursor, order and rooms', () => {
  const state = initialSnapshot()
  const session = sessionFor(small, state, filterForWork(small, 'X'), 'pick')
  const picking = {
    ...state,
    session: { ...session, cursor: 1, undo: { id: 'b', previous: null, cursor: 0, added: 0 } },
  }
  const sort = sessionFor(small, picking, filterForWork(small, null), 'sort')
  const sorting = reduceAction(picking, { type: 'start', session: sort })
  const again = reduceAction(sorting, { type: 'start', session: { ...sort } })
  const resumed = reduceAction(again, { type: 'closeSession' })
  expect(resumed.session).toEqual({ ...picking.session, undo: null })
  expect(resumed.suspendedPick).toBeUndefined()
})
