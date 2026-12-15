import { test, expect } from '@playwright/test'
import { button, card, choose } from './helpers'

test('installed app identity and icons survive an export', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href', { timeout: 3000 })
  const manifest = await (await request.get(href!)).json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.name).toBe('Winter Memories')
  expect(manifest.start_url).toBe('/')
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  )
  for (const icon of manifest.icons)
    expect((await request.get(icon.src)).headers()['content-type']).toContain('image/png')
  expect(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')).toBeTruthy()
})

test('Cyrillic heading and body fonts are bundled and landscape keeps search accessible', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Наруто', exact: true }).first().click()
  await expect(page.getByTestId('current-hero')).toBeVisible()
  const statuses = await page.evaluate(async () =>
    Promise.all(
      ['Manrope Variable', 'Unbounded Variable'].map(async (name) => {
        const fonts = await document.fonts.load('700 18px "' + name + '"', 'Наруто')
        return fonts.some((f) => f.status === 'loaded')
      }),
    ),
  )
  expect(statuses).toEqual([true, true])
  await expect(page.getByRole('button', { name: 'Поиск', exact: true })).toBeVisible()
})
test('shows local covers and both manually sourced portraits without third-party requests', async ({
  page,
}) => {
  const external: string[] = []
  page.on('request', (request) => {
    if (
      request.resourceType() === 'image' &&
      new URL(request.url()).origin !== new URL(page.url()).origin
    )
      external.push(request.url())
  })
  await page.goto('/')
  const title = (name: string) => button(page, name).first()
  for (const name of ['Клуб Яричин', 'Женатый мужчина']) {
    const cover = title(name).locator('img')
    await expect(cover).toHaveAttribute('src', /^\/images\/covers\//)
    await expect
      .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(225)
  }
  await title('Женатый мужчина').click()
  const portrait = card(page).locator('img')
  async function nameOnCard() {
    await expect(portrait).toHaveAttribute('src', /^\/images\/characters\/married-man-/)
    await expect
      .poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(225)
    return portrait.getAttribute('alt')
  }
  const first = await nameOnCard()
  await choose(page, 'Пропустить')
  expect([first, await nameOnCard()].sort()).toEqual(['Им Уён', 'Ли Гом'])
  expect(external).toEqual([])
})

test.describe('offline support', () => {
  test.use({ serviceWorkers: 'allow' })
  test('serves bundled covers and keeps a viewed portrait available offline', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const title = page.getByRole('button', { name: 'Наруто', exact: true }).first()
    const cover = title.locator('img')
    await expect(cover).toHaveAttribute('src', /^\/images\/covers\/naruto-/)
    await expect
      .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0)
    await title.click()
    const portrait = page.getByTestId('current-hero').locator('img')
    await expect(portrait).toHaveAttribute('src', /^\/images\/characters\/naruto-/)
    const src = await portrait.getAttribute('src')
    await page.waitForFunction(async (url) => !!(await caches.match(url)), src!)
    await context.setOffline(true)
    await page.reload()
    await expect(portrait).toHaveAttribute('src', src!)
    await expect
      .poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0)
  })

  test('reload restores the collection after the service worker activates', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Наруто', exact: true }).first().click()
    const card = page.getByTestId('current-hero')
    const first = await card.getAttribute('data-id')
    await page.getByRole('button', { name: 'В гарем', exact: true }).click()
    await expect(card).not.toHaveAttribute('data-id', first!)
    const next = await card.getAttribute('data-id')
    await page.waitForFunction(() => navigator.serviceWorker?.controller !== null)
    await context.setOffline(true)
    await page.reload()
    await expect(card).toHaveAttribute('data-id', next!)
    await page.getByRole('link', { name: 'Гарем', exact: true }).click()
    await expect(page.getByText('1 из 1', { exact: true }).first()).toBeVisible()
  })
})

test('Safari storage warning is visible before a swipe and hidden in standalone mode', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'userAgent', { value: 'iPhone Safari' }),
  )
  await page.goto('/')
  const warning = page.getByText('В Safari и с иконки', { exact: false })
  await expect(warning).toBeInViewport()
  await page.getByRole('button', { name: 'На домашний экран' }).click()
  await expect(page.getByRole('region', { name: 'Установка' })).toContainText('Поделиться')
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await expect(warning).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'На домашний экран' })).toHaveCount(0)
  expect((await request.get('/art/missing.webp')).status()).toBe(404)
  expect((await request.get('/stats')).headers()['content-type']).toContain('text/html')
})
