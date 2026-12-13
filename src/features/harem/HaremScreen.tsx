import React, { useLayoutEffect, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { ArrowLeft, ArrowRight, Heart, LayoutGrid, List, Split } from 'lucide-react'
import {
  collectionDefaults,
  pickDefaults,
  type Catalog,
  type Id,
  type Snapshot,
} from '../../contracts/model'
import { currentEntry, selectCollection, titleFor } from '../../domain/selection'
import { useCollection } from '../../session/collection'
import { dispatch, useSession } from '../../session/store'
import { Button, layoutFor, Portrait, roomIcons, roomLabels, RoomTile, SectionTitle } from '../../ui'
import { sessionFor } from '../pick/config'
import { ExportButton } from '../export/ExportButton'
import { HeroDetail } from './HeroDetail'
import './collection.css'

type Props = { catalog: Catalog; snapshot: Snapshot; onPick: () => void }

export function HaremScreen({ catalog, snapshot, onPick }: Props) {
  const { filter, setFilter } = useCollection()
  useLayoutEffect(() => setFilter(collectionDefaults()), [setFilter])
  const compact = layoutFor(useWindowDimensions().width) === 'phone'
  const busy = useSession((s) => s.busy)
  const [grid, setGrid] = useState(true)
  const [opened, setOpened] = useState<Id | null>(null)
  const decision = opened && snapshot.decisions[opened]
  const selection = selectCollection(catalog, snapshot, filter)
  const counts = { crush: 0, favorite: 0, dirty: 0 }
  for (const d of Object.values(snapshot.decisions)) {
    if (d.status === 'kept') counts[d.room]++
  }
  async function sort() {
    const session = sessionFor(catalog, snapshot, pickDefaults(), 'sort')
    await dispatch({ type: 'start', session })
    if (useSession.getState().snapshot.session === session) onPick()
  }
  const whole = () => setFilter({ ...filter, scope: null, rooms: [] })
  return (
    <div className="page wm-collection">
      <header className="row between">
        <SectionTitle>Гарем</SectionTitle>
        <strong className="collection-count" role="status">
          {selection.ids.length} из {selection.total}
        </strong>
      </header>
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
          <Button icon={Split} label="Распределить" disabled={busy || !counts.crush} onPress={sort} />
        </aside>
        <section className="collection-results">
          <div className="row between">
            {filter.scope ? (
              <Button variant="ghost" icon={ArrowLeft} label="Весь гарем" onPress={whole} />
            ) : (
              <h2>Все герои</h2>
            )}
            <div className="collection-view" role="group" aria-label="Вид">
              <button aria-pressed={grid} aria-label="Сетка" onClick={() => setGrid(true)}>
                <LayoutGrid aria-hidden size={19} />
              </button>
              <button aria-pressed={!grid} aria-label="Список" onClick={() => setGrid(false)}>
                <List aria-hidden size={21} />
              </button>
            </div>
          </div>
          {selection.ids.length ? (
            <div className={grid ? 'collection-grid' : 'collection-list'}>
              {selection.ids.map((id) => {
                const d = snapshot.decisions[id]
                if (d.status !== 'kept') return null
                const { hero, editions } = currentEntry(catalog, d.entry)
                const name = hero.ru || hero.en
                const Icon = roomIcons[d.room]
                return (
                  <button
                    key={id}
                    className="collection-hero"
                    data-testid="collection-hero"
                    data-id={id}
                    aria-label={name}
                    aria-haspopup="dialog"
                    onClick={() => setOpened(id)}
                  >
                    <span className="collection-portrait">
                      <Portrait name={name} uri={hero.portrait} />
                      <span className="collection-badge" title={roomLabels[d.room]}>
                        <Icon size={16} aria-hidden />
                      </span>
                    </span>
                    <span className="collection-caption">
                      <strong>{name}</strong>
                      {editions.length > 0 && <span>{titleFor(catalog, editions[0])}</span>}
                      {d.tags.length > 0 && (
                        <span className="collection-tags">{d.tags.map((t) => '#' + t).join(' ')}</span>
                      )}
                    </span>
                  </button>
                )
              })}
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
          <ExportButton selection={selection} />
        </section>
      </div>
      {decision && decision.status === 'kept' && (
        <HeroDetail key={opened} catalog={catalog} decision={decision} onClose={() => setOpened(null)} />
      )}
    </div>
  )
}
