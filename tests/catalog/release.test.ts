import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { validateCatalog } from '../../tools/catalog/validate'
import { catalogReport } from '../../tools/catalog/report'
import { prepareCatalog, writeCatalog } from '../../tools/catalog/prepare'
import { collectEvidence } from '../../tools/catalog/sources'
import { matchEvidence } from '../../tools/catalog/match'
import pilot from '../../catalog/pilot.json'

const published = validateCatalog(JSON.parse(readFileSync('public/catalog/index.json', 'utf8')))
it('covers 22 anime works independent of edition count', () => {
  const ids = new Set(published.editions.filter((e) => e.format === 'anime').map((e) => e.workId))
  expect(ids.size).toBe(22)
})
it('includes three print-only works in the requested formats', () => {
  const anime = new Set(published.editions.filter((e) => e.format === 'anime').map((e) => e.workId))
  const print = published.editions.filter((e) => !anime.has(e.workId))
  expect(print).toHaveLength(3)
  expect(print.map((e) => e.format).sort()).toEqual(['manga', 'manhua', 'manhwa'])
  expect(published.heroes.find((h) => h.en === 'Lee Geom')?.aliases).toContain('Ли Гом')
})
it('preserves released hero identities across expansion', () => {
  const ids = new Set(published.heroes.map((h) => h.id))
  for (const hero of pilot.heroes) expect(ids.has(hero.id)).toBe(true)
  expect(published.version).not.toEqual(pilot.version)
})
it('includes the required cast and alternative titles', () => {
  const names = published.heroes.flatMap((h) => [h.ru, ...(h.aliases ?? [])])
  for (const name of [
    'Наруто Узумаки',
    'Какаши Хатаке',
    'Ямато',
    'Юджи Итадори',
    'Годжо Сатору',
    'Гето Сугуру',
    'Бьякуя Кучики',
    'Гриммджоу',
    'Синдзи Хирако',
    'Ророноа Зоро',
    'Санджи',
    'Шанкс',
    'Ли Гом',
    'Миямото Мусаси',
    'Вэй У Сянь',
  ])
    expect(names).toContain(name)
  const haikyu = published.works.find((w) => w.ru === 'Хайкью')
  expect(haikyu?.aliases).toEqual(expect.arrayContaining(['Волейбол!!', 'Haikyuu']))
  expect(published.works.find((w) => w.en === 'Gachiakuta')?.ru).toBe('Гачиакута')
})
it('reproduces the published bytes from independent approved data', () => {
  const approved = validateCatalog(JSON.parse(readFileSync('catalog/approved.json', 'utf8')))
  const before = structuredClone(approved)
  expect(JSON.stringify(prepareCatalog(approved)) + '\n').toBe(
    readFileSync('public/catalog/index.json', 'utf8'),
  )
  expect(approved).toEqual(before)
})
it('refuses unlicensed images and leaves the previous good file in place', () => {
  const invalid = structuredClone(published)
  invalid.heroes[0].portrait = '/catalog/images/unverified.jpg'
  const path = join(mkdtempSync(join(tmpdir(), 'winter-catalog-')), 'index.json')
  writeFileSync(path, 'previous')
  expect(() => writeCatalog(invalid, path)).toThrow()
  expect(readFileSync(path, 'utf8')).toEqual('previous')
  invalid.heroes[0].portrait = null
  invalid.editions[0].cover = '/catalog/images/unverified.jpg'
  expect(() => prepareCatalog(invalid)).toThrow()
})
it('reports partial cast, missing media, uncertain filler status and conflicts per work', async () => {
  const candidates = matchEvidence(await collectEvidence(published.editions.map((e) => e.id)))
  const rows = catalogReport(published, candidates)
  expect(rows).toHaveLength(25)
  for (const row of rows) {
    expect(row.heroes).toBeGreaterThanOrEqual(2)
    expect(row.knownGender).toBeGreaterThan(0)
    expect(row.missingPortraits).toBe(row.heroes)
    expect(row.parts.every((p) => p.heroes > 0)).toBe(true)
  }
  const naruto = rows.find((r) => r.workId === 'naruto')!
  expect(naruto.conflicts).toBeGreaterThan(0)
  expect(naruto.unknownFiller).toBeGreaterThan(0)
  expect(naruto.parts.find((p) => p.partId === 'naruto-shippuden-s2')?.heroes).toBeGreaterThanOrEqual(3)
})

it('stops approval when the field record is missing or disagrees', async () => {
  const rows = matchEvidence(await collectEvidence(published.editions.map((e) => e.id)))
  expect(() => prepareCatalog(published, rows)).not.toThrow()
  expect(() => prepareCatalog(published, [])).toThrow()
  const revised = structuredClone(published)
  revised.appearances[0].fillerOnly = true
  expect(() => prepareCatalog(revised, rows)).toThrow()
  revised.appearances[0].fillerOnly = published.appearances[0].fillerOnly
  revised.heroes[0].gender = 'female'
  expect(() => prepareCatalog(revised, rows)).toThrow()
})

it('rejects orphaned works, characters and parts', () => {
  const orphan = structuredClone(published)
  orphan.heroes.push({ ...orphan.heroes[0], id: 'unused' })
  expect(() => prepareCatalog(orphan)).toThrow()
  const empty = structuredClone(published)
  empty.editions[0].parts.push({ id: 's42', name: 'Unverified season' })
  expect(() => prepareCatalog(empty)).toThrow()
  const unlinked = structuredClone(published)
  unlinked.works.push({ ...unlinked.works[0], id: 'unused' })
  expect(() => prepareCatalog(unlinked)).toThrow()
})

it('replaces an existing index only after checking all its references', () => {
  const index = join(mkdtempSync(join(tmpdir(), 'winter-catalog-')), 'index.json')
  writeFileSync(index, 'old')
  writeCatalog(published, index)
  expect(JSON.parse(readFileSync(index, 'utf8'))).toEqual(published)
})
