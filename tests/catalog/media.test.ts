import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { expect, it, onTestFinished } from 'vitest'
import { posterUrls, syncImage } from '../../tools/catalog/media.mjs'

const prefix = 'https://shikimori.io/uploads/poster/characters/5/'
const originalUrl = prefix + 'full.jpeg'
const mainUrl = prefix + 'main.webp'

it('only accepts distinct poster variants for the requested entry', () => {
  const urls = (originalUrl: string) => posterUrls('characters', 5, { originalUrl, mainUrl })
  expect(urls(originalUrl)).toEqual([originalUrl, mainUrl])
  expect(urls(mainUrl)).toEqual([mainUrl])
  expect(urls(prefix + '../6/wrong.jpeg')).toEqual([mainUrl])
  expect(urls('https://example.org/other.jpeg')).toEqual([mainUrl])
  expect(posterUrls('characters', 5, { mainUrl })).toEqual([mainUrl])
  expect(posterUrls('characters', 5, null)).toEqual([])
})

async function target() {
  const dir = await mkdtemp(join(tmpdir(), 'wm-media-'))
  onTestFinished(() => rm(dir, { recursive: true, force: true }))
  return join(dir, 'poster.webp')
}
function image(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: '#963751' } })
}

it('selects by actual size and encodes the larger JPEG at full resolution', async () => {
  const file = await target()
  const main = await image(22, 35).webp().toBuffer()
  const original = await image(45, 70).jpeg().toBuffer()
  await writeFile(file, main)
  const load = async (url: string) => (url === originalUrl ? original : main)
  expect(await syncImage(file, [originalUrl, mainUrl], load)).toBe(true)
  expect(await sharp(file).metadata()).toMatchObject({ format: 'webp', width: 45, height: 70 })
  expect(await syncImage(file, [originalUrl, mainUrl], load)).toBe(false)
})

it('keeps the larger WebP intact even if it is the second candidate', async () => {
  const file = await target()
  const main = await image(30, 40).webp().toBuffer()
  const original = await image(12, 16).png().toBuffer()
  await syncImage(file, [originalUrl, mainUrl], async (url: string) =>
    url === mainUrl ? main : original,
  )
  expect(await readFile(file)).toEqual(main)
})

it('falls back on failure, then preserves the file if all sources fail or shrink', async () => {
  const file = await target()
  const main = await image(30, 40).webp().toBuffer()
  await syncImage(file, [originalUrl, mainUrl], async (url: string) => {
    if (url === originalUrl) throw Error('HTTP 404')
    return main
  })
  const broken = async () => Buffer.from('<html>no image</html>')
  await expect(syncImage(file, [originalUrl], broken)).rejects.toThrow()
  const smaller = async () => image(60, 25).jpeg().toBuffer()
  expect(await syncImage(file, [mainUrl], smaller)).toBe(false)
  expect(await readFile(file)).toEqual(main)
})
