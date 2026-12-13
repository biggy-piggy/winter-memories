import { StatsScreen } from '../src/features/stats/StatsScreen'
import { useCollection } from '../src/session/collection'
import { useSession } from '../src/session/store'

export default function Screen() {
  const { catalog, snapshot } = useSession()
  const filter = useCollection((s) => s.filter)
  if (!catalog) return null
  return <StatsScreen catalog={catalog} snapshot={snapshot} filter={filter} />
}
