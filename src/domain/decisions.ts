import type { Action, Decision, Snapshot } from '../contracts/model'

type Swipe = Extract<Action, { type: 'right' | 'left' | 'skip' }>

function swipe(state: Snapshot, action: Swipe): Snapshot {
  const { session } = state
  const { id, entry, type } = action
  if (!session || session.ids[session.cursor] !== id || entry.hero.id !== id) return state

  const previous = Object.hasOwn(state.decisions, id) ? state.decisions[id] : null
  if (session.mode === 'sort') return state
  if (previous?.status === 'kept' || (session.mode === 'pick' ? previous : !previous)) return state
  const decision: Decision =
    type === 'right'
      ? { status: 'kept', room: 'crush', addedAt: action.now, tags: [], entry }
      : { status: type === 'left' ? 'rejected' : 'skipped' }
  const { cursor, added } = session
  return {
    ...state,
    decisions: { ...state.decisions, [id]: decision },
    session: {
      ...session,
      cursor: cursor + 1,
      added: added + Number(type === 'right'),
      undo: { id, previous, cursor, added },
    },
  }
}

function undo(state: Snapshot): Snapshot {
  const { session } = state
  if (!session?.undo) return state
  const { id, previous, cursor, added } = session.undo
  const decisions = { ...state.decisions }
  if (previous) decisions[id] = previous
  else delete decisions[id]
  return { ...state, decisions, session: { ...session, cursor, added, undo: null } }
}

function transition(state: Snapshot, action: Action): Snapshot {
  switch (action.type) {
    case 'start': {
      if (state.session === action.session) return state
      const { workId } = action.session.filter
      const recent =
        workId === null ? state.recent : [workId, ...state.recent.filter((id) => id !== workId)]
      return { ...state, session: action.session, recent }
    }
    case 'search': {
      const query = action.query.trim()
      return query ? { ...state, history: [query, ...state.history] } : state
    }
    case 'seen': {
      const { editionId, partIds } = action
      const old = state.seenParts[editionId] ?? []
      const parts = [...new Set([...old, ...partIds])]
      if (parts.length === old.length) return state
      return { ...state, seenParts: { ...state.seenParts, [editionId]: parts } }
    }
    case 'closeSession':
      return state.session ? { ...state, session: null } : state
    case 'theme':
      return state.theme === action.theme ? state : { ...state, theme: action.theme }
    case 'right':
    case 'left':
    case 'skip':
      return swipe(state, action)
    case 'undo':
      return undo(state)
    default:
      return state
  }
}

export function reduceAction(state: Snapshot, action: Action): Snapshot {
  const next = transition(state, action)
  return next === state ? state : { ...next, revision: state.revision + 1 }
}
