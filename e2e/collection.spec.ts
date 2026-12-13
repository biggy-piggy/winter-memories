import { test, expect, type Page } from '@playwright/test'
import { small, collection30, overlap3 } from '../tests/fixtures/pilot'
import { button, card, choose, heroes, openFixture, section, filterCollection } from './helpers'

test('H01/H02. Sorting distributes three heroes without duplication. Only skipped crushes repeat', async ({
  page,
}) => {
  await openFixture(page, small)
  await button(page, 'X').click()
  for (let n = 0; n < 3; n++) await choose(page, 'В гарем')
  await section(page, 'Гарем')
  await expect(button(page, 'Просто краш, 3')).toBeVisible()
  await button(page, 'Распределить').click()
  const favorite = await choose(page, 'Фавориты')
  await button(page, 'Отменить').click()
  await expect(card(page)).toHaveAttribute('data-id', favorite)
  await expect(button(card(page), 'Отменить')).toBeDisabled()
  await choose(page, 'Фавориты')
  const dirty = await choose(page, 'Грязнульки')
  const crush = await choose(page, 'Просто краш')
  await expect(page.getByText('Просмотрено 3 · Перемещено 2')).toBeVisible()
  await button(page, 'Распределить оставшихся').click()
  await expect(card(page)).toHaveAttribute('data-id', crush)
  await choose(page, 'Просто краш')
  await expect(page.getByText('Просмотрено 1 · Перемещено 0')).toBeVisible()
  await button(page, 'Перейти в гарем').click()
  await expect(page.getByRole('status')).toHaveText('3 из 3')
  for (const [name, id] of [
    ['Фавориты', favorite],
    ['Грязнульки', dirty],
    ['Просто краш', crush],
  ]) {
    await button(page, name + ', 1').click()
    await expect(heroes(page)).toHaveAttribute('data-id', id)
    await button(page, 'Весь гарем').click()
  }
})

test('H02. Manual moves and multiline tags survive a fresh load, removal requires confirmation', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Магическая битва').click()
  const id = await choose(page, 'В гарем')
  await section(page, 'Гарем')
  await heroes(page).click()
  const dialog = page.getByRole('dialog')
  await expect(button(dialog, 'Просто краш')).toHaveAttribute('aria-pressed', 'true')
  await button(dialog, 'Фавориты').click()
  await expect(button(dialog, 'Фавориты')).toHaveAttribute('aria-pressed', 'true')
  const tags = dialog.getByRole('textbox', { name: 'Личные теги' })
  await tags.fill('звезда\nна память')
  await button(dialog, 'Сохранить теги').click()
  await expect(button(dialog, 'Сохранить теги')).toBeDisabled()
  await button(dialog, 'Назад').click()
  await page.reload()
  await expect(heroes(page)).toHaveAttribute('data-id', id)
  await expect(button(page, 'Просто краш, 0')).toBeVisible()
  await button(page, 'Фавориты, 1').click()
  await heroes(page).click()
  await expect(tags).toHaveValue('звезда\nна память')
  await expect(button(dialog, 'Фавориты')).toHaveAttribute('aria-pressed', 'true')
  await button(dialog, 'Удалить из гарема').click()
  await button(dialog, 'Отмена').click()
  await expect(tags).toHaveValue('звезда\nна память')
  await button(dialog, 'Удалить из гарема').click()
  await button(dialog, 'Удалить').click()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('status')).toHaveText('0 из 0')
  await expect(button(page, 'Распределить')).toBeDisabled()
})

test('H03. Detail preserves the selected room and scroll position. Sorts and list view preserve membership', async ({
  page,
}) => {
  await openFixture(page, collection30.catalog, collection30.state, '/harem')
  await button(page, 'Фавориты, 8').click()
  await filterCollection(page, 'X', 'Y')
  const status = page.getByRole('status')
  await expect(status).toHaveText('3 из 8')
  await button(page, '01').scrollIntoViewIfNeeded()
  const scroll = () => page.getByRole('main').evaluate((el) => el.scrollTop)
  const before = await scroll()
  await button(page, '01').click()
  await button(page.getByRole('dialog'), 'Назад').click()
  await expect(status).toHaveText('3 из 8')
  await expect.poll(scroll).toBe(before)
  await button(page, 'Список').click()
  await expect(button(page, 'Список')).toHaveAttribute('aria-pressed', 'true')
  const order = page.getByRole('combobox', { name: 'Сортировка' })
  for (const [sort, ids] of [
    ['name', ['01', '02', '03']],
    ['title', ['01', '02', '03']],
    ['newest', ['03', '02', '01']],
  ] as const) {
    await order.selectOption(sort)
    await expect
      .poll(() => heroes(page).evaluateAll((items) => items.map((el) => el.getAttribute('data-id'))))
      .toEqual(ids)
  }
  await section(page, 'Подбор')
  await section(page, 'Гарем')
  await expect(status).toHaveText('30 из 30')
  await expect(heroes(page)).toHaveCount(30)
})

async function expectShare(page: Page, chart: string, label: string, fraction: string, percent: string) {
  const row = page
    .getByRole('region', { name: chart })
    .getByRole('listitem')
    .filter({ has: page.getByText(label, { exact: true }) })
  await expect(row.getByText(fraction, { exact: true })).toBeVisible()
  await expect(row.getByText(percent, { exact: true })).toBeVisible()
}

test('H04. The denominator follows room scope. Statistics use the same filtered heroes', async ({
  page,
}) => {
  await openFixture(page, collection30.catalog, collection30.state, '/harem')
  await filterCollection(page, 'X', 'Y', 'Фавориты')
  const status = page.getByRole('status')
  await expect(status).toHaveText('3 из 30')
  await button(page, 'Фавориты, 8').click()
  await expect(status).toHaveText('3 из 8')
  const input = page.getByRole('searchbox', { name: 'Поиск по имени' })
  await input.fill('2')
  await expect(heroes(page)).toHaveAttribute('data-id', '02')
  await input.clear()
  await filterCollection(page, 'Манга')
  await expect(heroes(page)).toHaveAttribute('data-id', '01')
  await filterCollection(page, 'Манга')
  await section(page, 'Статистика')
  await expect(status).toHaveText('3 из 8')
  await expectShare(page, 'Тайтлы', 'X', '2 из 3', '66,7 %')
  await expectShare(page, 'Тайтлы', 'Y', '1 из 3', '33,3 %')
  await expectShare(page, 'Пол', 'Мужской', '3 из 3', '100 %')
  await button(page, 'Сбросить всё').click()
  await expect(status).toHaveText('8 из 8')
  await button(page, 'Весь гарем').click()
  await expect(status).toHaveText('30 из 30')
})

test('H05. Genres can overlap. Empty results show no invalid percentages and can be reset', async ({
  page,
}) => {
  await openFixture(page, overlap3.catalog, overlap3.state, '/stats')
  for (const genre of ['Экшен', 'Драма']) await expectShare(page, 'Жанры', genre, '2 из 3', '66,7 %')
  await filterCollection(page, 'Женский')
  await expect(page.getByRole('status')).toHaveText('0 из 3')
  await expect(page.getByText('Нет совпадений')).toBeVisible()
  await expect(page.getByRole('main')).not.toContainText(/NaN|Infinity/)
  await expect(button(page, 'Скачать Excel')).toBeDisabled()
  await button(page, 'Сбросить всё').click()
  await expect(page.getByRole('status')).toHaveText('3 из 3')
  await expectShare(page, 'Жанры', 'Драма', '2 из 3', '66,7 %')
})
