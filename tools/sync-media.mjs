// Optional maintainer task. Runtime and deployment use only the committed files.
import { existsSync } from 'node:fs'
import { readFile, mkdir } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { posterUrls, syncImage } from './catalog/media.mjs'

// With no arguments fill gaps only. Pass catalog IDs to explicitly refresh existing images.
const selected = new Set(process.argv.slice(2))
const ids = JSON.parse(await readFile('catalog/source-ids.json', 'utf8'))
const { editions, heroes } = JSON.parse(await readFile('catalog/approved.json', 'utf8'))
const knownIds = new Set([...editions, ...heroes].map((record) => record.id))
for (const id of selected) {
  if (!knownIds.has(id)) throw Error('Unknown catalog ID: ' + id)
}

const covers = new Map([
  [
    'yarichin-anime',
    'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/nx101374-CYMgGKFCyyH3.jpg',
  ],
  [
    'married-man-manhwa',
    'https://image-repository-cdn.tappytoon.com/series/870/47c3dbfa-e569-4377-a813-70a58b397894.jpg',
  ],
])
const api = 'https://shikimori.io/api/graphql'
const ua = 'WinterMemories/0.1 (https://github.com/biggy-piggy/winter-memories)'
const links = new Map()
let nextRequest = 0
async function pull(url, options = {}) {
  await delay(Math.max(0, nextRequest - Date.now()))
  nextRequest = Date.now() + 1050
  const result = await fetch(url, {
    ...options,
    redirect: 'error',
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
    if (!/^[-a-z0-9]+$/.test(id)) throw Error('Bad catalog ID')
    const file = dir + '/' + id + '.webp'
    if (selected.size ? !selected.has(id) : existsSync(file)) continue
    if (covers.has(id)) {
      links.set(file, [covers.get(id)])
      continue
    }
    if (!Object.hasOwn(sources, id)) {
      console.warn('Manual image required for', file)
      continue
    }
    if (!Number.isSafeInteger(sources[id])) throw Error('Bad source reference')
    refs.push([file, sources[id]])
  }
  for (let i = 0; i < refs.length; i += 40) {
    const batch = refs.slice(i, i + 40)
    const query =
      '{ ' +
      kind +
      '(ids:"' +
      batch.map(([, id]) => id).join(',') +
      '",limit:40){ id poster { originalUrl mainUrl } } }'
    const response = await pull(api, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
    })
    const { data, errors } = await response.json()
    if (errors) throw Error(JSON.stringify(errors))
    for (const [file, id] of batch) {
      const poster = data[kind].find((entry) => entry.id === String(id))?.poster
      const urls = posterUrls(kind, id, poster)
      if (!urls.length) {
        console.warn('No poster for', file)
        continue
      }
      links.set(file, urls)
    }
  }
}
async function download(url) {
  const response = await pull(url)
  return Buffer.from(await response.arrayBuffer())
}

let count = 0
for (const [file, urls] of links) {
  try {
    if (await syncImage(file, urls, download)) {
      count++
      console.log('Updated', file)
    }
  } catch (err) {
    console.warn(file, err.message)
  }
}
console.log('Updated', count, 'of', links.size, 'images')
