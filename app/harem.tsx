import { router } from 'expo-router'
import { useLayoutEffect } from 'react'
import { collectionDefaults } from '../src/contracts/model'
import { HaremScreen } from '../src/features/harem/HaremScreen'
import { useCollection } from '../src/session/collection'
import { useSession } from '../src/session/store'

export default function Screen() {
  const { catalog, snapshot } = useSession()
  const { filter, setFilter } = useCollection()
  useLayoutEffect(() => setFilter(collectionDefaults()), [setFilter])
  if (!catalog) return null
  return (
    <HaremScreen
      catalog={catalog}
      snapshot={snapshot}
      filter={filter}
      onPick={() => router.navigate('/')}
    />
  )
}
