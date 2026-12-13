import { expect, test } from 'vitest'
import { useCollection, openCollection } from '../../src/session/collection'
import { collectionDefaults } from '../../src/contracts/model'
import { selectCollection } from '../../src/domain/selection'
import { collection30 } from '../fixtures/pilot'

test.each([
  ['favorite', 8],
  ['dirty', 5],
  ['crush', 17],
  ['missing', 30],
  ['constructor', 30],
  [['favorite', 'dirty'], 30],
  [undefined, 30],
] as const)(
  'P03. A fresh visit with room %j starts with the requested scope and no old filters',
  (room, total) => {
    useCollection.getState().setFilter({ ...collectionDefaults(), scope: 'dirty', name: 'absent' })
    const stop = openCollection(room, () => {})
    const { filter } = useCollection.getState()
    stop()
    const result = selectCollection(collection30.catalog, collection30.state, filter)
    expect(result.total).toBe(total)
    expect(result.ids).toHaveLength(total)
  },
)

test('P03. Only in-page room changes update the link and leave other filters intact', () => {
  const changes: (string | undefined)[] = []
  const stop = openCollection(undefined, (scope) => changes.push(scope))
  const { setFilter } = useCollection.getState()
  const values = { ...collectionDefaults(), name: '01', workIds: ['X'] }
  setFilter(values)
  setFilter({ ...values, scope: 'favorite' })
  expect(useCollection.getState().filter.name).toBe('01')
  setFilter(values)
  expect(useCollection.getState().filter.workIds).toEqual(['X'])
  stop()
  setFilter({ ...values, scope: 'dirty' })
  expect(changes).toEqual(['favorite', undefined])
})
