import { router, useLocalSearchParams } from 'expo-router'
import { useLayoutEffect, useState } from 'react'
import { HaremScreen } from '../src/features/harem/HaremScreen'
import { openCollection, useCollection } from '../src/session/collection'
import { useSession } from '../src/session/store'

export default function Screen() {
  const { catalog, snapshot } = useSession()
  const filter = useCollection((s) => s.filter)
  const params = useLocalSearchParams()
  // setParams updates this screen without starting a new visit or resetting its filters.
  const [initialRoom] = useState(params.room)
  useLayoutEffect(() => openCollection(initialRoom, (room) => router.setParams({ room })), [initialRoom])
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
