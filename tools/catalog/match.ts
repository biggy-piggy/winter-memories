import type { Appearance, Gender, Id } from '../../src/contracts/model'
import refs from '../../catalog/source-ids.json'
import facts from '../../catalog/reviewed.json'
import type { Evidence } from './sources'

export interface Candidate {
  heroId: Id | null
  editionId: Id
  partId?: Id
  role: Appearance['role']
  gender: Gender
  fillerOnly: boolean | null
  status: 'verified' | 'review' | 'unknown'
  reasons: string[]
}

const heroByMal = new Map(Object.entries(refs.heroes).map(([id, mal]) => [mal, id]))
const castByEdition = new Map(
  Object.entries(facts.cast).map(([id, parts]) => [
    id,
    new Set(Object.values(parts).flatMap((roles) => Object.values(roles).flat())),
  ]),
)
const ridi = new Map([
  ['이검', 'married-man-geom'],
  ['임우연', 'married-man-wooyeon'],
])

function identity(row: Evidence) {
  if (row.malId !== undefined) return heroByMal.get(row.malId) ?? null
  if (row.editionId === 'married-man-manhwa' && row.source === 'manual')
    return ridi.get(row.externalId) ?? null
  return null
}

function propose(group: Evidence[]): Candidate {
  const first = group[0]
  const { editionId, partId } = first
  const result: Candidate = {
    heroId: identity(first),
    editionId,
    partId,
    role: 'unknown',
    gender: 'unknown',
    fillerOnly: null,
    status: 'verified',
    reasons: [],
  }
  const review = (reason: string) => {
    result.status = 'review'
    result.reasons.push(reason)
  }
  if (
    group.some(
      (r) => r.source === 'shikimori' && r.malId !== undefined && String(r.malId) !== r.externalId,
    )
  ) {
    result.heroId = null
    review('Shikimori ID disagrees with MAL ID')
    return result
  }
  if (!result.heroId) {
    result.status = 'unknown'
    if (group.some((r) => r.field === 'name')) review('Name-only hint')
    else result.reasons.push('No reviewed identifier')
    return result
  }
  if (first.malId !== undefined && !castByEdition.get(editionId)?.has(first.malId)) {
    result.heroId = null
    review('Identifier not confirmed for this edition')
    return result
  }
  result.reasons.push(first.malId !== undefined ? 'MAL ' + first.malId : 'RIDI ' + first.externalId)
  for (const field of ['gender', 'role', 'fillerOnly'] as const) {
    const relevant = group.filter((r) => r.field === field && r.value !== null)
    if (!relevant.length) continue
    const manual = relevant.filter((r) => r.source === 'manual')
    const rows = manual.length ? manual : relevant
    const values = new Set(rows.map((r) => r.value))
    if (values.size > 1) {
      review('Conflicting ' + field)
      continue
    }
    const { source, value } = rows[0]
    if (field === 'fillerOnly') {
      if (!partId || !manual.length || typeof value !== 'boolean') {
        review('Episode coverage needs manual review')
        continue
      }
      result.fillerOnly = value
    } else if (field === 'gender') {
      if (
        source === 'dattebayo' ||
        !(value === 'male' || value === 'female' || (value === 'nonbinary' && source === 'manual'))
      ) {
        review('Unverified gender')
        continue
      }
      result.gender = value
    } else if (value === 'main' || value === 'supporting') result.role = value
    else {
      review('Unverified role')
      continue
    }
    result.reasons.push(source + ' ' + field)
  }
  return result
}

export function matchEvidence(rows: Evidence[]): Candidate[] {
  const groups = new Map<string, Evidence[]>()
  for (const row of rows) {
    // QIDs can be shared. Only a curated, typed identifier joins two sources.
    const key = JSON.stringify([row.editionId, row.partId, row.malId ?? [row.source, row.externalId]])
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  }
  return Array.from(groups.values(), propose)
}
