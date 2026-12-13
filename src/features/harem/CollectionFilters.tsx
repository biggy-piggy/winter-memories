import React, { useState } from 'react'
import { ArrowLeft, ChevronUp, ListFilter, RotateCcw } from 'lucide-react'
import {
  collectionDefaults,
  type Catalog,
  type CollectionFilter,
  type Selection,
  type Snapshot,
} from '../../contracts/model'
import { currentEntry, titleFor } from '../../domain/selection'
import { genderLabels, roomLabels } from '../../domain/statistics'
import { useCollection } from '../../session/collection'
import { Button, FilterChip, SectionTitle } from '../../ui'
import { formatNames } from '../pick/config'
import './collection.css'

export type CollectionProps = {
  catalog: Catalog
  snapshot: Snapshot
  filter: CollectionFilter
}

export function CollectionHeading({ title, selection }: { title: string; selection: Selection }) {
  return (
    <header className="row between">
      <SectionTitle>{title}</SectionTitle>
      <strong className="collection-count" role="status">
        {selection.ids.length} из {selection.total}
      </strong>
    </header>
  )
}

function titleOptions(catalog: Catalog, snapshot: Snapshot) {
  const works = new Map(catalog.works.map((w) => [w.id, w.ru || w.en]))
  // Saved editions can still be filtered after the work leaves the catalog.
  for (const d of Object.values(snapshot.decisions)) {
    if (d.status !== 'kept') continue
    for (const e of currentEntry(catalog, d.entry).editions) {
      if (!works.has(e.workId)) works.set(e.workId, titleFor(catalog, e))
    }
  }
  return [...works].sort((a, b) => a[1].localeCompare(b[1], 'ru'))
}

function toggle<T>(items: T[], item: T) {
  return items.includes(item) ? items.filter((v) => v !== item) : [...items, item]
}

export function CollectionFilters({ catalog, snapshot, filter }: CollectionProps) {
  const setFilter = useCollection((s) => s.setFilter)
  const [expanded, setExpanded] = useState(false)
  const active =
    filter.workIds.length + filter.rooms.length + filter.genders.length + filter.formats.length
  const clear = () => setFilter({ ...collectionDefaults(), scope: filter.scope })
  return (
    <div className="collection-filters">
      {filter.scope && (
        <div className="row between collection-scope">
          <Button
            variant="ghost"
            icon={ArrowLeft}
            label="Весь гарем"
            onPress={() => setFilter({ ...filter, scope: null })}
          />
          <strong>{roomLabels[filter.scope]}</strong>
        </div>
      )}
      <div className="row collection-search">
        <input
          type="search"
          className="field"
          placeholder="Поиск по имени"
          aria-label="Поиск по имени"
          value={filter.name}
          onChange={(e) => setFilter({ ...filter, name: e.target.value })}
        />
        <button aria-expanded={expanded} aria-label="Фильтры" onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp aria-hidden size={19} /> : <ListFilter aria-hidden size={19} />}
          <span>Фильтры</span>
          {active > 0 && <b>{active}</b>}
        </button>
      </div>
      {(expanded || active > 0 || filter.name || filter.order !== 'newest') && (
        <Button label="Сбросить всё" icon={RotateCcw} variant="ghost" onPress={clear} />
      )}
      {expanded && (
        <div className="collection-options">
          {!filter.scope && (
            <div role="group" aria-label="Комната">
              <h3>Комната</h3>
              {(Object.keys(roomLabels) as (keyof typeof roomLabels)[]).map((room) => (
                <FilterChip
                  key={room}
                  label={roomLabels[room]}
                  selected={filter.rooms.includes(room)}
                  onPress={() => setFilter({ ...filter, rooms: toggle(filter.rooms, room) })}
                />
              ))}
            </div>
          )}
          <div role="group" aria-label="Тайтлы">
            <h3>Тайтлы</h3>
            <div className="collection-works scroll">
              {titleOptions(catalog, snapshot).map(([id, label]) => (
                <FilterChip
                  key={id}
                  label={label}
                  variant="checkbox"
                  selected={filter.workIds.includes(id)}
                  onPress={() => setFilter({ ...filter, workIds: toggle(filter.workIds, id) })}
                />
              ))}
            </div>
          </div>
          <div role="group" aria-label="Пол">
            <h3>Пол</h3>
            {(Object.keys(genderLabels) as (keyof typeof genderLabels)[]).map((gender) => (
              <FilterChip
                key={gender}
                label={genderLabels[gender]}
                selected={filter.genders.includes(gender)}
                onPress={() => setFilter({ ...filter, genders: toggle(filter.genders, gender) })}
              />
            ))}
          </div>
          <div role="group" aria-label="Формат">
            <h3>Формат</h3>
            {(Object.keys(formatNames) as (keyof typeof formatNames)[]).map((format) => (
              <FilterChip
                key={format}
                label={formatNames[format]}
                selected={filter.formats.includes(format)}
                onPress={() => setFilter({ ...filter, formats: toggle(filter.formats, format) })}
              />
            ))}
          </div>
          <Button label="Готово" onPress={() => setExpanded(false)} />
        </div>
      )}
    </div>
  )
}
