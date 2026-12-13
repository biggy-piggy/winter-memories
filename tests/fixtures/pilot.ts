import { initialSnapshot, type Catalog, type Edition, type Hero } from '../../src/contracts/model'
const work = (id: string) => ({ id, ru: id, en: id, aliases: [] })
function edition(id: string, workId: string, parts: string[], genres = ['Драма']): Edition {
  return {
    ...work(id),
    workId,
    parts: parts.map((id) => ({ id, name: id })),
    year: 2025,
    cover: null,
    format: id === 'XM' ? 'manga' : 'anime',
    genres,
  }
}
function hero(id: string, gender: Hero['gender'] = 'male'): Hero {
  return { id, ru: id === 'c' ? '' : id === 'f' ? 'b' : id, en: id, gender, portrait: null }
}
export const small: Catalog = {
  version: 'v1',
  works: [work('X'), work('Y')],
  editions: [edition('XA', 'X', ['s1', 's2']), edition('XM', 'X', ['mx']), edition('YA', 'Y', ['sy'])],
  heroes: [
    hero('a'),
    hero('b', 'female'),
    hero('c', 'unknown'),
    hero('d', 'nonbinary'),
    hero('e'),
    hero('f', 'female'),
    hero('g'),
  ],
  appearances: Object.entries({ s1: 'abc', s2: 'ade', mx: 'abdf', sy: 'g' }).flatMap(([partId, ids]) =>
    [...ids].map((heroId) => ({
      heroId,
      editionId: partId === 'sy' ? 'YA' : partId === 'mx' ? 'XM' : 'XA',
      partId,
      role: heroId === 'a' ? ('main' as const) : ('supporting' as const),
      fillerOnly: heroId === 'c' ? null : partId === 's2' && heroId !== 'd',
    })),
  ),
}
function collection(size: number) {
  const state = initialSnapshot()
  const catalog: Catalog = {
    version: 'v1',
    works: ['X', 'Y', 'Z'].map(work),
    editions: [
      edition('XA', 'X', ['s1'], size === 3 ? ['Экшен'] : ['Экшен', 'Драма']),
      edition('XM', 'X', ['mx'], size === 3 ? ['Экшен'] : ['Экшен', 'Драма']),
      edition('YA', 'Y', ['sy']),
      edition('ZA', 'Z', ['sz'], ['Экшен', 'Драма']),
    ],
    heroes: [],
    appearances: [],
  }
  for (let n = 1; n <= size; n++) {
    const id = String(n).padStart(2, '0')
    const person = hero(id)
    const works = n === 1 ? ['XA', 'XM'] : n === 2 && size === 30 ? ['XA'] : n === 3 ? ['YA'] : ['ZA']
    const editions = catalog.editions.filter((e) => works.includes(e.id))
    catalog.heroes.push(person)
    for (const e of editions)
      catalog.appearances.push({
        heroId: id,
        editionId: e.id,
        partId: e.parts[0].id,
        role: 'main',
        fillerOnly: false,
      })
    state.decisions[id] = {
      status: 'kept',
      room: n <= 8 ? 'favorite' : n <= 13 ? 'dirty' : 'crush',
      addedAt: n,
      tags: n === 1 ? ['мечта', '=1+1'] : [],
      entry: { hero: person, editions },
    }
  }
  return { catalog, state }
}
export const collection30 = collection(30)
export const overlap3 = collection(3)
