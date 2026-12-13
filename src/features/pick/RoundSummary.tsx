import { router } from 'expo-router'
import { Heart, Search, Undo2, RefreshCw } from 'lucide-react'
import type { Session } from '../../contracts/model'
import { useSession, dispatch } from '../../session/store'
import { Button } from '../../ui'
import { hiddenCount } from '../../domain/progress'
import { buildQueue } from '../../domain/queue'

export function RoundSummary({
  session,
  again,
  find,
  edit,
  leaveSort,
}: {
  session: Session
  leaveSort: () => void
  again: () => void
  find: () => void
  edit: () => void
}) {
  const { catalog, snapshot, busy } = useSession()
  const sorting = session.mode === 'sort'
  const hidden = sorting ? 0 : hiddenCount(catalog!, snapshot, session.filter)
  const count = buildQueue(
    catalog!,
    snapshot,
    session.filter,
    sorting ? 'sort' : 'review',
    () => 0,
  ).length
  return (
    <section className="summary">
      <div className="summary-count">{session.cursor}</div>
      <h2>
        {session.cursor
          ? 'Круг завершён'
          : sorting
            ? 'Все герои распределены'
            : hidden
              ? 'Фильтры скрыли героев'
              : 'Новых героев нет'}
      </h2>
      <p>
        Просмотрено {session.cursor} · {sorting ? 'Перемещено' : 'Добавлено'} {session.added}
      </p>
      {!!hidden && (
        <p className="muted">
          Фильтры скрыли {hidden}. Выберите все значения пола, проверьте сезоны и филлеры.
        </p>
      )}
      {!!hidden && <Button label="Изменить фильтры" variant="outline" onPress={edit} />}
      <Button
        icon={Heart}
        label="Перейти в гарем"
        onPress={sorting ? leaveSort : () => router.navigate('/harem')}
      />
      {!!count && (
        <Button
          label={sorting ? 'Распределить оставшихся' : 'Пересмотреть'}
          icon={RefreshCw}
          variant="outline"
          disabled={busy}
          onPress={again}
        />
      )}
      <Button label="Новый поиск" icon={Search} variant="outline" onPress={find} />
      {session.undo && (
        <Button
          label="Отменить"
          icon={Undo2}
          variant="ghost"
          disabled={busy}
          onPress={() => dispatch({ type: 'undo' })}
        />
      )}
    </section>
  )
}
