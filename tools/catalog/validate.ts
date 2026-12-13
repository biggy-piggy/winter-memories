import type { Catalog } from '../../src/contracts/model'

function check(valid: unknown, detail: string): asserts valid {
  if (!valid) throw new Error('Invalid catalog: ' + detail)
}

function fields(value: unknown, keys: string, context: string) {
  check(value && typeof value === 'object' && !Array.isArray(value), context)
  const allowed = keys.split(' ')
  for (const key of Object.keys(value))
    check(allowed.includes(key), context + '.' + key)
}

function label(value: unknown): asserts value is string {
  check(
    typeof value === 'string' && value.trim().length > 0,
    'empty or missing label',
  )
}

function labels(value: unknown) {
  check(Array.isArray(value), 'expected a list of labels')
  for (const item of value) label(item)
}

function identifier(value: unknown): asserts value is string {
  label(value)
  check(
    /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) && !(value in Object.prototype),
    'unsafe ID ' + value,
  )
}

function claim(ids: Set<string>, id: string) {
  identifier(id)
  check(!ids.has(id), 'duplicate ID ' + id)
  ids.add(id)
}

function media(value: unknown) {
  check(
    value === null ||
      (typeof value === 'string' &&
        /^\/catalog\/images\/[a-zA-Z0-9_-]+\.(png|webp|jpg)$/.test(value)),
    'unsupported image source',
  )
}

// Treat all JSON as untrusted. Explicit keys prevent accidentally exporting raw donor fields.
export function validateCatalog(input: unknown): Catalog {
  fields(input, 'version works editions heroes appearances', 'root')
  const catalog = input as Catalog
  label(catalog.version)
  const { works, editions, heroes, appearances } = catalog
  for (const rows of [works, editions, heroes, appearances])
    check(Array.isArray(rows) && rows.length, 'missing or empty table')

  const workIds = new Set<string>()
  const editionIds = new Set<string>()
  const heroIds = new Set<string>()
  const partIds = new Set<string>()
  const owner = new Map<string, string>()
  for (const work of works) {
    fields(work, 'id ru en aliases', 'work')
    claim(workIds, work.id)
    label(work.ru)
    label(work.en)
    labels(work.aliases)
  }
  for (const edition of editions) {
    fields(
      edition,
      'id workId format year ru en aliases cover genres parts',
      'edition',
    )
    claim(editionIds, edition.id)
    check(workIds.has(edition.workId), 'unknown work ' + edition.workId)
    check(
      ['anime', 'manga', 'manhwa', 'manhua'].includes(edition.format),
      'format ' + edition.id,
    )
    check(
      Number.isInteger(edition.year) && edition.year > 0,
      'year ' + edition.id,
    )
    label(edition.ru)
    label(edition.en)
    labels(edition.aliases)
    labels(edition.genres)
    media(edition.cover)
    check(
      Array.isArray(edition.parts) && edition.parts.length,
      'no parts in ' + edition.id,
    )
    for (const part of edition.parts) {
      fields(part, 'id name', 'part')
      claim(partIds, part.id)
      label(part.name)
      owner.set(part.id, edition.id)
    }
  }
  for (const hero of heroes) {
    fields(hero, 'id ru en aliases gender portrait', 'hero')
    claim(heroIds, hero.id)
    label(hero.ru)
    label(hero.en)
    if (hero.aliases !== undefined) labels(hero.aliases)
    check(
      ['male', 'female', 'nonbinary', 'unknown'].includes(hero.gender),
      'gender ' + hero.id,
    )
    media(hero.portrait)
  }
  const seen = new Set<string>()
  for (const row of appearances) {
    fields(row, 'heroId editionId partId role fillerOnly', 'appearance')
    check(heroIds.has(row.heroId), 'unknown hero ' + row.heroId)
    check(editionIds.has(row.editionId), 'unknown edition ' + row.editionId)
    check(
      owner.get(row.partId) === row.editionId,
      'unknown or unrelated part ' + row.partId,
    )
    check(
      ['main', 'supporting', 'unknown'].includes(row.role),
      'role ' + row.heroId,
    )
    check(
      row.fillerOnly === null || typeof row.fillerOnly === 'boolean',
      'fillerOnly ' + row.heroId,
    )
    const key = row.heroId + ':' + row.partId
    check(!seen.has(key), 'duplicate appearance ' + key)
    seen.add(key)
  }
  return catalog
}
