import { describe, expect, it } from 'vitest'
import pilot from '../../catalog/pilot.json'
import { validateCatalog } from '../../tools/catalog/validate'

describe('catalog identity', () => {
  it('allows different IDs with equal names', () => {
    const data = structuredClone(pilot)
    data.heroes[1].ru = data.heroes[0].ru
    data.heroes[1].en = data.heroes[0].en
    expect(
      validateCatalog(data)
        .heroes.filter((h) => h.ru === 'Наруто Узумаки')
        .map((h) => h.id),
    ).toEqual(['naruto-naruto', 'naruto-kakashi'])
  })
  it('keeps one hero across print and TV appearances', () => {
    const data = validateCatalog(pilot)
    expect(data.heroes.filter((h) => h.id === 'naruto-yamato')).toHaveLength(1)
    expect(
      data.appearances
        .filter((a) => a.heroId === 'naruto-yamato')
        .map((a) => a.editionId),
    ).toEqual(['naruto-shippuden', 'naruto-manga'])
  })
  it('contains both spelling variants and at least three heroes per pilot adaptation', () => {
    const { editions, appearances, heroes } = validateCatalog(pilot)
    for (const edition of editions) {
      expect(
        new Set(
          appearances
            .filter((a) => a.editionId === edition.id)
            .map((a) => a.heroId),
        ).size,
      ).toBeGreaterThanOrEqual(3)
    }
    expect(heroes.find((h) => h.ru === 'Какаши Хатаке')?.aliases).toContain(
      'Какаши Хатакэ',
    )
    expect(heroes.find((h) => h.ru === 'Сатору Годжо')?.aliases).toContain(
      'Годзё Сатору',
    )
  })
  it('keeps unchecked filler status distinct from a reviewed filler-only character', () => {
    const { appearances } = validateCatalog(pilot)
    expect(appearances.find((a) => a.heroId === 'naruto-raiga')).toMatchObject({
      fillerOnly: null,
      role: 'supporting',
    })
    expect(appearances.find((a) => a.heroId === 'naruto-idate')).toMatchObject({
      fillerOnly: true,
      role: 'supporting',
    })
  })
})

describe('invalid input', () => {
  type Fixture = typeof pilot
  const cases: [string, (fixture: Fixture) => void][] = [
    ['duplicate hero', (d) => d.heroes.push(d.heroes[0])],
    ['duplicate edition', (d) => d.editions.push(d.editions[0])],
    ['duplicate work', (d) => d.works.push(d.works[0])],
    [
      'duplicate part across editions',
      (d) => d.editions[1].parts.push(d.editions[0].parts[0]),
    ],
    ['duplicate appearance', (d) => d.appearances.push(d.appearances[0])],
    [
      'unknown edition',
      (d) => {
        d.appearances[0].editionId = 'absent'
      },
    ],
    [
      'unknown hero',
      (d) => {
        d.appearances[0].heroId = 'absent'
      },
    ],
    [
      'unknown work',
      (d) => {
        d.editions[0].workId = 'absent'
      },
    ],
    [
      'part of another edition',
      (d) => {
        d.appearances[0].partId = 'naruto-manga-v1'
      },
    ],
    [
      'unapproved field',
      (d) => Object.assign(d.heroes[0], { posterReference: 'donor' }),
    ],
    [
      'empty name',
      (d) => {
        d.heroes[0].ru = '  '
      },
    ],
    [
      'unsafe ID',
      (d) => {
        d.heroes[0].id = '__proto__'
      },
    ],
    [
      'invalid gender',
      (d) => {
        d.heroes[0].gender = 'other'
      },
    ],
    [
      'invalid role',
      (d) => {
        d.appearances[0].role = 'minor'
      },
    ],
    [
      'non-boolean filler status',
      (d) => Object.assign(d.appearances[0], { fillerOnly: 'false' }),
    ],
    [
      'invalid format',
      (d) => {
        d.editions[0].format = 'book'
      },
    ],
    [
      'invalid year',
      (d) => {
        d.editions[0].year = NaN
      },
    ],
    ['invalid aliases', (d) => Object.assign(d.works[0], { aliases: 'hello' })],
    [
      'unknown portrait source',
      (d) =>
        Object.assign(d.heroes[0], { portrait: 'https://example.org/a.png' }),
    ],
  ]
  it.each(cases)('rejects %s', (_, edit) => {
    const data = structuredClone(pilot)
    edit(data)
    expect(() => validateCatalog(data)).toThrow()
  })
  it.each([[null], [[]], [{}], [42]])('rejects a malformed root %j', (value) =>
    expect(() => validateCatalog(value)).toThrow(),
  )
})
