// Optional maintainer task. Runtime and deployment use only the committed files.
import { existsSync } from 'node:fs'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
const ids = JSON.parse(await readFile('catalog/source-ids.json', 'utf8'))
const { editions, heroes } = JSON.parse(await readFile('catalog/approved.json', 'utf8'))
const api = 'https://shikimori.io/api/graphql'
const ua = 'WinterMemories/0.1 (https://github.com/biggy-piggy/winter-memories)'
const links = new Map()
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
for (const [kind, records, sources] of [
  ['characters', heroes, ids.heroes],
  ['animes', editions.filter((e) => e.format === 'anime'), ids.editions],
  ['mangas', editions.filter((e) => e.format !== 'anime'), ids.editions],
]) {
  const dir = kind === 'characters' ? 'public/images/characters' : 'public/images/covers'
  await mkdir(dir, { recursive: true })
  const refs = []
  for (const { id } of records) {
    if (!Object.hasOwn(sources, id)) continue
    if (!/^[-a-z0-9]+$/.test(id) || !Number.isSafeInteger(sources[id]))
      throw Error('Bad source reference')
    const file = dir + '/' + id + '.webp'
    if (!existsSync(file)) refs.push([file, sources[id]])
  }
  for (let i = 0; i < refs.length; i += 40) {
    const batch = refs.slice(i, i + 40)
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
    for (const [file, id] of batch) {
      const url = data[kind].find((entry) => entry.id === String(id))?.poster?.mainUrl
      if (!url?.startsWith('https://shikimori.io/uploads/poster/' + kind + '/' + id + '/')) {
        console.warn('No poster for', file)
        continue
      }
      links.set(file, url)
    }
  }
}
let count = 0
for (const [file, url] of links) {
  try {
    const response = await pull(url)
    const image = Buffer.from(await response.arrayBuffer())
    if (image.toString('ascii', 0, 4) !== 'RIFF' || image.toString('ascii', 8, 12) !== 'WEBP')
      throw Error('Unexpected image')
    await writeFile(file, image, { flag: 'wx' })
    count++
  } catch (err) {
    console.warn(file, err.message)
  }
}
console.log('Added', count, 'of', links.size, 'new images')
