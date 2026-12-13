import React from 'react'
import { ChartNoAxesColumn } from 'lucide-react'
import type { Distribution } from '../../contracts/model'
import { selectCollection } from '../../domain/selection'
import { statistics } from '../../domain/statistics'
import { roomIcons, roomLabels } from '../../ui'
import { ExportButton } from '../export/ExportButton'
import { CollectionHeading, CollectionFilters, type CollectionProps } from '../harem/CollectionFilters'
import './stats.css'

const number = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 })

function Chart({ title, rows, total }: { title: string; rows: Distribution[]; total: number }) {
  return (
    <section className="stats-chart" aria-label={title}>
      <h2>{title}</h2>
      {!rows.length ? (
        <p className="muted">Нет данных</p>
      ) : (
        <ul>
          {rows.map(({ label, count, share }, index) => (
            <li key={index}>
              <span>{label}</span>
              <span>
                {count} из {total}
              </span>
              <span>{number.format(share * 100)} %</span>
              <div className="stats-track" aria-hidden>
                <div style={{ width: share * 100 + '%' }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {title === 'Жанры' && (
        <p className="muted">
          У героя может быть несколько жанров, поэтому сумма долей иногда превышает 100 %.
        </p>
      )}
    </section>
  )
}

export function StatsScreen({ catalog, snapshot, filter }: CollectionProps) {
  const selection = selectCollection(catalog, snapshot, filter)
  const total = selection.ids.length
  const report = statistics(catalog, snapshot, selection)
  return (
    <div className="page wm-collection">
      <CollectionHeading title="Статистика" selection={selection} />
      <div className="stats-layout">
        <aside className="stats-summary">
          <div className="stats-rooms" role="group" aria-label="Герои по комнатам">
            {(['crush', 'favorite', 'dirty'] as const).map((room) => {
              const Icon = roomIcons[room]
              const count = report.rooms.find((r) => r.label === roomLabels[room])?.count ?? 0
              return (
                <div key={room}>
                  <Icon aria-hidden size={21} />
                  <span>{roomLabels[room]}</span>
                  <strong>{count}</strong>
                </div>
              )
            })}
          </div>
          <CollectionFilters catalog={catalog} snapshot={snapshot} filter={filter} />
          <ExportButton selection={selection} />
        </aside>
        {total ? (
          <div className="stats-charts">
            <Chart title="Тайтлы" rows={report.works} total={total} />
            <Chart title="Жанры" rows={report.genres} total={total} />
            <Chart title="Пол" rows={report.genders} total={total} />
          </div>
        ) : (
          <div className="collection-empty">
            <ChartNoAxesColumn aria-hidden size={36} />
            <h2>
              {selection.total
                ? 'Нет совпадений'
                : filter.scope
                  ? 'Комната пока пуста'
                  : 'В гареме пока никого нет'}
            </h2>
            <p>
              {selection.total
                ? 'Измените запрос или сбросьте фильтры.'
                : 'Добавьте героев, чтобы увидеть статистику.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
