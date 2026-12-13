import {
  initialSnapshot,
  pickDefaults,
  type Id,
  type Session,
  type Snapshot,
} from '../../src/contracts/model'
import { reduceAction } from '../../src/domain/decisions'
import { small } from '../fixtures/pilot'

export const anime: Session['filter'] = {
  ...pickDefaults(),
  workId: 'X',
  editionIds: ['XA'],
}

export function start(
  ids: Id[],
  mode: Session['mode'] = 'pick',
  state = initialSnapshot(),
  filter = anime,
) {
  return reduceAction(state, {
    type: 'start',
    session: { version: small.version, mode, filter, ids, cursor: 0, added: 0, undo: null },
  })
}

export function swipe(state: Snapshot, id: Id, type: 'right' | 'left' | 'skip') {
  const hero = small.heroes.find((h) => h.id === id)!
  const appearances = small.appearances.filter((a) => a.heroId === id)
  const editions = small.editions.filter((e) => appearances.some((a) => a.editionId === e.id))
  return reduceAction(state, { type, id, entry: { hero, editions }, now: 100 + state.revision })
}
