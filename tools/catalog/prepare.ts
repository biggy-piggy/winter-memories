import { randomUUID } from 'node:crypto'
import { renameSync, rmSync, writeFileSync } from 'node:fs'
import type { Catalog } from '../../src/contracts/model'
import type { Candidate } from './match'
import { validateCatalog } from './validate'

export function prepareCatalog(approved: Catalog, candidates?: Candidate[]): Catalog {
  const catalog = validateCatalog(approved)
  // No public image grants have been recorded for this edition.
  if (
    catalog.heroes.some((h) => h.portrait !== null) ||
    catalog.editions.some((e) => e.cover !== null)
  ) {
    throw new Error('Public image lacks redistribution clearance')
  }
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
  return catalog
}

export function writeCatalog(approved: Catalog, path: string, candidates?: Candidate[]) {
  const bytes = JSON.stringify(prepareCatalog(approved, candidates)) + '\n'
  const temp = path + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, bytes, { flag: 'wx' })
    renameSync(temp, path)
  } finally {
    rmSync(temp, { force: true })
  }
}
