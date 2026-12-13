import { expect, test } from 'vitest'
import { pickDefaults } from '../../src/contracts/model'
import { reduceAction } from '../../src/domain/decisions'
import { progress } from '../../src/domain/progress'
import { buildQueue } from '../../src/domain/queue'
import { roomQueue } from '../../src/domain/rooms'
import { small } from '../fixtures/pilot'
import { anime, start, swipe } from './scenario'

function threeCrushes() {
  let state = start(['a', 'b', 'c'])
  for (const id of ['a', 'b', 'c']) state = swipe(state, id, 'right')
  return start(['a', 'b', 'c'], 'sort', state, pickDefaults())
}

test('H01. Sort changes one room per hero, retaining skipped crushes in the next round', () => {
  let state = threeCrushes()
  state = swipe(state, 'a', 'right')
  state = swipe(state, 'b', 'left')
  state = swipe(state, 'c', 'skip')
  expect(state.decisions.a).toMatchObject({ status: 'kept', room: 'favorite', addedAt: 101 })
  expect(state.decisions.b).toMatchObject({ status: 'kept', room: 'dirty', addedAt: 102 })
  expect(state.decisions.c).toMatchObject({ status: 'kept', room: 'crush', addedAt: 103 })
  expect(Object.values(state.decisions).filter((d) => d.status === 'kept')).toHaveLength(3)
  expect(state.session).toMatchObject({ cursor: 3, added: 2 })
  expect(roomQueue(state)).toEqual(['c'])
  expect(buildQueue(small, state, pickDefaults(), 'sort', Math.random)).toEqual(['c'])
  const final = swipe(start(['c'], 'sort', state), 'c', 'left')
  expect(roomQueue(final)).toEqual([])
})

test('H02. Undo restores the previous room, date, and personal tags', () => {
  const state = reduceAction(threeCrushes(), { type: 'tags', id: 'a', tags: ['мечта', '=1+1'] })
  const sorted = swipe(state, 'a', 'left')
  expect(sorted.decisions.a).toMatchObject({ room: 'dirty', tags: ['мечта', '=1+1'] })
  const undone = reduceAction(sorted, { type: 'undo' })
  expect(undone.decisions).toEqual(state.decisions)
  expect(undone.session).toEqual(state.session)
  const moved = reduceAction(undone, { type: 'room', id: 'a', room: 'favorite' })
  const edited = reduceAction(moved, {
    type: 'tags',
    id: 'a',
    tags: [' новый ', '', 'новый', '+07'],
  })
  expect(edited.decisions.a).toMatchObject({
    room: 'favorite',
    tags: ['новый', '+07'],
    addedAt: 101,
  })
  expect(edited.revision).toBe(undone.revision + 2)
  expect(reduceAction(edited, { type: 'tags', id: 'a', tags: ['новый', '+07'] })).toBe(edited)
  expect(reduceAction(edited, { type: 'room', id: 'a', room: 'favorite' })).toBe(edited)
})

test('room edits remove pending sort cards without counting a swipe or losing other work', () => {
  const sorted = swipe(threeCrushes(), 'a', 'right')
  const moved = reduceAction(sorted, { type: 'room', id: 'b', room: 'dirty' })
  expect(moved.session).toMatchObject({ ids: ['a', 'c'], cursor: 1, added: 1 })
  expect(swipe(moved, 'b', 'right')).toBe(moved)
  const removed = reduceAction(moved, { type: 'remove', id: 'c' })
  expect(removed.session).toMatchObject({ ids: ['a'], cursor: 1 })
  expect(roomQueue(removed)).toEqual([])
  expect(reduceAction(removed, { type: 'undo' }).decisions).toMatchObject({
    a: { room: 'crush' },
    b: { room: 'dirty' },
    c: { status: 'skipped' },
  })
})

test('an edit on the last card prevents undo from overwriting the edit', () => {
  const moved = swipe(threeCrushes(), 'a', 'right')
  const edited = reduceAction(moved, { type: 'tags', id: 'a', tags: ['#1'] })
  expect(reduceAction(edited, { type: 'undo' })).toBe(edited)
})

test('Q04. Removing a favorite reopens progress and places the hero before rejections', () => {
  let state = start(['a', 'b', 'c', 'd', 'e'])
  state = swipe(state, 'a', 'right')
  for (const id of ['b', 'c', 'd', 'e']) state = swipe(state, id, 'left')
  expect(progress(small, state, 'X').complete).toBe(true)
  state = swipe(start(['a'], 'sort', state), 'a', 'right')
  state = reduceAction(state, { type: 'remove', id: 'a' })
  expect(state.decisions.a).toEqual({ status: 'skipped' })
  expect(progress(small, state, 'X')).toEqual({ complete: false, resolved: 4, total: 5 })
  expect(roomQueue(state)).toEqual([])
  expect(buildQueue(small, state, anime, 'review', Math.random)[0]).toBe('a')
  expect(reduceAction(state, { type: 'undo' })).toBe(state)
  expect(reduceAction(state, { type: 'room', id: 'a', room: 'favorite' })).toBe(state)
  expect(reduceAction(state, { type: 'tags', id: 'a', tags: ['new'] })).toBe(state)
  expect(reduceAction(state, { type: 'remove', id: 'a' })).toBe(state)
})
