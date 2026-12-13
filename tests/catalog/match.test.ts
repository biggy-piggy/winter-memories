import { describe, it, expect } from 'vitest'
import { matchEvidence } from '../../tools/catalog/match'
import { collectEvidence, type Evidence } from '../../tools/catalog/sources'

const row = (changes: Partial<Evidence> = {}): Evidence => ({
  source: 'shikimori',
  entity: 'character',
  externalId: '85',
  malId: 85,
  editionId: 'naruto-anime',
  partId: 'naruto-anime-s1',
  field: 'role',
  value: 'supporting',
  url: 'https://example.org/c',
  checkedAt: '2026-12-13',
  ...changes,
})
describe('evidence review', () => {
  it('leaves name-only hints for review', () => {
    expect(
      matchEvidence([
        row({
          source: 'dattebayo',
          externalId: '376',
          malId: undefined,
          field: 'name',
          value: 'Kakashi Hatake',
        }),
      ])[0],
    ).toMatchObject({ status: 'review', heroId: null })
  })
  it('keeps a supporting appearance with no manga evidence and no filler verdict', () => {
    expect(matchEvidence([row()])[0]).toMatchObject({
      heroId: 'naruto-kakashi',
      status: 'verified',
      role: 'supporting',
      fillerOnly: null,
    })
  })
  it('does not trust an unfamiliar MAL number or a mislabeled Shikimori response', () => {
    expect(matchEvidence([row({ externalId: '900000', malId: 900000 })])[0]).toMatchObject({
      status: 'unknown',
      heroId: null,
    })
    expect(matchEvidence([row({ externalId: '17' })])[0]).toMatchObject({
      status: 'review',
      heroId: null,
    })
  })
  it('requires review for a gender conflict, allowing a later manual correction', () => {
    const conflict = [
      row(),
      row({ source: 'wikidata', field: 'gender', value: 'male' }),
      row({ source: 'wikidata', field: 'gender', value: 'female' }),
    ]
    expect(matchEvidence(conflict)[0]).toMatchObject({
      status: 'review',
      gender: 'unknown',
      role: 'supporting',
    })
    expect(
      matchEvidence([...conflict, row({ source: 'manual', field: 'gender', value: 'male' })])[0],
    ).toMatchObject({ status: 'verified', gender: 'male' })
  })
  it('rejects a provisional filler verdict based only on debut or mixed episodes', () => {
    const hints = [
      row(),
      row({ source: 'dattebayo', field: 'debut', value: 102 }),
      row({ source: 'episode-guide', entity: 'episode', field: 'fillerOnly', value: true }),
    ]
    expect(matchEvidence(hints)[0]).toMatchObject({ status: 'review', fillerOnly: null })
  })
  it('keeps episode verdicts and roles in the right edition and part', () => {
    const proof = row({ source: 'manual', field: 'fillerOnly', value: false })
    const other = row({ editionId: 'naruto-shippuden', partId: 'naruto-shippuden-s1', value: 'main' })
    expect(matchEvidence([row(), proof, other])).toMatchObject([
      { fillerOnly: false, role: 'supporting' },
      { fillerOnly: null, role: 'main' },
    ])
  })
  it('does not merge characters sharing a Wikidata item', () => {
    const sameItem = {
      source: 'wikidata',
      externalId: 'Q3945180',
      field: 'gender',
      value: null,
    } as const
    expect(
      matchEvidence([row({ ...sameItem, malId: 8760 }), row({ ...sameItem, malId: 41366 })]).map(
        (c) => c.heroId,
      ),
    ).toEqual(['naruto-sakon', 'naruto-ukon'])
  })
  it('keeps the identity when a donor changes the label', () => {
    expect(matchEvidence([row({ field: 'name', value: 'Hatake Kakashi' })])[0].heroId).toBe(
      'naruto-kakashi',
    )
  })
})
describe('offline source collection', () => {
  it('isolates editions and provides dated, typed references', async () => {
    const data = await collectEvidence(['naruto-anime'])
    expect(data.length).toBeGreaterThan(0)
    for (const item of data) {
      expect(item.editionId).toBe('naruto-anime')
      expect(item.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(item.url).toMatch(/^https:\/\//)
      expect(item.externalId).toBeTruthy()
    }
    expect(data).toContainEqual(
      expect.objectContaining({ source: 'dattebayo', externalId: '836', field: 'debut', value: 102 }),
    )
    const candidates = matchEvidence(data)
    expect(candidates).toContainEqual(
      expect.objectContaining({ heroId: 'naruto-idate', gender: 'male', fillerOnly: true }),
    )
    expect(candidates).toContainEqual(
      expect.objectContaining({ heroId: 'naruto-raiga', fillerOnly: null }),
    )
    expect(candidates).toContainEqual(
      expect.objectContaining({ heroId: 'naruto-orochimaru', status: 'review', gender: 'unknown' }),
    )
  })
  it('keeps a reviewed change of role between seasons', async () => {
    const data = matchEvidence(await collectEvidence(['jujutsu-kaisen-anime']))
    expect(data.filter((c) => c.heroId === 'jujutsu-kaisen-geto').map((c) => c.role)).toEqual([
      'supporting',
      'main',
    ])
  })
})

it('accepts a complete season guide while leaving partial or mixed guides undecided', async () => {
  const rows = await collectEvidence([
    'jujutsu-kaisen-anime',
    'gachiakuta-anime',
    'attack-on-titan-anime',
    'haikyu-anime',
    'fire-force-anime',
  ])
  const candidates = matchEvidence(rows)
  for (const partId of ['jujutsu-kaisen-anime-s2', 'haikyu-anime-s2', 'fire-force-anime-s1']) {
    expect(candidates.find((c) => c.partId === partId)?.fillerOnly).toBe(false)
  }
  for (const partId of ['gachiakuta-anime-s1', 'attack-on-titan-anime-s1']) {
    expect(candidates.find((c) => c.partId === partId)?.fillerOnly).toBeNull()
  }
})

it('rejects a confirmed MAL ID from a different work', () => {
  const candidate = matchEvidence([row({ externalId: '164471', malId: 164471 })])[0]
  expect(candidate).toMatchObject({ heroId: null, status: 'review' })
})
