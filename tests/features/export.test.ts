import { test, expect } from 'vitest'
import ExcelJS from 'exceljs'
import { collection30 } from '../fixtures/pilot'
import { rowsFor } from '../../src/features/export/rows'
import { makeFile } from '../../src/platform/xlsx.web'
import { shareOrDownload } from '../../src/platform/share.web'
test('the exported workbook keeps the filtered order, titles and safe multi-line tags', async () => {
  const { catalog, state } = collection30
  const rows = rowsFor(catalog, state, { ids: ['03', '01', '02'], total: 30 })
  const file = await makeFile(rows)
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(await file.arrayBuffer())
  const sheet = book.worksheets[0]
  expect(sheet.rowCount).toBe(4)
  expect(sheet.columnCount).toBe(5)
  expect(sheet.getRow(1).values).toEqual([, 'Тайтл', 'Пол', 'Имя персонажа', 'Категория', 'Тег'])
  expect(sheet.getCell('C2').text).toBe('03')
  expect(sheet.getCell('A3').text).toBe('XA\nXM')
  expect(sheet.getCell('E3').value).toBe('мечта\n=1+1')
  expect(sheet.getCell('E3').formula).toBeUndefined()
  expect(sheet.getCell('D3').text).toBe('Фавориты')
})
test('sharing never downloads on cancel and falls back when canShare returns false', async () => {
  const file = new File(['demo'], 'demo.xlsx')
  const downloads: File[] = []
  const save = (value: File) => {
    downloads.push(value)
  }
  const nav = {
    canShare: () => true,
    share: async () => {
      throw new DOMException('Cancel', 'AbortError')
    },
  }
  expect(await shareOrDownload(file, nav, save)).toBe('cancelled')
  expect(downloads).toEqual([])
  expect(await shareOrDownload(file, { ...nav, canShare: () => false }, save)).toBe('downloaded')
  expect(downloads).toEqual([file])
})
