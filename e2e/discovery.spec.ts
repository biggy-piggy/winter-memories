import { test, expect } from '@playwright/test'
import { small } from '../tests/fixtures/pilot'
import { button, card, checkbox, choose, currentId, heroes, openFixture, section } from './helpers'

test('D01. Title aliases return the same work, submitted searches persist and drafts do not', async ({
  page,
}) => {
  await page.goto('/')
  const input = page.getByRole('searchbox', { name: 'Найти тайтл' })
  for (const [name, year, queries] of [
    ['Хайкью', '2014', ['Хайкью', 'Волейбол!!', '  hAiKyUU ']],
    ['Гачиакута', '2025', ['Гачиакута', 'Gachiakuta']],
  ] as const) {
    const match = button(page, name)
    for (const query of queries) {
      await input.fill(query)
      await expect(match).toContainText(year)
      await expect(match).toContainText('Аниме')
    }
    await input.press('Enter')
    await button(page, 'История поиска').click()
    await expect(button(page, queries.at(-1)!.trim())).toBeVisible()
    await button(page, 'Закрыть историю').click()
  }
  await input.fill('Неизвестный тайтл')
  await expect(page.getByText('Такого тайтла пока нет.', { exact: false })).toBeVisible()
  await page.reload()
  await button(page, 'История поиска').click()
  await expect(button(page, 'Неизвестный тайтл')).toHaveCount(0)
  await expect(button(page, 'Gachiakuta')).toBeVisible()
  await button(page, 'hAiKyUU').click()
  await expect(input).toHaveValue('hAiKyUU')
  await button(page, 'Хайкью').click()
  await expect(card(page)).toContainText('Хайкью')
})

test('D03/Q05. Gender union keeps unclassified appearances, hidden counts exclude resolved IDs', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openFixture(page, small)
  await button(page, 'X').click()
  await button(page, 'Фильтры').click()
  for (const label of ['Женский', 'Не указан', 'Включить филлеры']) await checkbox(page, label).click()
  await button(page, 'Применить').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const first = await choose(page, 'В гарем')
  const second = await currentId(page)
  expect([first, second].sort()).toEqual(['b', 'c'])
  await page.reload()
  await expect(card(page)).toHaveAttribute('data-id', second)
  await button(page, 'Фильтры').click()
  await expect(checkbox(page, 'Женский')).toBeChecked()
  await expect(checkbox(page, 'Не указан')).toBeChecked()
  await expect(checkbox(page, 'Включить филлеры')).not.toBeChecked()
  await button(page, 'Закрыть').click()
  await choose(page, 'В гарем')
  await expect(page.getByText(/Фильтры скрыли 3\./)).toBeVisible()
  await button(page, 'Изменить фильтры').click()
  await button(page, 'Сбросить всё').click()
  const rest = []
  for (let i = 0; i < 3; i++) rest.push(await choose(page, 'Пропустить'))
  expect(rest.sort()).toEqual(['a', 'd', 'e'])
  await expect(page.getByText('Просмотрено 3 · Добавлено 0')).toBeVisible()
})

test('Q01. Adding one shared hero in anime excludes that ID across manga and global pick', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  await openFixture(page, small)
  await button(page, 'X').click()
  await page.getByRole('combobox', { name: 'Сезон' }).selectOption('s1')
  await checkbox(page, 'Мужской').click()
  await button(page, 'Применить').click()
  await expect(card(page)).toHaveAttribute('data-id', 'a')
  await choose(page, 'В гарем')
  await expect(page.getByText('Просмотрено 1 · Добавлено 1')).toBeVisible()
  await checkbox(page, 'Манга').click()
  await checkbox(page, 'Аниме').click()
  await checkbox(page, 'Все').click()
  await button(page, 'Применить').click()
  await expect(page.getByText('Карточка 1 из 3')).toBeVisible()
  expect(['b', 'd', 'f']).toContain(await currentId(page))
  await button(page, 'Глобальный подбор').click()
  await expect(page.getByText('Карточка 1 из 6')).toBeVisible()
  const globalIds = []
  for (let i = 0; i < 6; i++) globalIds.push(await choose(page, 'В гарем'))
  expect(globalIds.sort()).toEqual(['b', 'c', 'd', 'e', 'f', 'g'])
  await button(page, 'Перейти в гарем').click()
  await expect(heroes(page)).toHaveCount(7)
  await expect(button(page, 'b')).toHaveCount(2)
})

test('Q02–Q04. Undo at the summary counts once, removal returns to review before rejections', async ({
  page,
}) => {
  await openFixture(page, small)
  await button(page, 'X').click()
  const rejected = await choose(page, 'Не в моём вкусе')
  const skipped = await choose(page, 'Пропустить')
  await choose(page, 'В гарем')
  await choose(page, 'В гарем')
  const last = await choose(page, 'В гарем')
  const total = page.getByText('Просмотрено 5 · Добавлено 3')
  await expect(total).toBeVisible()
  await button(page, 'Отменить').click()
  await expect(card(page)).toHaveAttribute('data-id', last)
  await expect(button(page, 'Отменить')).toBeDisabled()
  await choose(page, 'В гарем')
  await expect(total).toBeVisible()
  await button(page, 'Пересмотреть').click()
  await expect(card(page)).toHaveAttribute('data-id', skipped)
  await choose(page, 'В гарем')
  await expect(card(page)).toHaveAttribute('data-id', rejected)
  await choose(page, 'Не в моём вкусе')
  await button(page, 'Новый поиск').click()
  await expect(button(page, 'X').first()).toContainText('Отсмотрен полностью')
  await section(page, 'Гарем')
  await expect(heroes(page)).toHaveCount(4)
  await heroes(page)
    .and(page.locator(`[data-id="${last}"]`))
    .click()
  await button(page, 'Удалить из гарема').click()
  await button(page, 'Удалить').click()
  await expect(heroes(page)).toHaveCount(3)
  await section(page, 'Подбор')
  await button(page, 'Новый поиск').click()
  await expect(button(page, 'X').first()).toContainText('Частично отсмотрен · 4 из 5')
  await button(page, 'X').first().click()
  await button(page, 'Пересмотреть').click()
  await expect(card(page)).toHaveAttribute('data-id', last)
})

test('Q06. Completing a title globally counts toward it and a new season reopens its queue', async ({
  page,
}) => {
  const catalog = structuredClone(small)
  await openFixture(page, catalog)
  await button(page, 'Y').click()
  await choose(page, 'Пропустить')
  await button(page, 'Новый поиск').click()
  await expect(button(page, 'Y').first()).toContainText('Частично отсмотрен · 0 из 1')
  await button(page, 'Глобальный подбор').click()
  for (let n = 0; n < 6; n++) await choose(page, 'В гарем')
  await button(page, 'Пересмотреть').click()
  await expect(card(page)).toHaveAttribute('data-id', 'g')
  await choose(page, 'В гарем')
  await button(page, 'Новый поиск').click()
  await expect(button(page, 'Y').first()).toContainText('Отсмотрен полностью · 1 из 1')

  catalog.version = 'v2'
  catalog.editions.find((e) => e.id === 'YA')!.parts.push({ id: 's3', name: 'Сезон 3' })
  catalog.heroes.push({ id: 'new', en: 'New', ru: 'Новенький', gender: 'unknown', portrait: null })
  catalog.appearances.push({
    editionId: 'YA',
    partId: 's3',
    heroId: 'new',
    role: 'main',
    fillerOnly: false,
  })
  await page.reload()
  await button(page, 'Новый поиск').click()
  await expect(button(page, 'Y').first()).toContainText('Вышел новый сезон · 1 из 2')
  await button(page, 'Y').first().click()
  await expect(card(page)).toHaveAttribute('data-id', 'new')
})
