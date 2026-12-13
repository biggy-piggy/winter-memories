import { test, expect, type Page } from '@playwright/test'
import ExcelJS from 'exceljs'
import { collection30, small } from '../tests/fixtures/pilot'
import { button, card, choose, currentId, filterCollection, openFixture, section } from './helpers'

async function openSelection(page: Page) {
  await openFixture(page, collection30.catalog, collection30.state, '/harem')
  await button(page, 'Фавориты, 8').click()
  await filterCollection(page, 'X', 'Y')
  await expect(page.getByRole('status')).toHaveText('3 из 8')
}

async function downloadSheet(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Скачать Excel').click(),
  ])
  expect(file.suggestedFilename()).toMatch(/\.xlsx$/)
  await file.saveAs(test.info().outputPath(file.suggestedFilename()))
  const book = new ExcelJS.Workbook()
  await book.xlsx.readFile(await file.path())
  expect(book.worksheets).toHaveLength(1)
  return book.worksheets[0]
}

test('X01. Download contains only the displayed heroes in order with literal, multiline titles and tags', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await openSelection(page)
  await button(page, '01').click()
  const tags = '=1+1\n+07\nмечта'
  await page.getByRole('textbox', { name: 'Личные теги' }).fill(tags)
  await button(page, 'Сохранить теги').click()
  await expect(button(page, 'Сохранить теги')).toBeDisabled()
  await button(page.getByRole('dialog'), 'Назад').click()
  await page.getByRole('combobox', { name: 'Сортировка' }).selectOption('name')
  const sheet = await downloadSheet(page)
  expect(sheet.rowCount).toBe(4)
  expect(sheet.columnCount).toBe(5)
  const rows = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 5 }, (_, c) => sheet.getCell(r + 1, c + 1).text),
  )
  expect(rows).toEqual([
    ['Тайтл', 'Пол', 'Имя персонажа', 'Категория', 'Тег'],
    ['XA\nXM', 'Мужской', '01', 'Фавориты', tags],
    ['XA', 'Мужской', '02', 'Фавориты', ''],
    ['YA', 'Мужской', '03', 'Фавориты', ''],
  ])
  expect(sheet.getCell('E2').type).toBe(ExcelJS.ValueType.String)
  expect(sheet.getCell('E2').alignment.wrapText).toBe(true)
  await expect(page.getByRole('status')).toHaveText('3 из 8')
})

test('X02. Cancelling Web Share preserves the filters and does not download the prepared file', async ({
  page,
}) => {
  const downloads: string[] = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: () => true },
      share: {
        value: async ({ files }: ShareData) => {
          sessionStorage.setItem('lastShare', files?.[0]?.name || '')
          throw new DOMException('Cancel', 'AbortError')
        },
      },
    })
  })
  await openSelection(page)
  await button(page, 'Поделиться').click()
  await expect(button(page, 'Скачать Excel')).toBeEnabled()
  expect(await page.evaluate(() => sessionStorage.getItem('lastShare'))).toMatch(/\.xlsx$/)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('3 из 8')
  expect(downloads).toEqual([])
})

test('X03. After one failed generator request, retry exports the same selection from statistics', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.route('**/exceljs-*.js', (route) => route.abort(), { times: 1 })
  await openSelection(page)
  await section(page, 'Статистика')
  await button(page, 'Скачать Excel').click()
  await expect(page.getByRole('alert')).toContainText('Попробуйте ещё раз')
  await expect(page.getByRole('status')).toHaveText('3 из 8')
  const sheet = await downloadSheet(page)
  expect(sheet.rowCount).toBe(4)
  expect(['C2', 'C3', 'C4'].map((cell) => sheet.getCell(cell).text)).toEqual(['03', '02', '01'])
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('S04. A new catalog skips a missing card and exports a removed hero with the last saved tags', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  const catalog = structuredClone(small)
  await openFixture(page, catalog)
  await button(page, 'X').click()
  const renamed = await choose(page, 'В гарем')
  const archived = await choose(page, 'В гарем')
  const missing = await choose(page, 'Пропустить')
  const next = await currentId(page)
  await button(page, 'Отменить').click()
  await expect(card(page)).toHaveAttribute('data-id', missing)
  await section(page, 'Гарем')
  await button(page, archived).click()
  const dialog = page.getByRole('dialog')
  await button(dialog, 'Фавориты').click()
  await expect(button(dialog, 'Фавориты')).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByRole('textbox', { name: 'Личные теги' }).fill('архив')
  await button(dialog, 'Сохранить теги').click()
  await expect(button(dialog, 'Сохранить теги')).toBeDisabled()
  await button(dialog, 'Назад').click()
  await section(page, 'Подбор')
  await expect(card(page)).toHaveAttribute('data-id', missing)

  catalog.version = 'v2'
  catalog.heroes = catalog.heroes.filter((h) => h.id !== archived && h.id !== missing)
  catalog.heroes.find((h) => h.id === renamed)!.ru = 'Новое имя'
  catalog.appearances = catalog.appearances.filter((a) => a.heroId !== archived && a.heroId !== missing)
  await page.reload()
  await expect(card(page)).toHaveAttribute('data-id', next)
  await section(page, 'Гарем')
  await expect(button(page, 'Новое имя')).toBeVisible()
  await button(page, 'Фавориты, 1').click()
  const sheet = await downloadSheet(page)
  expect(sheet.rowCount).toBe(2)
  expect(sheet.getCell('C2').text).toBe(archived)
  expect(sheet.getCell('D2').text).toBe('Фавориты')
  expect(sheet.getCell('E2').text).toBe('архив')
})

test('Download always saves an XLSX on share-capable browsers, even if the share sheet is denied', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: () => true },
      share: {
        value: async (data: ShareData) => {
          sessionStorage.setItem(
            'attempt',
            JSON.stringify([navigator.userActivation.isActive, data.files?.[0].name]),
          )
          throw new DOMException('Denied', 'NotAllowedError')
        },
      },
    })
  })
  await openSelection(page)
  const sheet = await downloadSheet(page)
  expect(sheet.rowCount).toBe(4)
  expect(await page.evaluate(() => sessionStorage.getItem('attempt'))).toBeNull()
  await button(page, 'Поделиться').click()
  await expect(page.getByRole('alert')).toContainText('Скачать Excel')
  expect(await page.evaluate(() => sessionStorage.getItem('attempt'))).toEqual(
    JSON.stringify([true, 'Winter Memories.xlsx']),
  )
  await button(page, 'Весь гарем').click()
  const next = await downloadSheet(page)
  expect(next.rowCount).toBe(4)
  await expect(page.getByRole('alert')).toHaveCount(0)
})
