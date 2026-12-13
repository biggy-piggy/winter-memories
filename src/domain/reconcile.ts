import { matchingIds } from './queue'
import { roomQueue } from './rooms'
import type { Catalog, Snapshot, Session } from '../contracts/model'
import { currentEntry } from './selection'

export function reconcile(saved: Snapshot, catalog: Catalog): Snapshot {
  let result = saved
  for (const [id, d] of Object.entries(saved.decisions)) {
    if (d.status !== 'kept') continue
    const entry = currentEntry(catalog, d.entry)
    if (entry === d.entry || JSON.stringify(entry) === JSON.stringify(d.entry)) continue
    if (result === saved) result = { ...saved, decisions: { ...saved.decisions } }
    result.decisions[id] = { ...d, entry }
  }
  function resume(session: Session): Session {
    if (session.version === catalog.version) return session
    const available = new Set(
      session.mode === 'sort' ? roomQueue(result) : matchingIds(catalog, session.filter),
    )
    const before = session.ids.slice(0, session.cursor)
    const rest = session.ids.slice(session.cursor).filter((id) => available.has(id))
    return { ...session, ids: [...before, ...rest], undo: null, version: catalog.version }
  }
  const session = result.session && resume(result.session)
  const suspendedPick = result.suspendedPick && resume(result.suspendedPick)
  return session === result.session && suspendedPick === result.suspendedPick
    ? result
    : { ...result, session, suspendedPick }
}
