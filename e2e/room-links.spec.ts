import { test, expect } from '@playwright/test'
import { collection30 } from '../tests/fixtures/pilot'
import { button, filterCollection, heroes, openFixture, section } from './helpers'

test('P03. A room link opens the requested scope and keeps it across reload', async ({ page }) => {
  await openFixture(page, collection30.catalog, collection30.state, '/harem?room=favorite')
  const status = page.getByRole('status')
  await expect(status).toHaveText('8 из 8')
  await expect(button(page, 'Фавориты, 8')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Грязнульки, 5').click()
  await expect(page).toHaveURL('/harem?room=dirty')
  await page.reload()
  await expect(status).toHaveText('5 из 5')
  await expect(heroes(page)).toHaveCount(5)
  await button(page, 'Весь гарем').click()
  await expect(page).toHaveURL('/harem')
  await expect(status).toHaveText('30 из 30')
})

test('P03. In-page room changes retain filters. Fresh visits and invalid links reset them', async ({
  page,
}) => {
  await openFixture(page, collection30.catalog, collection30.state, '/harem?room=missing')
  const status = page.getByRole('status')
  await expect(status).toHaveText('30 из 30')
  await filterCollection(page, 'X', 'Y')
  await button(page, 'Фавориты, 8').click()
  await expect(page).toHaveURL('/harem?room=favorite')
  await expect(status).toHaveText('3 из 8')
  await button(page, 'Весь гарем').click()
  await expect(page).toHaveURL('/harem')
  await expect(status).toHaveText('3 из 30')
  await button(page, 'Просто краш, 17').click()
  await expect(page).toHaveURL('/harem?room=crush')
  await section(page, 'Статистика')
  await expect(status).toHaveText('0 из 17')
  await section(page, 'Гарем')
  await expect(page).toHaveURL('/harem')
  await expect(status).toHaveText('30 из 30')
})
