import { test, expect, type Page } from '@playwright/test'
import { button, card, currentId, section, heroes } from './helpers'

async function start(page: Page) {
  await page.goto('/')
  await button(page, 'Наруто').click()
  await expect(button(card(page), 'В гарем')).toBeEnabled()
  return currentId(page)
}

async function drag(page: Page, dx: number, dy = 0, fromEdge = false) {
  const box = (await card(page).boundingBox())!
  const x = box.x + (fromEdge ? 2 : box.width / 2)
  const y = box.y + box.height / 3
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 10 })
  await page.mouse.up()
}

test('U02. Edge, vertical and short drags do not choose a card. Mouse decisions can be undone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const first = await start(page)
  await drag(page, 146, 0, true)
  await drag(page, 5, 120)
  await drag(page, -24)
  await expect(card(page)).toHaveAttribute('data-id', first)
  await expect(button(page, 'Отменить')).toBeDisabled()
  await drag(page, -136)
  await expect(card(page)).not.toHaveAttribute('data-id', first)
  const second = await currentId(page)
  await button(page, 'Отменить').click()
  await expect(card(page)).toHaveAttribute('data-id', first)
  await drag(page, 136)
  await expect(card(page)).toHaveAttribute('data-id', second)
  await section(page, 'Гарем')
  await expect(heroes(page)).toHaveAttribute('data-id', first)
})

test('U02. Search caret movement and key repeats leave the card active for one deliberate arrow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  const first = await start(page)
  const search = page.getByRole('searchbox', { name: 'Найти тайтл' })
  await search.fill('JJK')
  await search.press('ArrowLeft')
  await search.press('ArrowRight')
  await expect(button(page, 'Магическая битва')).toBeVisible()
  await expect(card(page)).toHaveAttribute('data-id', first)
  await button(card(page), 'В гарем').focus()
  await page.keyboard.down('ArrowRight')
  await expect(card(page)).not.toHaveAttribute('data-id', first)
  const second = await currentId(page)
  await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  await page.reload()
  await expect(card(page)).toHaveAttribute('data-id', second)
  await section(page, 'Гарем')
  await expect(heroes(page)).toHaveAttribute('data-id', first)
})

test('U01/U03. Theme and active card survive both layout breakpoints and phone rotation', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await button(page, 'Тёмная тема').click()
  await expect(button(page, 'Светлая тема')).toBeVisible()
  await button(page, 'Наруто').click()
  const first = await currentId(page)
  for (const width of [320, 430, 719, 720, 768, 1099, 1100, 1280, 844]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 850 })
    await expect(
      width < 720 || width === 844
        ? button(page, 'Поиск')
        : page.getByRole('searchbox', { name: 'Найти тайтл' }),
    ).toBeVisible()
    await expect(width >= 1100 ? button(page, 'Применить') : button(page, 'Фильтры')).toBeVisible()
    await expect(card(page)).toHaveAttribute('data-id', first)
    await expect(button(page, 'В гарем')).toBeInViewport()
    const targets = await card(page)
      .getByRole('button')
      .evaluateAll((nodes) => nodes.map((node) => Math.min(node.clientWidth, node.clientHeight)))
    expect(targets.length).toBe(4)
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44)
  }
  await page.reload()
  await expect(card(page)).toHaveAttribute('data-id', first)
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
})

test.describe('Touch with reduced motion', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  test('U02. Cancelling an active touch drag does not save a decision, then a tap or swipe adds once', async ({
    page,
    browserName,
  }) => {
    const first = await start(page)
    if (browserName === 'chromium') {
      // Playwright exposes touch drags and cancellation only through Chromium's protocol.
      const client = await page.context().newCDPSession(page)
      const box = (await card(page).boundingBox())!
      const y = box.y + box.height / 3
      for (const finish of ['touchCancel', 'touchEnd'] as const) {
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: 126, y }],
        })
        for (const x of [156, 208, 250, 302])
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
        await client.send('Input.dispatchTouchEvent', { type: finish, touchPoints: [] })
        if (finish === 'touchCancel') {
          await expect(card(page)).toHaveAttribute('data-id', first)
          await expect(button(page, 'Отменить')).toBeDisabled()
        }
      }
    } else {
      await button(page, 'В гарем').tap()
    }
    await expect(card(page)).not.toHaveAttribute('data-id', first)
    await section(page, 'Гарем')
    await expect(heroes(page)).toHaveAttribute('data-id', first)
  })
})

test('S02. A second press during a blocked swipe and an aborted write cannot advance twice', async ({
  page,
}) => {
  const first = await start(page)
  // Block writes by keeping another IndexedDB transaction alive. Abort the app's next
  // put after the browser has actually written it, but before transaction completion.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('winter-memories')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction('snapshots', 'readwrite')
          const store = tx.objectStore('snapshots')
          let hold = true
          window.addEventListener(
            'release-store',
            () => {
              hold = false
            },
            { once: true },
          )
          function read() {
            store.get('local').onsuccess = () => {
              if (hold) read()
            }
          }
          read()
          tx.oncomplete = () => open.result.close()
          const original = IDBObjectStore.prototype.put
          IDBObjectStore.prototype.put = function (value, key) {
            const request = original.call(this, value, key)
            IDBObjectStore.prototype.put = original
            request.addEventListener('success', () => this.transaction.abort())
            return request
          }
          resolve()
        }
      }),
  )
  await drag(page, 136)
  const skip = button(page, 'Пропустить')
  await expect(skip).toBeDisabled()
  await expect(card(page)).toHaveAttribute('data-id', first)
  const box = (await skip.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await page.evaluate(() => window.dispatchEvent(new Event('release-store')))
  await expect(page.getByRole('alert')).toContainText('Не удалось сохранить')
  await expect(card(page)).toHaveAttribute('data-id', first)
  await button(page, 'Повторить').click()
  await expect(card(page)).not.toHaveAttribute('data-id', first)
  await page.reload()
  await button(page, 'Отменить').click()
  await expect(card(page)).toHaveAttribute('data-id', first)
  await section(page, 'Гарем')
  await expect(page.getByRole('status')).toHaveText('0 из 0')
})

test('S03. A stale tab cannot overwrite the saved card and cursor', async ({ context, page }) => {
  const first = await start(page)
  const other = await context.newPage()
  await other.goto('/')
  await expect(card(other)).toHaveAttribute('data-id', first)
  await button(page, 'В гарем').click()
  await expect(card(page)).not.toHaveAttribute('data-id', first)
  const second = await currentId(page)
  await button(other, 'Не в моём вкусе').click()
  await expect(other.getByRole('alert')).toContainText('В другой вкладке')
  await expect(card(other)).toHaveAttribute('data-id', second)
  await other.reload()
  await expect(card(other)).toHaveAttribute('data-id', second)
  await section(other, 'Гарем')
  await expect(heroes(other)).toHaveAttribute('data-id', first)
})

test('S03. Unavailable IndexedDB shows a retry action and leaves saved decisions intact', async ({
  page,
}) => {
  const first = await start(page)
  await button(page, 'В гарем').click()
  await expect(card(page)).not.toHaveAttribute('data-id', first)
  const second = await currentId(page)
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (name, version) {
      if (name === 'winter-memories') {
        IDBFactory.prototype.open = open
        throw new DOMException('Denied', 'SecurityError')
      }
      return open.call(this, name, version)
    }
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Не удалось открыть хранилище')
  await expect(card(page)).toHaveCount(0)
  await button(page, 'Повторить').click()
  await expect(card(page)).toHaveAttribute('data-id', second)
  await section(page, 'Гарем')
  await expect(heroes(page)).toHaveAttribute('data-id', first)
})
