import type { Action, Decision, Snapshot } from '../contracts/model'
import { editHero } from './rooms'

type Swipe = Extract<Action, { type: 'right' | 'left' | 'skip' }>

function swipe(state: Snapshot, action: Swipe): Snapshot {
  const { session } = state
  const { id, entry, type } = action
  if (!session || session.ids[session.cursor] !== id || entry.hero.id !== id) return state

  const previous = Object.hasOwn(state.decisions, id) ? state.decisions[id] : null
  let decision: Decision
  if (session.mode === 'sort') {
    if (previous?.status !== 'kept' || previous.room !== 'crush') return state
    decision =
      type === 'skip' ? previous : { ...previous, room: type === 'right' ? 'favorite' : 'dirty' }
  } else {
    if (previous?.status === 'kept') return state
    if (session.mode === 'pick' && previous) return state
    if (session.mode === 'review' && !previous) return state
    decision =
      type === 'right'
        ? { status: 'kept', room: 'crush', addedAt: action.now, tags: [], entry }
        : { status: type === 'left' ? 'rejected' : 'skipped' }
  }
  const increment = session.mode === 'sort' ? type !== 'skip' : type === 'right'
  const { cursor, added } = session
  return {
    ...state,
    decisions: { ...state.decisions, [id]: decision },
    session: {
      ...session,
      cursor: cursor + 1,
      added: added + Number(increment),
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
      const query = action.query?.trim()
      const seenParts = { ...state.seenParts }
      for (const [id, parts] of Object.entries(action.parts ?? {})) {
        seenParts[id] = [...new Set([...(seenParts[id] ?? []), ...parts])]
      }
      const suspendedPick =
        action.session.mode !== 'sort'
          ? undefined
          : state.session && state.session.mode !== 'sort'
            ? { ...state.session, undo: null }
            : state.suspendedPick
      return {
        ...state,
        session: action.session,
        suspendedPick,
        recent,
        seenParts,
        history: query ? [query, ...state.history] : state.history,
      }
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
      return state.session
        ? { ...state, session: state.suspendedPick ?? null, suspendedPick: undefined }
        : state
    case 'collectionView':
      return (state.collectionView ?? 'grid') === action.view
        ? state
        : { ...state, collectionView: action.view }
    case 'theme':
      return state.theme === action.theme ? state : { ...state, theme: action.theme }
    case 'right':
    case 'left':
    case 'skip':
      return swipe(state, action)
    case 'undo':
      return undo(state)
    case 'tags':
    case 'remove':
    case 'room':
      return editHero(state, action)
  }
}

export function reduceAction(state: Snapshot, action: Action): Snapshot {
  const next = transition(state, action)
  return next === state ? state : { ...next, revision: state.revision + 1 }
}
