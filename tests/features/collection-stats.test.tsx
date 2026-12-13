import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { collectionDefaults, type CollectionFilter } from '../../src/contracts/model'
import { HaremScreen } from '../../src/features/harem/HaremScreen'
import { StatsScreen } from '../../src/features/stats/StatsScreen'
import { collection30, overlap3 } from '../fixtures/pilot'

const selected: CollectionFilter = {
  ...collectionDefaults(),
  workIds: ['X', 'Y'],
  rooms: ['favorite'],
}
const props = { catalog: collection30.catalog, snapshot: collection30.state }
const idle = () => {}

test('H03. The selected sort order and name constrain the visible cards', () => {
  const filter = { ...selected, name: '0', order: 'name' as const }
  const html = renderToStaticMarkup(<HaremScreen {...props} filter={filter} onPick={idle} />)
  expect(html).toContain('value="0"')
  expect(html).toContain('Сортировка')
  expect([...html.matchAll(/data-id="(\d+)"/g)].map((match) => match[1])).toEqual(['01', '02', '03'])
})

test.each([
  { filter: selected, count: '3 из 30' },
  { filter: { ...selected, rooms: [], scope: 'favorite' as const }, count: '3 из 8' },
])('H04. The collection and stats both show $count with only matching titles', ({ filter, count }) => {
  const list = renderToStaticMarkup(<HaremScreen {...props} filter={filter} onPick={idle} />)
  const report = renderToStaticMarkup(<StatsScreen {...props} filter={filter} />)
  expect(list).toContain(count)
  expect(report).toContain(count)
  expect(list.match(/data-id=/g)).toHaveLength(3)
  expect(report).toMatch(/>X<[^]*?>2 из 3<[^]*?>66,7 %</)
  expect(report).toMatch(/>Y<[^]*?>1 из 3<[^]*?>33,3 %</)
  expect(report).toContain('100 %')
})

test('H05. Both overlapping genres show two of three, with no renormalization', () => {
  const html = renderToStaticMarkup(
    <StatsScreen catalog={overlap3.catalog} snapshot={overlap3.state} filter={collectionDefaults()} />,
  )
  const genres = html.match(/<section[^>]*aria-label="Жанры"[^]*?<\/section>/)?.[0]
  expect(genres).toContain('Экшен')
  expect(genres).toContain('Драма')
  expect(genres?.match(/66,7 %/g)).toHaveLength(2)
  expect(genres?.match(/2 из 3/g)).toHaveLength(2)
})

test('H05. Empty filtered results offer reset on either screen without invalid percentages', () => {
  const filter: CollectionFilter = { ...selected, rooms: [], scope: 'favorite', name: 'absent' }
  for (const screen of [
    <HaremScreen {...props} filter={filter} onPick={idle} />,
    <StatsScreen {...props} filter={filter} />,
  ]) {
    const html = renderToStaticMarkup(screen)
    expect(html).toContain('0 из 8')
    expect(html).toContain('Сбросить всё')
    expect(html).not.toContain('Комната пока пуста')
    expect(html).not.toMatch(/NaN|Infinity|0 %/)
  }
})

test('H03. The active room offers a way back even when it has no members', () => {
  const filter: CollectionFilter = { ...collectionDefaults(), scope: 'dirty' }
  const input = { catalog: overlap3.catalog, snapshot: overlap3.state, filter }
  for (const view of [<HaremScreen {...input} onPick={idle} />, <StatsScreen {...input} />]) {
    const html = renderToStaticMarkup(view)
    expect(html).toContain('Весь гарем')
    expect(html).toContain('Комната пока пуста')
    expect(html).toContain('0 из 0')
  }
})

test('H03. The card button describes room, title and personal tags without relying on icons', () => {
  const html = renderToStaticMarkup(
    <HaremScreen {...props} filter={{ ...selected, name: '01' }} onPick={idle} />,
  )
  expect(html.match(/data-id=/g)).toHaveLength(1)
  const card = html.match(/<button[^>]*data-id="01"[^>]*>/)?.[0]
  expect(card).toContain('aria-description="X · Фавориты · мечта · =1+1"')
})
