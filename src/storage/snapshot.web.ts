import type { Snapshot } from '../contracts/model'
import { RevisionConflict } from './repository'
const store = 'snapshots'
const key = 'local'
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('winter-memories', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}
async function transact(update?: {
  previousRevision: number
  next: Snapshot
}): Promise<Snapshot | null> {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, update ? 'readwrite' : 'readonly')
      const records = tx.objectStore(store)
      const get = records.get(key)
      let current: Snapshot | null = null
      let failure: unknown
      tx.oncomplete = () => resolve(current)
      tx.onabort = () => reject(failure || tx.error || new Error('Запись отменена'))
      get.onsuccess = () => {
        current = get.result ?? null
        if (!update) return
        try {
          if ((current?.revision ?? 0) !== update.previousRevision) throw new RevisionConflict()
          if (update.next.revision !== update.previousRevision + 1)
            throw new Error('Некорректная версия данных')
          records.put(update.next, key)
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}
export const load = () => transact()
export async function commit(previousRevision: number, next: Snapshot) {
  await transact({ previousRevision, next })
}
