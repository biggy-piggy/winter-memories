import { router } from 'expo-router'
import { HaremScreen } from '../src/features/harem/HaremScreen'
import { useSession } from '../src/session/store'

export default function Screen() {
  const { catalog, snapshot } = useSession()
  if (!catalog) return null
  return <HaremScreen catalog={catalog} snapshot={snapshot} onPick={() => router.navigate('/')} />
}
