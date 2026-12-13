// Explicit, local-only reference material. No input from personal decisions or user history.
import { readFile, mkdir, writeFile, access } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
const root = '.private-media'
const ids = JSON.parse(await readFile('catalog/source-ids.json', 'utf8'))
const { editions } = JSON.parse(await readFile('public/catalog/index.json', 'utf8'))
await mkdir(root, { recursive: true })
const api = 'https://shikimori.io/api/graphql'
const ua = 'WinterMemories/0.1 (https://github.com/biggy-piggy/winter-memories)'
const links = {}
let nextRequest = 0
async function pull(url, options = {}) {
  await delay(Math.max(0, nextRequest - Date.now()))
  nextRequest = Date.now() + 1050
  const result = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(20000),
    headers: { 'user-agent': ua, ...options.headers },
  })
  if (!result.ok) throw Error('HTTP ' + result.status)
  return result
}
const items = Object.entries(ids.editions)
for (const [kind, refs] of [
  ['characters', Object.entries(ids.heroes)],
  ['animes', items.filter(([id]) => editions.find((e) => e.id === id)?.format === 'anime')],
  ['mangas', items.filter(([id]) => editions.find((e) => e.id === id)?.format !== 'anime')],
]) {
  for (let i = 0; i < refs.length; i += 40) {
    const batch = refs.slice(i, i + 40)
    if (batch.some(([slug, id]) => !/^[-a-z0-9]+$/.test(slug) || !Number.isSafeInteger(id)))
      throw Error('Bad source reference')
    const query =
      '{ ' +
      kind +
      '(ids:"' +
      batch.map(([, id]) => id).join(',') +
      '",limit:40){ id poster { mainUrl } } }'
    const response = await pull(api, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
    })
    const { data, errors } = await response.json()
    if (errors) throw Error(JSON.stringify(errors))
    for (const [slug, id] of batch) {
      const url = data[kind].find((entry) => entry.id === String(id))?.poster?.mainUrl
      if (!url || !/^https:\/\/shikimori\.io\/uploads\/poster\//.test(url)) continue
      links[slug] = url
    }
  }
}
let count = 0
for (const [slug, url] of Object.entries(links)) {
  const file = root + '/' + slug + '.webp'
  try {
    await access(file)
    count++
    continue
  } catch {
    /* uncached */
  }
  try {
    const response = await pull(url)
    const image = Buffer.from(await response.arrayBuffer())
    if (image.subarray(8, 12).toString() !== 'WEBP') throw Error('Unexpected image')
    await writeFile(file, image)
    count++
  } catch (err) {
    console.warn(slug, err.message)
  }
}
await writeFile(root + '/references.json', JSON.stringify(links, null, 2))
console.log('Available locally:', count, 'of', Object.keys(links).length)
