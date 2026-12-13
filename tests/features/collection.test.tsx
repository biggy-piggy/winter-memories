import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { collectionDefaults, initialSnapshot } from '../../src/contracts/model'
import { HaremScreen } from '../../src/features/harem/HaremScreen'
import { HeroDetail } from '../../src/features/harem/HeroDetail'
import { collection30, overlap3 } from '../fixtures/pilot'

const idle = () => {}

test('H01. Room counts include only kept characters, even after the catalog drops them', () => {
  const { catalog, state } = collection30
  const snapshot = {
    ...state,
    decisions: { ...state.decisions, '99': { status: 'skipped' as const } },
  }
  const html = renderToStaticMarkup(
    <HaremScreen
      filter={collectionDefaults()}
      catalog={{ ...catalog, heroes: [] }}
      snapshot={snapshot}
      onPick={idle}
    />,
  )
  expect(html).toContain('30 из 30')
  expect(html).toContain('Просто краш, 17')
  expect(html).toContain('Фавориты, 8')
  expect(html).toContain('Грязнульки, 5')
  expect(html).toContain('мечта')
  const ids = [...html.matchAll(/data-id="(\d+)"/g)].map((match) => match[1])
  expect(ids).toHaveLength(30)
  expect(ids[0]).toBe('30')
  expect(ids.at(-1)).toBe('01')
})

test('H01. An empty collection offers a way to pick characters and cannot start sorting', () => {
  const html = renderToStaticMarkup(
    <HaremScreen
      filter={collectionDefaults()}
      catalog={overlap3.catalog}
      snapshot={initialSnapshot()}
      onPick={idle}
    />,
  )
  expect(html).toContain('0 из 0')
  expect(html).toContain('Просто краш, 0')
  expect(html).toContain('Фавориты, 0')
  expect(html).toContain('Грязнульки, 0')
  expect(html).toContain('К подбору')
  expect(html).not.toContain('data-id=')
  expect(html.match(/<button[^>]*aria-label="Распределить"[^>]*>/)?.[0]).toContain(
    'aria-disabled="true"',
  )
})

test('H02. The detail editor opens on the actual room and keeps individual tags on separate lines', () => {
  const decision = collection30.state.decisions['01']
  if (decision.status !== 'kept') throw Error('Expected a kept character')
  const html = renderToStaticMarkup(
    <HeroDetail catalog={collection30.catalog} decision={decision} onClose={idle} />,
  )
  expect(html).toContain('мечта\n=1+1')
  expect(html).toMatch(/<[^>]*aria-label="Фавориты"[^>]*aria-pressed="true"/)
  expect(html).toContain('Удалить из гарема')
  expect(html).not.toContain('aria-label="Удалить"')
})
