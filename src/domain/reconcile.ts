import type { Catalog, Snapshot } from '../contracts/model'
export function reconcile(saved: Snapshot, catalog: Catalog): Snapshot {
  const session = saved.session
  if (!session || session.version === catalog.version) return saved
  const available = new Set(catalog.heroes.map((h) => h.id))
  const before = session.ids.slice(0, session.cursor)
  const rest = session.ids
    .slice(session.cursor)
    .filter((id) =>
      session.mode === 'sort' ? saved.decisions[id]?.status === 'kept' : available.has(id),
    )
  return {
    ...saved,
    session: { ...session, ids: [...before, ...rest], undo: null, version: catalog.version },
  }
}
