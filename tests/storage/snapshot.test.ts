import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { load, commit } from '../../src/storage/snapshot.web'
import { initialSnapshot } from '../../src/contracts/model'
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})
test('commits the cursor and decisions together, refuses stale revisions', async () => {
  expect(await load()).toBeNull()
  const snapshot = { ...initialSnapshot(), revision: 1, history: ['Наруто'] }
  await commit(0, snapshot)
  const updated = { ...snapshot, revision: 2, history: ['Наруто', 'Блич'] }
  const attempts = await Promise.allSettled([commit(1, updated), commit(1, { ...updated, history: [] })])
  expect(attempts.map((x) => x.status).sort()).toEqual(['fulfilled', 'rejected'])
  const after = await load()
  expect([updated.history, []]).toContainEqual(after?.history)
  expect(after?.revision).toBe(2)
  await expect(commit(0, snapshot)).rejects.toMatchObject({ name: 'RevisionConflict' })
  expect(await load()).toEqual(after)
})
test('a failed transaction leaves the last snapshot untouched', async () => {
  const snapshot = { ...initialSnapshot(), revision: 1, history: ['Наруто'] }
  await commit(0, snapshot)
  const broken = Object.assign({ ...snapshot, revision: 2 }, { invalid: () => 0 })
  await expect(commit(1, broken)).rejects.toBeTruthy()
  expect(await load()).toEqual(snapshot)
  await commit(1, { ...snapshot, revision: 2, history: ['Блич'] })
  expect((await load())?.history).toEqual(['Блич'])
})
