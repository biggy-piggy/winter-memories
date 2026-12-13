import type { ExportRow } from '../contracts/model'
export function workbookFile(data: BlobPart) {
  return new File([data], 'Winter Memories.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}
export async function makeFile(rows: ExportRow[]): Promise<File> {
  const { default: ExcelJS } = await import('exceljs')
  const book = new ExcelJS.Workbook()
  const sheet = book.addWorksheet('Гарем', { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.columns = [42, 20, 34, 21, 34].map((width) => ({ width }))
  const head = sheet.addRow(['Тайтл', 'Пол', 'Имя персонажа', 'Категория', 'Тег'])
  head.height = 27
  head.eachCell((cell) => {
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA15169' } }
    cell.alignment = { vertical: 'middle' }
  })
  for (const values of rows) {
    const row = sheet.addRow(values)
    row.height = Math.max(
      26,
      ...values.map(
        (v) => v.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 25)), 0) * 18,
      ),
    )
    row.eachCell((cell) => {
      cell.alignment = { wrapText: true, vertical: 'middle' }
      if (row.number % 2 === 0)
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAEFF1' } }
    })
  }
  sheet.autoFilter = 'A1:E1'
  const bytes = await book.xlsx.writeBuffer()
  return workbookFile(new Uint8Array(bytes))
}
