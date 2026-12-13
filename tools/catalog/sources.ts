import type { Id } from '../../src/contracts/model'
import references from '../../catalog/source-ids.json'
import facts from '../../catalog/reviewed.json'

export interface Evidence {
  source: 'shikimori' | 'wikidata' | 'dattebayo' | 'manual' | 'episode-guide'
  entity: 'character' | 'episode' | 'series'
  externalId: string
  malId?: number
  editionId: Id
  partId?: Id
  field: 'name' | 'role' | 'gender' | 'debut' | 'fillerOnly'
  value: string | number | boolean | null
  url: string
  checkedAt: string
}

const wiki: Record<string, string[]> = facts.wikidata
const manual: Record<string, string> = facts.manualGender
const editions: Record<string, number> = references.editions
const parts: Record<string, number> = references.parts
const p21: Record<string, string> = { Q6581097: 'male', Q44148: 'male', Q6581072: 'female' }
const episodeLists: Record<number, string> = {
  31197: 'https://narutowiki.org/characters/idate-morino',
  17545: 'https://narutowiki.org/characters/yakumo-kurama',
}
const pilotDate = '2026-12-13'
const checkedAt = '2026-12-14'

// Only the reviewed season and hero receive each verdict. A debut alone is not proof.
function episodeCheck(partId: Id, malId: number) {
  if (partId === 'jujutsu-kaisen-anime-s1')
    return { value: false, url: 'https://www.animefillerlist.com/shows/jujutsu-kaisen' }
  if (partId === 'naruto-anime-s1' && [17, 13, 85, 145].includes(malId))
    return { value: false, url: 'https://naruto-official.com/en/anime/naruto1/list/01_228' }
  if (
    (partId === 'naruto-anime-s3' && malId === 31197) ||
    (partId === 'naruto-anime-s5' && malId === 17545)
  )
    return { value: true, url: episodeLists[malId] }
}

// Deliberately replay only checked facts, so a failed refresh or a CI run cannot publish donor responses.
export async function collectEvidence(editionIds: Id[]): Promise<Evidence[]> {
  const result: Evidence[] = []
  const requested = new Set(editionIds)
  for (const [editionId, seasons] of Object.entries(facts.cast)) {
    if (!requested.has(editionId)) continue
    for (const [partId, roles] of Object.entries(seasons)) {
      const sourceId = parts[partId] ?? editions[editionId]
      const date = sourceId === 20 || sourceId === 40748 ? pilotDate : checkedAt
      const family =
        editionId.endsWith('-anime') ||
        ['naruto-shippuden', 'fullmetal-alchemist-brotherhood'].includes(editionId)
          ? 'animes'
          : 'mangas'
      for (const [role, ids] of Object.entries(roles)) {
        for (const malId of ids as number[]) {
          const key = { editionId, partId, malId, entity: 'character' as const }
          result.push({
            ...key,
            source: 'shikimori',
            externalId: String(malId),
            field: 'role',
            value: role,
            url: 'https://shikimori.io/' + family + '/' + sourceId,
            checkedAt: date,
          })
          if (wiki[malId]) {
            const [qid, ...values] = wiki[malId]
            for (const value of values.length ? values : [null]) {
              result.push({
                ...key,
                source: 'wikidata',
                externalId: qid,
                field: 'gender',
                value: value ? (p21[value] ?? 'unknown') : null,
                url: 'https://www.wikidata.org/wiki/' + qid,
                checkedAt:
                  malId !== 2006 &&
                  (editionId.startsWith('naruto-') || editionId.startsWith('jujutsu-kaisen-'))
                    ? pilotDate
                    : checkedAt,
              })
            }
          }
          if (manual[malId]) {
            result.push({
              ...key,
              source: 'manual',
              externalId: String(malId),
              field: 'gender',
              value: manual[malId],
              url: 'https://shikimori.io/characters/' + malId,
              checkedAt,
            })
          }
          const proof = episodeCheck(partId, malId)
          if (proof)
            result.push({
              ...key,
              source: 'manual',
              entity: 'episode',
              externalId: String(malId),
              field: 'fillerOnly',
              ...proof,
              checkedAt: pilotDate,
            })
        }
      }
    }
  }
  // Name-only hints have a separate identity until a human links them.
  if (requested.has('naruto-anime')) {
    for (const [externalId, item] of Object.entries(facts.dattebayo)) {
      for (const field of ['name', 'gender', 'debut'] as const)
        result.push({
          source: 'dattebayo',
          entity: 'character',
          externalId,
          editionId: 'naruto-anime',
          field,
          value: item[field],
          url: 'https://dattebayo-api.onrender.com/characters/' + externalId,
          checkedAt,
        })
    }
  }
  if (requested.has('married-man-manhwa')) {
    for (const [externalId, name] of [
      ['이검', 'Lee Geom'],
      ['임우연', 'Im Wooyeon'],
    ]) {
      const key = {
        source: 'manual',
        entity: 'character',
        externalId,
        editionId: 'married-man-manhwa',
        partId: 'married-man-manhwa-series',
        checkedAt,
      } as const
      const url = 'https://ridibooks.com/books/1746016470'
      result.push(
        { ...key, field: 'name', value: name, url },
        { ...key, field: 'role', value: 'main', url },
        {
          ...key,
          field: 'gender',
          value: 'male',
          url: 'https://www.tappytoon.com/en/book/missing-love-the-marrying-man-m',
        },
      )
    }
  }
  return result
}
