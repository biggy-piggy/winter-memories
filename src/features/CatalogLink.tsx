import { Link } from 'expo-router'
import { Wordmark } from '../ui'
export function CatalogLink({ onOpen }: { onOpen?: () => void }) {
  return (
    <Link href="/?view=catalog" asChild onPress={onOpen}>
      <a className="catalog-link" aria-label="Winter Memories · Открыть каталог">
        <Wordmark />
      </a>
    </Link>
  )
}
