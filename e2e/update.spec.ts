import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { small } from '../tests/fixtures/pilot'
import { button, card, choose, currentId, section } from './helpers'

test.use({ serviceWorkers: 'allow' })
for (const flow of ['between sessions', 'update button', 'direct update link'] as const)
  test(
    'P02/P03. Keep the saved card and collection when applying a waiting worker via ' + flow,
    async ({ context, page, baseURL }) => {
      // Use a separate loopback origin to serve two actual worker revisions without changing dist.
      let version = 'v1'
      let activated!: () => void
      const readyV2 = new Promise<void>((resolve) => {
        activated = resolve
      })
      const worker = await readFile('dist/sw.js', 'utf8')
      const server = createServer(async (req, res) => {
        try {
          const path = new URL(req.url!, baseURL).pathname
          if (path === '/activated-v2') {
            activated()
            return res.writeHead(204).end()
          }
          if (path === '/sw.js')
            return res
              .writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' })
              .end(
                worker.replace("const version='wm-", "const version='wm-" + version + '-') +
                  (version === 'v2'
                    ? "\nself.addEventListener('activate', e=>e.waitUntil(fetch('/activated-v2')))"
                    : ''),
              )
          if (path === '/catalog/index.json') {
            const catalog = {
              ...small,
              version,
              heroes: small.heroes.map((hero) => ({ ...hero, portrait: '/art/' + hero.id + '.png' })),
            }
            return res
              .writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
              .end(JSON.stringify(catalog))
          }
          const response = await fetch(
            baseURL + (path.startsWith('/art/') ? '/icons/icon-192.png' : path),
          )
          res.writeHead(response.status, {
            'Content-Type': response.headers.get('content-type') || 'application/octet-stream',
            'Cache-Control': 'no-store',
          })
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch {
          res.writeHead(500).end()
        }
      })
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      try {
        const address = server.address()
        if (typeof address !== 'object' || !address) throw Error('Missing local server')
        const origin = 'http://127.0.0.1:' + address.port
        await page.goto(origin)
        await page.waitForFunction(() => !!navigator.serviceWorker.controller)
        await button(page, 'X').click()
        const id = await currentId(page)
        await page.waitForFunction(async (key) => !!(await caches.match('/art/' + key + '.png')), id)
        await context.setOffline(true)
        await page.reload()
        await expect(card(page).locator('img')).toBeVisible()
        await expect(card(page)).toHaveAttribute('data-id', id)
        await choose(page, 'В гарем')
        const pending = await currentId(page)
        await expect(card(page).getByRole('img', { name: /Портрет недоступен/ })).toBeVisible()
        await context.setOffline(false)
        const second = flow === 'between sessions' ? null : await context.newPage()
        if (second) {
          await second.goto(origin + '/harem')
          await expect(second.getByTestId('collection-hero')).toHaveAttribute('data-id', id)
        }
        version = 'v2'
        await page.evaluate(async () => {
          await (await navigator.serviceWorker.ready).update()
        })
        await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting)
        await expect(card(page)).toHaveAttribute('data-id', pending)
        expect(
          await page.evaluate(async () => (await (await fetch('/catalog/index.json')).json()).version),
        ).toBe('v1')
        let next = page
        if (flow === 'between sessions') {
          next = await context.newPage()
          await page.close()
          // Do not immediately create another controlled client while Chrome is releasing the last one.
          await readyV2
          await next.goto(origin)
        } else {
          if (flow === 'update button') {
            await expect(button(page, 'Обновить')).toBeVisible()
            await button(page, 'Обновить').click()
          } else {
            const response = await page.goto(origin + '/update.html')
            expect(response?.status()).toBe(200)
          }
          await expect(next).toHaveURL(origin + '/')
          await expect(card(next)).toHaveAttribute('data-id', pending)
          await expect(button(next, 'Обновить')).toHaveCount(0)
          await expect(second!.getByTestId('collection-hero')).toHaveAttribute('data-id', id)
          await second!.reload()
          await expect(second!.getByTestId('collection-hero')).toHaveAttribute('data-id', id)
        }
        await expect
          .poll(() =>
            next.evaluate(async () => (await (await fetch('/catalog/index.json')).json()).version),
          )
          .toBe('v2')
        await expect(card(next)).toHaveAttribute('data-id', pending)
        await section(next, 'Гарем')
        await expect(next.getByTestId('collection-hero')).toHaveAttribute('data-id', id)
      } finally {
        server.closeAllConnections()
        server.close()
      }
    },
  )
