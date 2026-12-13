import type { Catalog } from '../../src/contracts/model'
import type { Candidate } from './match'

export function catalogReport(catalog: Catalog, candidates: Candidate[]) {
  return catalog.works.map((work) => {
    const editions = catalog.editions.filter((e) => e.workId === work.id)
    const editionIds = new Set(editions.map((e) => e.id))
    const animeIds = new Set(editions.filter((e) => e.format === 'anime').map((e) => e.id))
    const rows = catalog.appearances.filter((a) => editionIds.has(a.editionId))
    const linked = new Set(rows.map((a) => a.heroId))
    const heroes = catalog.heroes.filter((h) => linked.has(h.id))
    const conflicts = new Set(
      candidates
        .filter((c) => editionIds.has(c.editionId) && c.heroId && c.status === 'review')
        .map((c) => c.heroId),
    )
    // Print-only appearances cannot answer whether an anime appearance is filler.
    const unknown = new Set(
      rows.filter((a) => animeIds.has(a.editionId) && a.fillerOnly === null).map((a) => a.heroId),
    )
    const parts = editions.flatMap((edition) =>
      edition.parts.map((part) => ({
        editionId: edition.id,
        partId: part.id,
        heroes: rows.filter((a) => a.partId === part.id).length,
      })),
    )
    return {
      workId: work.id,
      title: work.ru || work.en,
      heroes: heroes.length,
      knownGender: heroes.filter((h) => h.gender !== 'unknown').length,
      missingPortraits: heroes.filter((h) => !h.portrait).length,
      missingCovers: editions.filter((e) => !e.cover).length,
      unknownFiller: unknown.size,
      conflicts: conflicts.size,
      parts,
    }
  })
}
