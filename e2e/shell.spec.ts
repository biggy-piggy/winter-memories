import { test, expect } from '@playwright/test'
for (const [path, name] of [
  ['/', 'Подбор'],
  ['/harem', 'Гарем'],
  ['/stats', 'Статистика'],
]) {
  test('Direct load and reload ' + name, async ({ page }) => {
    await page.goto(path)
    const title = page.getByRole('heading', { name, exact: true })
    await expect(title).toBeVisible()
    await page.reload()
    await expect(title).toBeVisible()
  })
}
test('missing files and private notes are not app routes', async ({ request }) => {
  for (const path of ['/missing.webp', '/docs/notes.md', '/catalog/missing.json'])
    expect((await request.get(path)).status()).toBe(404)
})
