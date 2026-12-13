import type { Action, Decision, Id, Snapshot } from '../contracts/model'

type Edit = Extract<Action, { type: 'room' | 'remove' | 'tags' }>

export function roomQueue(state: Snapshot): Id[] {
  return Object.keys(state.decisions).filter((id) => {
    const d = state.decisions[id]
    return d.status === 'kept' && d.room === 'crush'
  })
}

export function editHero(state: Snapshot, action: Edit): Snapshot {
  const { id } = action
  const previous = state.decisions[id]
  if (previous?.status !== 'kept') return state

  let decision: Decision
  switch (action.type) {
    case 'remove':
      decision = { status: 'skipped' }
      break
    case 'room':
      if (previous.room === action.room) return state
      decision = { ...previous, room: action.room }
      break
    case 'tags': {
      const tags = [...new Set(action.tags.map((tag) => tag.trim()).filter(Boolean))]
      if (previous.tags.length === tags.length && tags.every((tag, i) => tag === previous.tags[i]))
        return state
      decision = { ...previous, tags }
      break
    }
  }

  let { session } = state
  // Preserve the completed prefix so cursor and undo remain valid for other cards.
  if (
    session?.mode === 'sort' &&
    session.ids.includes(id, session.cursor) &&
    (decision.status !== 'kept' || decision.room !== 'crush')
  ) {
    const { cursor, ids } = session
    session = { ...session, ids: ids.filter((key, index) => index < cursor || key !== id) }
  }
  if (session?.undo?.id === id) session = { ...session, undo: null }
  return { ...state, session, decisions: { ...state.decisions, [id]: decision } }
}
