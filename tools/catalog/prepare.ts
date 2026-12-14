import { createHash, randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import type { Catalog } from '../../src/contracts/model'
import type { Candidate } from './match'
import { validateCatalog } from './validate'

function imageUrl(folder: 'characters' | 'covers', id: string, previous: string | null) {
  const path = '/images/' + folder + '/' + id + '.webp'
  let url = null
  if (existsSync('public' + path)) {
    const bytes = readFileSync('public' + path)
    if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP')
      throw new Error('Invalid WebP: ' + path)
    // The PWA caches images by URL across releases. Only invalidate changed files.
    url = path + '?v=' + createHash('sha256').update(bytes).digest('hex').slice(0, 12)
  }
  if (previous !== null && previous !== url) throw new Error('Unexpected image for ' + id)
  return url
}

export function prepareCatalog(approved: Catalog, candidates?: Candidate[]): Catalog {
  const catalog = validateCatalog(approved)
  const populated = new Set(catalog.appearances.map((a) => a.partId))
  const linked = new Set(catalog.appearances.map((a) => a.heroId))
  const works = new Set(catalog.editions.map((e) => e.workId))
  for (const work of catalog.works)
    if (!works.has(work.id)) throw new Error('Missing edition for ' + work.id)
  for (const edition of catalog.editions)
    for (const part of edition.parts)
      if (!populated.has(part.id)) throw new Error('Empty part ' + part.id)
  for (const hero of catalog.heroes)
    if (!linked.has(hero.id)) throw new Error('Missing appearance for ' + hero.id)
  if (candidates) {
    const gender = new Map(catalog.heroes.map((h) => [h.id, h.gender]))
    const byAppearance = new Map(candidates.map((c) => [c.heroId + ':' + c.partId, c]))
    for (const a of catalog.appearances) {
      const key = a.heroId + ':' + a.partId
      const c = byAppearance.get(key)
      if (
        !c ||
        c.editionId !== a.editionId ||
        c.role !== a.role ||
        c.gender !== gender.get(a.heroId) ||
        c.fillerOnly !== a.fillerOnly
      ) {
        throw new Error('Missing or inconsistent field evidence for ' + key)
      }
    }
  }
  return {
    ...catalog,
    heroes: catalog.heroes.map((h) => ({ ...h, portrait: imageUrl('characters', h.id, h.portrait) })),
    editions: catalog.editions.map((e) => ({ ...e, cover: imageUrl('covers', e.id, e.cover) })),
  }
}

export function writeCatalog(approved: Catalog, path: string, candidates?: Candidate[]) {
  const catalog = prepareCatalog(approved, candidates)
  const bytes = JSON.stringify(catalog) + '\n'
  const temp = path + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, bytes, { flag: 'wx' })
    renameSync(temp, path)
  } finally {
    rmSync(temp, { force: true })
  }
  return catalog
}
