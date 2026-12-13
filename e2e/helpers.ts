import { expect, type Locator, type Page } from '@playwright/test'
import type { Catalog, Snapshot } from '../src/contracts/model'

export const button = (parent: Page | Locator, name: string) =>
  parent.getByRole('button', { name, exact: true })
export const checkbox = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true })
export const card = (page: Page) => page.getByTestId('current-hero')
export const heroes = (page: Page) => page.getByTestId('collection-hero')
export const section = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true }).click()

export async function currentId(page: Page) {
  await expect(card(page)).toHaveAttribute('data-id', /.+/)
  return (await card(page).getAttribute('data-id'))!
}

// The deck is shuffled. Record the displayed ID before each choice, including the last card.
export async function choose(page: Page, label: string) {
  const id = await currentId(page)
  await button(card(page), label).click()
  await expect(card(page).and(page.locator(`[data-id="${id}"]`))).toHaveCount(0)
  return id
}

export async function openFixture(page: Page, catalog: Catalog, state?: Snapshot, path = '/') {
  await page.route('/catalog/index.json', (route) => route.fulfill({ json: catalog }))
  if (state) {
    // Use a blank same-origin page to seed the real IndexedDB before the app boots.
    await page.route('/seed', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    )
    await page.goto('/seed')
    await page.evaluate(
      (snapshot) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open('winter-memories', 1)
          open.onupgradeneeded = () => open.result.createObjectStore('snapshots')
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const tx = open.result.transaction('snapshots', 'readwrite')
            tx.objectStore('snapshots').put(snapshot, 'local')
            tx.oncomplete = () => {
              open.result.close()
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
        }),
      state,
    )
  }
  await page.goto(path)
}

export async function filterCollection(page: Page, ...names: string[]) {
  await button(page, 'Фильтры').click()
  for (const name of names) await checkbox(page, name).click()
  await button(page, 'Готово').click()
}
