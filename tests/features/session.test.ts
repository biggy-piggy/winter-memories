import { test, expect } from 'vitest'
import { createSessionStore } from '../../src/session/store'
import { small } from '../fixtures/pilot'
import { initialSnapshot, pickDefaults } from '../../src/contracts/model'
test('a failed swipe does not advance, retry commits once even with two simultaneous gestures', async () => {
  const initial = initialSnapshot()
  initial.session = {
    version: 'v1',
    mode: 'pick',
    filter: pickDefaults(),
    ids: ['a', 'b'],
    cursor: 0,
    added: 0,
    undo: null,
  }
  let attempts = 0
  const store = createSessionStore({
    load: async () => initial,
    commit: async () => {
      if (++attempts === 1) throw Error('quota')
    },
  })
  await store.getState().boot(small)
  const action = {
    type: 'right' as const,
    id: 'a',
    now: 1,
    entry: { hero: small.heroes[0], editions: [small.editions[0]] },
  }
  await store.getState().dispatch(action)
  expect(store.getState().snapshot).toEqual(initial)
  expect(store.getState().error).toBeTruthy()
  const pending = store.getState().retry()
  expect(store.getState().snapshot.session?.cursor).toBe(0)
  await store.getState().dispatch(action)
  await pending
  expect(attempts).toBe(2)
  expect(store.getState().snapshot.session?.cursor).toBe(1)
  expect(store.getState().snapshot.decisions.a.status).toBe('kept')
})
