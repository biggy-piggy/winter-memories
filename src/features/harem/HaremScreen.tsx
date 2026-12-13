import React, { memo, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { SelectField } from '../../ui/SelectField'
import { ArrowRight, Heart, LayoutGrid, List, Split } from 'lucide-react'
import {
  pickDefaults,
  type Catalog,
  type CollectionFilter,
  type Decision,
  type Id,
} from '../../contracts/model'
import { currentEntry, selectCollection, titleFor } from '../../domain/selection'
import { useCollection } from '../../session/collection'
import { dispatch, useSession } from '../../session/store'
import { Button, layoutFor, Portrait, roomIcons, roomLabels, RoomTile } from '../../ui'
import { sessionFor } from '../pick/config'
import { ExportButton } from '../export/ExportButton'
import { HeroDetail } from './HeroDetail'
import { CollectionHeading, CollectionFilters, type CollectionProps } from './CollectionFilters'

type Props = CollectionProps & { onPick: () => void }

type TileProps = { catalog: Catalog; decision: Decision; onOpen: (id: Id) => void }

const HeroTile = memo(function HeroTile({ catalog, decision, onOpen }: TileProps) {
  if (decision.status !== 'kept') return null
  const { hero, editions } = currentEntry(catalog, decision.entry)
  const name = hero.ru || hero.en
  const title = editions.length ? titleFor(catalog, editions[0]) : ''
  const room = roomLabels[decision.room]
  const Icon = roomIcons[decision.room]
  return (
    <button
      className="collection-hero"
      data-testid="collection-hero"
      data-id={hero.id}
      aria-label={name}
      aria-description={[title, room, ...decision.tags].filter(Boolean).join(' · ')}
      aria-haspopup="dialog"
      onClick={() => onOpen(hero.id)}
    >
      <span className="collection-portrait">
        <Portrait name={name} uri={hero.portrait} />
        <span className="collection-badge" title={room}>
          <Icon size={16} aria-hidden />
        </span>
      </span>
      <span className="collection-caption">
        <strong>{name}</strong>
        {title && <span>{title}</span>}
        {decision.tags.length > 0 && (
          <span className="collection-tags">{decision.tags.map((t) => '#' + t).join(' ')}</span>
        )}
      </span>
    </button>
  )
})

export function HaremScreen({ catalog, snapshot, filter, onPick }: Props) {
  const setFilter = useCollection((s) => s.setFilter)
  const compact = layoutFor(useWindowDimensions().width) === 'phone'
  const busy = useSession((s) => s.busy)
  const grid = snapshot.collectionView !== 'list'
  const setView = (view: 'grid' | 'list') => dispatch({ type: 'collectionView', view })
  const [opened, setOpened] = useState<Id | null>(null)
  const decision = opened && snapshot.decisions[opened]
  const selection = selectCollection(catalog, snapshot, filter)
  const counts = { crush: 0, favorite: 0, dirty: 0 }
  for (const d of Object.values(snapshot.decisions)) {
    if (d.status === 'kept') counts[d.room]++
  }
  async function sort() {
    const session = sessionFor(catalog, snapshot, pickDefaults(), 'sort')
    await dispatch({ type: 'start', session }, onPick)
  }
  return (
    <div className="page wm-collection">
      <CollectionHeading title="Гарем" selection={selection} />
      <div className="collection-layout">
        <aside className="collection-sidebar">
          <div className="collection-rooms" role="group" aria-label="Комнаты">
            {(['crush', 'favorite', 'dirty'] as const).map((room) => (
              <RoomTile
                key={room}
                room={room}
                count={counts[room]}
                compact={compact}
                selected={filter.scope === room}
                onPress={() =>
                  setFilter({ ...filter, scope: filter.scope === room ? null : room, rooms: [] })
                }
              />
            ))}
          </div>
          <div className="collection-actions">
            <Button
              icon={Split}
              label="Распределить"
              disabled={busy || !counts.crush}
              onPress={sort}
              style={{ paddingHorizontal: 10 }}
            />
            <ExportButton selection={selection} />
          </div>
          <CollectionFilters catalog={catalog} snapshot={snapshot} filter={filter} />
        </aside>
        <section className="collection-results">
          <div className="row between">
            <SelectField
              className="collection-order"
              aria-label="Сортировка"
              value={filter.order}
              onChange={(e) =>
                setFilter({ ...filter, order: e.target.value as CollectionFilter['order'] })
              }
            >
              <option value="newest">Сначала новые</option>
              <option value="name">По имени</option>
              <option value="title">По тайтлу</option>
            </SelectField>
            <div className="collection-view" role="group" aria-label="Вид">
              <button
                aria-pressed={grid}
                aria-label="Сетка"
                disabled={busy}
                onClick={() => setView('grid')}
              >
                <LayoutGrid aria-hidden size={19} />
              </button>
              <button
                aria-pressed={!grid}
                aria-label="Список"
                disabled={busy}
                onClick={() => setView('list')}
              >
                <List aria-hidden size={21} />
              </button>
            </div>
          </div>
          {selection.ids.length ? (
            <div className={grid ? 'collection-grid' : 'collection-list'}>
              {selection.ids.map((id) => (
                <HeroTile
                  key={id}
                  catalog={catalog}
                  decision={snapshot.decisions[id]}
                  onOpen={setOpened}
                />
              ))}
            </div>
          ) : selection.total > 0 ? (
            <div className="collection-empty">
              <h2>Нет совпадений</h2>
              <p>Измените запрос или сбросьте фильтры.</p>
            </div>
          ) : (
            <div className="collection-empty">
              <Heart aria-hidden size={36} />
              <h2>{filter.scope ? 'Комната пока пуста' : 'В гареме пока никого нет'}</h2>
              {filter.scope ? (
                <p>Откройте карточку героя в другой комнате и переместите его сюда.</p>
              ) : (
                <Button icon={ArrowRight} label="К подбору" onPress={onPick} />
              )}
            </div>
          )}
        </section>
      </div>
      {decision && decision.status === 'kept' && (
        <HeroDetail key={opened} catalog={catalog} decision={decision} onClose={() => setOpened(null)} />
      )}
    </div>
  )
}
