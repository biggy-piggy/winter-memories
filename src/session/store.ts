import { create } from 'zustand'
import { initialSnapshot, type Catalog, type Snapshot, type Action } from '../contracts/model'
import { reduceAction } from '../domain/decisions'
import { reconcile } from '../domain/reconcile'
import { RevisionConflict, type Repository } from '../storage/repository'
import * as local from '../storage/snapshot.web'
type Store = {
  catalog: Catalog | null
  snapshot: Snapshot
  busy: boolean
  error: string | null
  retry: () => Promise<void>
  boot: (catalog: Catalog) => Promise<void>
  dispatch: (action: Action, afterCommit?: () => void) => Promise<void>
}
export function createSessionStore(repository: Repository) {
  return create<Store>((set, get) => ({
    catalog: null,
    snapshot: initialSnapshot(),
    busy: false,
    error: null,
    retry: async () => set({ error: null }),
    async boot(catalog) {
      if (get().busy) return
      set({ busy: true, error: null })
      try {
        const saved = (await repository.load()) ?? initialSnapshot()
        const aligned = reconcile(saved, catalog)
        if (aligned !== saved) {
          const next = { ...aligned, revision: saved.revision + 1 }
          await repository.commit(saved.revision, next)
          set({ catalog, snapshot: next })
        } else set({ catalog, snapshot: saved })
      } catch {
        set({
          error: 'Не удалось открыть хранилище. Проверьте доступ к данным сайта.',
          retry: () => get().boot(catalog),
        })
      } finally {
        set({ busy: false })
      }
    },
    async dispatch(action, afterCommit) {
      const { busy, snapshot, catalog } = get()
      if (busy || !catalog) return
      const next = reduceAction(snapshot, action)
      if (next === snapshot) return
      set({ busy: true, error: null })
      let saved = false
      try {
        await repository.commit(snapshot.revision, next)
        set({ snapshot: next, retry: async () => set({ error: null }) })
        saved = true
      } catch (error) {
        if (error instanceof RevisionConflict) {
          try {
            const latest = await repository.load()
            set({
              snapshot: reconcile(latest ?? initialSnapshot(), catalog),
              error: error.message,
              retry: async () => set({ error: null }),
            })
          } catch {
            set({ error: 'Не удалось обновить данные.', retry: () => get().boot(catalog) })
          }
        } else
          set({
            error: 'Не удалось сохранить. Проверьте свободное место и повторите.',
            retry: () => get().dispatch(action, afterCommit),
          })
      } finally {
        set({ busy: false })
      }
      if (saved) afterCommit?.()
    },
  }))
}
export const useSession = createSessionStore(local)
export const dispatch = (action: Action, afterCommit?: () => void) =>
  useSession.getState().dispatch(action, afterCommit)
