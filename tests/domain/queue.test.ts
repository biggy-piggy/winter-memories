import { expect, test } from 'vitest'
import { initialSnapshot, pickDefaults } from '../../src/contracts/model'
import { reduceAction } from '../../src/domain/decisions'
import { buildQueue } from '../../src/domain/queue'
import { small } from '../fixtures/pilot'
import { anime, start, swipe } from './scenario'

const fixedOrder = () => 0.999

test('unique anime IDs are shuffled once, keeping the generated order through decisions', () => {
  const state = initialSnapshot()
  const first = buildQueue(small, state, anime, 'pick', () => 0)
  expect(new Set(first)).toEqual(new Set(['a', 'b', 'c', 'd', 'e']))
  expect(first).toHaveLength(5)
  expect(first).not.toEqual(buildQueue(small, state, anime, 'pick', fixedOrder))
  const before = start(first)
  const after = swipe(before, first[0], 'right')
  expect(after.session?.ids).toEqual(first)
  expect(before.session?.cursor).toBe(0)
  expect(before.decisions).toEqual({})
})

test('Q01. One choice applies to every edition and global picks, names need not be unique', () => {
  const state = swipe(start(['a']), 'a', 'right')
  expect(state.decisions.a).toMatchObject({
    status: 'kept',
    room: 'crush',
    addedAt: 101,
    tags: [],
    entry: { hero: { id: 'a' } },
  })
  const manga = { ...anime, editionIds: ['XM'] }
  expect(buildQueue(small, state, manga, 'pick', fixedOrder).sort()).toEqual(['b', 'd', 'f'])
  expect(buildQueue(small, state, pickDefaults(), 'pick', fixedOrder).sort()).toEqual([
    'b',
    'c',
    'd',
    'e',
    'f',
    'g',
  ])
})

test('Q02. Skips precede rejections in review, kept heroes never reappear', () => {
  let state = start(['a', 'b', 'c', 'd', 'e'])
  state = swipe(state, 'a', 'right')
  state = swipe(state, 'b', 'skip')
  state = swipe(state, 'c', 'left')
  state = swipe(state, 'd', 'right')
  state = swipe(state, 'e', 'right')
  expect(state.session).toMatchObject({ cursor: 5, added: 3 })
  expect(state.decisions.b.status).toBe('skipped')
  expect(state.decisions.c.status).toBe('rejected')
  expect(buildQueue(small, state, anime, 'pick', fixedOrder)).toEqual([])
  expect(buildQueue(small, state, anime, 'review', () => 0)).toEqual(['b', 'c'])
})

test('Q03. Only the last decision can be undone, even at the end of a queue', () => {
  const started = start(['b', 'a'])
  const before = swipe(started, 'b', 'right')
  const done = swipe(before, 'a', 'right')
  const undone = reduceAction(done, { type: 'undo' })
  expect(undone.session).toMatchObject({ cursor: 1, added: 1, undo: null })
  expect(undone.decisions).toEqual(before.decisions)
  expect(Object.hasOwn(undone.decisions, 'a')).toBe(false)
  expect(undone.revision).toBe(4)
  expect(reduceAction(undone, { type: 'undo' })).toBe(undone)
  expect(swipe(undone, 'a', 'right').session?.added).toBe(2)
})

test('Q04. Review shuffles each group independently and undo restores previous status', () => {
  const state = initialSnapshot()
  state.decisions = {
    a: { status: 'skipped' },
    b: { status: 'rejected' },
    c: { status: 'skipped' },
    d: { status: 'rejected' },
  }
  const first = buildQueue(small, state, anime, 'review', fixedOrder)
  const second = buildQueue(small, state, anime, 'review', () => 0)
  expect(first.slice(0, 2).sort()).toEqual(['a', 'c'])
  expect(first.slice(2).sort()).toEqual(['b', 'd'])
  expect(second).toEqual([first[1], first[0], first[3], first[2]])
  const done = swipe(start(['b'], 'review', state), 'b', 'right')
  expect(done.decisions.b.status).toBe('kept')
  expect(reduceAction(done, { type: 'undo' }).decisions).toEqual(state.decisions)
})

test('stale or duplicate actions cannot advance or overwrite a decision', () => {
  const state = start(['a', 'b'])
  expect(swipe(state, 'b', 'left')).toBe(state)
  const after = swipe(state, 'a', 'right')
  expect(swipe(after, 'a', 'left')).toBe(after)
  const closed = reduceAction(after, { type: 'closeSession' })
  expect(closed.session).toBeNull()
  expect(swipe(closed, 'b', 'skip')).toBe(closed)
  expect(reduceAction(closed, { type: 'closeSession' })).toBe(closed)
  const stale = start(['a'], 'pick', closed)
  expect(swipe(stale, 'a', 'skip')).toBe(stale)
})

test('start records recent works once, switching theme preserves the session', () => {
  const state = start(['g'], 'pick', start(['a']), { ...pickDefaults(), workId: 'Y' })
  const returned = start(['a'], 'pick', state)
  expect(returned.recent).toEqual(['X', 'Y'])
  const global = start(['a'], 'pick', returned, pickDefaults())
  expect(global.recent).toEqual(['X', 'Y'])
  const themed = reduceAction(global, { type: 'theme', theme: 'dark' })
  expect(themed.theme).toBe('dark')
  expect(themed.session).toEqual(global.session)
  expect(reduceAction(themed, { type: 'theme', theme: 'dark' })).toBe(themed)
})
