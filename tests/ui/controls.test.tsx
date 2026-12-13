import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  ActionBar,
  Button,
  CharacterCard,
  FilterChip,
  Portrait,
  RoomTile,
  SectionTitle,
  ThemeProvider,
  Wordmark,
  useTheme,
  useTokens,
} from '../../src/ui'

const idle = () => {}
const render = (content: React.ReactNode) =>
  renderToStaticMarkup(<ThemeProvider theme="dark">{content}</ThemeProvider>)

it('provides the chosen theme and the matching palette to child screens', () => {
  function Example() {
    return (
      <span>
        {useTheme()} {useTokens().accent}
      </span>
    )
  }
  expect(render(<Example />)).toContain('dark #E2A0B2')
  expect(
    renderToStaticMarkup(
      <ThemeProvider theme="light">
        <Example />
      </ThemeProvider>,
    ),
  ).toContain('light #A15169')
})

it('preserves the section name as a heading alongside the wordmark', () => {
  const html = render(
    <>
      <Wordmark />
      <SectionTitle>Подбор</SectionTitle>
    </>,
  )
  expect(html).toMatch(/winter memories/i)
  expect(html).toMatch(/role="heading"|<h1/)
  expect(html).toContain('Подбор')
})

describe('Карточка', () => {
  const name = 'Хосэ Рауль Капабланка-и-Граупера'
  it('keeps a long name and a link to the title when no portrait is available', () => {
    const html = render(<CharacterCard name={name} title="Тайтл" portrait={null} onTitlePress={idle} />)
    expect(html).toContain(name)
    expect(html).toContain('Тайтл')
    expect(html).toContain('role="button"')
    expect(html).toContain('Портрет недоступен')
    expect(html).not.toContain('<img')
  })

  it('uses the local image without rendering a fallback over it', () => {
    const html = render(<Portrait name={name} uri="/catalog/hero.webp" />)
    expect(html).toContain('src="/catalog/hero.webp"')
    expect(html).toContain(name)
    expect(html).not.toContain('Портрет недоступен')
  })

  it('does not request a remote portrait from catalog data', () => {
    for (const uri of ['https://example.test/hero.webp', '//example.test/hero.webp']) {
      const html = render(<Portrait name={name} uri={uri} />)
      expect(html).not.toContain('example.test')
      expect(html).toContain('Портрет недоступен')
    }
  })
})

describe('Действия', () => {
  it.each(['pick', 'review'] as const)(
    'labels %s decisions and only disables undo when nothing is reversible',
    (mode) => {
      const html = render(<ActionBar mode={mode} canUndo={false} onAction={idle} />)
      expect(html).toContain('Не в моём вкусе')
      expect(html).toContain('Пропустить')
      expect(html).toContain('В гарем')
      expect(html).toContain('Отменить')
      expect(html.match(/aria-disabled="true"/g)).toHaveLength(1)
      expect(render(<ActionBar mode={mode} canUndo onAction={idle} />)).not.toContain(
        'aria-disabled="true"',
      )
    },
  )

  it('makes all three destinations explicit in room sorting mode', () => {
    const html = render(<ActionBar mode="sort" canUndo onAction={idle} />)
    expect(html).toContain('Грязнульки')
    expect(html).toContain('Просто краш')
    expect(html).toContain('Фавориты')
    expect(html).not.toContain('Не в моём вкусе')
  })

  it('disables every command while waiting for the storage transaction', () => {
    const html = render(<ActionBar mode="pick" canUndo busy onAction={idle} />)
    expect(html).toContain('aria-busy="true"')
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(4)
    const button = render(<Button label="Сохранить" onPress={idle} busy />)
    expect(button).toContain('aria-busy="true"')
    expect(button).toContain('aria-disabled="true"')
  })
})

it('exposes filter selection and disabled state to assistive technology', () => {
  const html = render(
    <FilterChip variant="checkbox" label="Не указан" selected disabled onPress={idle} />,
  )
  expect(html).toContain('Не указан')
  expect(html).toContain('role="checkbox"')
  expect(html).toContain('aria-checked="true"')
  expect(html).toContain('aria-disabled="true"')
  expect(render(<FilterChip label="Все" selected={false} onPress={idle} />)).toContain(
    'aria-checked="false"',
  )
})

it('keeps empty rooms visible with a count', () => {
  const html = render(<RoomTile room="crush" count={0} selected onPress={idle} />)
  expect(html).toContain('Просто краш')
  expect(html).toContain('>0<')
  expect(html).toContain('aria-pressed="true"')
})
