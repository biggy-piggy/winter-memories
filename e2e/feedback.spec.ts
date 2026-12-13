import { test, expect } from '@playwright/test'
import { button, card, checkbox, choose, currentId, section } from './helpers'

test.use({ viewport: { width: 1440, height: 840 } })

test('Wordmark opens a fresh catalog and preserves the unfinished round', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Наруто').click()
  const pending = await currentId(page)
  const logo = page.getByRole('link', { name: /Winter Memories/i })
  await logo.click()
  await expect(page.locator('.cover-grid')).toBeVisible()
  await page.getByRole('searchbox').fill('qwe')
  await logo.click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
  await button(page, 'Вернуться к карточке').click()
  await expect(card(page)).toHaveAttribute('data-id', pending)
  await section(page, 'Гарем')
  await logo.click()
  await expect(page.locator('.cover-grid')).toBeVisible()
  await button(page, 'Блич').first().click()
  await expect(card(page)).toContainText('Блич')
})

test('Empty history and previous searches stay readable when clearing the field in a full sidebar', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Наруто').click()
  await button(page, 'История поиска').click()
  const panel = page.locator('.search-history')
  const visible = async () => expect(await panel.evaluate((el) => el.clientHeight)).toBeGreaterThan(76)
  await expect(panel).toBeVisible()
  await visible()
  const input = page.getByRole('searchbox')
  for (const term of ['zq_unknown', 'блич', 'блич']) {
    await input.fill(term)
    await input.press('Enter')
    await expect(button(page, 'История поиска')).toHaveAttribute('aria-expanded', 'false')
  }
  await button(page, 'История поиска').click()
  await button(page, 'Очистить поиск').click()
  await expect(input).toHaveValue('')
  await visible()
  await expect(button(panel, 'блич')).toHaveCount(1)
  await expect(button(panel, 'zq_unknown')).toBeInViewport()
  await expect(button(panel, 'Закрыть историю')).toBeInViewport()
  await button(panel, 'блич').click()
  await expect(input).toHaveValue('блич')
})

test('List and grid choice persists across tabs and reload, sort chevron has a gutter', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Наруто').click()
  await choose(page, 'В гарем')
  await section(page, 'Гарем')
  await button(page, 'Список').click()
  await expect(button(page, 'Список')).toHaveAttribute('aria-pressed', 'true')
  await section(page, 'Статистика')
  await section(page, 'Гарем')
  await expect(button(page, 'Список')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(button(page, 'Список')).toHaveAttribute('aria-pressed', 'true')
  const order = page.getByRole('combobox', { name: 'Сортировка' })
  expect(
    await order.evaluate((e) => parseFloat(getComputedStyle(e).paddingRight)),
  ).toBeGreaterThanOrEqual(32)
  await order.selectOption('name')
  await expect(order).toHaveValue('name')
  await button(page, 'Сетка').click()
  await expect(button(page, 'Сетка')).toHaveAttribute('aria-pressed', 'true')
})

test('Both scrolling sidebars leave space for the keyboard focus ring', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Наруто').click()
  await expect(card(page)).toBeVisible()
  for (const locator of [
    button(page, 'Глобальный подбор'),
    checkbox(page, 'Мужской'),
    button(page, 'Применить'),
  ]) {
    await page.keyboard.press('Tab')
    await locator.focus()
    const slack = await locator.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const clip = el.closest('.scroll')!.getBoundingClientRect()
      const css = getComputedStyle(el)
      return (
        Math.min(box.left - clip.left, clip.right - box.right) -
        parseFloat(css.outlineOffset) -
        parseFloat(css.outlineWidth)
      )
    })
    expect(slack).toBeGreaterThanOrEqual(0)
  }
})

test('Drag travels across both sidebars and desktop controls share the same exit animation', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Наруто').click()
  const a = await currentId(page)
  const box = (await card(page).boundingBox())!
  const y = box.y + box.height * 0.35
  const x = box.x + box.width / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 454, y, { steps: 10 })
  const target = await checkbox(page, 'Мужской').boundingBox()
  expect(
    await page.evaluate(
      ({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[data-testid=current-hero]'),
      { x: target!.x + 15, y: target!.y + 20 },
    ),
  ).toBe(true)
  await page.mouse.move(x - 454, y, { steps: 15 })
  expect(
    await page.evaluate(
      ({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[data-testid=current-hero]'),
      { x: x - 390, y },
    ),
  ).toBe(true)
  await page.mouse.up()
  await expect(card(page)).not.toHaveAttribute('data-id', a)
  await page.evaluate(() => {
    const original = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      if (this.closest('[data-testid=current-hero]'))
        sessionStorage.setItem('motion', JSON.stringify([frames, options]))
      return original.call(this, frames, options)
    }
  })
  for (const [text, sign] of [
    ['В гарем', 1],
    ['Не в моём вкусе', -1],
  ] as const) {
    const next = await currentId(page)
    await page
      .locator('.pick-side')
      .getByRole('button', { name: new RegExp(text) })
      .click()
    await expect(card(page)).not.toHaveAttribute('data-id', next)
    const [frames, options] = JSON.parse((await page.evaluate(() => sessionStorage.getItem('motion')))!)
    expect(options.duration).toBeGreaterThanOrEqual(300)
    expect(
      parseFloat(frames.at(-1).transform.match(/translate(?:3d|X)\(([-.\d]+)/)[1]) * sign,
    ).toBeGreaterThan(720)
  }
  await section(page, 'Гарем')
  await expect(page.getByRole('status')).toHaveText('1 из 1')
})

test('The moving portrait covers the action bar on landscape phones, including after release', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await button(page, 'Наруто').click()
  const first = await currentId(page)
  const face = page.locator('.swipe-face')
  const box = (await face.boundingBox())!
  const target = (await button(card(page), 'Не в моём вкусе').boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const point = { x: target.x + target.width / 2, y: target.y + target.height / 2 }
  const top = () =>
    page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('.swipe-face')), point)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(point.x, y, { steps: 10 })
  expect(await top()).toBe(true)
  await page.mouse.up()
  expect(await top()).toBe(true)
  await expect(card(page)).not.toHaveAttribute('data-id', first)
})
