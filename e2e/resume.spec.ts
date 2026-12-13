import { test, expect, type Page } from '@playwright/test'
import { button, checkbox, card, choose, currentId, openFixture, section } from './helpers'
import { small } from '../tests/fixtures/pilot'

async function abortNext(page: Page) {
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      IDBObjectStore.prototype.put = original
      const put = original.call(this, value, key)
      put.onsuccess = () => this.transaction.abort()
      return put
    }
  })
}
test('return to the pending pick after sorting and retry a failed sort start', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('searchbox').fill('NARUTO')
  await button(page, 'Наруто').click()
  const id = await choose(page, 'В гарем')
  const pending = await currentId(page)
  await section(page, 'Гарем')
  await abortNext(page)
  await button(page, 'Распределить').click()
  await button(page, 'Повторить').click()
  await expect(card(page)).toHaveAttribute('data-id', id)
  await page.reload()
  await button(page, 'Назад в гарем').click()
  await section(page, 'Подбор')
  await expect(card(page)).toHaveAttribute('data-id', pending)
  await button(page, 'Поиск').click()
  await button(page, 'История поиска').click()
  await expect(button(page, 'NARUTO')).toHaveCount(1)
})
test('mobile filter failures can be retried from inside the modal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openFixture(page, small)
  await button(page, 'X').click()
  await button(page, 'Фильтры').click()
  await checkbox(page, 'Женский').click()
  await abortNext(page)
  await button(page, 'Применить').click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('alert')).toBeVisible()
  await button(sheet, 'Повторить').click()
  await expect(sheet).not.toBeVisible()
  await expect(card(page)).toHaveAttribute('data-id', 'b')
})
test('review retains cursor with unchanged filters and counts manga separately', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  await openFixture(page, small)
  await button(page, 'X').click()
  await choose(page, 'Пропустить')
  for (let i = 0; i < 4; i++) await choose(page, 'Не в моём вкусе')
  await button(page, 'Пересмотреть').click()
  await choose(page, 'В гарем')
  const id = await currentId(page)
  await button(page, 'Применить').click()
  await expect(card(page)).toHaveAttribute('data-id', id)
  await expect(page.getByText('Карточка 2 из 5')).toBeVisible()
  const work = button(page, 'X').first()
  await expect(work).toContainText('Отсмотрен полностью · 5 из 5')
  await expect(work).toContainText('Манга · Частично отсмотрен · 3 из 4')
  await checkbox(page, 'Мужской').click()
  await button(page, 'Применить').click()
  await expect(card(page)).toBeVisible()
})
test('changing primary format clears a previously selected manga volume', async ({ page }) => {
  const catalog = {
    ...small,
    editions: small.editions.map((e) =>
      e.id === 'XM' ? { ...e, parts: [...e.parts, { id: 'my', name: 'my' }] } : e,
    ),
  }
  await page.setViewportSize({ width: 1280, height: 840 })
  await openFixture(page, catalog)
  await button(page, 'X').click()
  await checkbox(page, 'Манга').click()
  await checkbox(page, 'Аниме').click()
  await page.getByRole('combobox', { name: 'Том' }).selectOption('mx')
  await checkbox(page, 'Аниме').click()
  await expect(page.getByRole('combobox', { name: 'Сезон' })).toHaveValue('')
})
