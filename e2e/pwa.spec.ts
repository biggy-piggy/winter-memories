import { test, expect } from '@playwright/test'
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
