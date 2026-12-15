import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { rename, rm, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

export function posterUrls(kind, id, poster) {
  const prefix = 'https://shikimori.io/uploads/poster/' + kind + '/' + id + '/'
  return [...new Set([poster?.originalUrl, poster?.mainUrl])].filter(
    (url) => url?.startsWith(prefix) && /^[\w-]+\.(?:jpe?g|png|webp)$/i.test(url.slice(prefix.length)),
  )
}

async function decode(bytes) {
  const image = sharp(bytes, { limitInputPixels: 32_000_000 })
  const { format, width, height, orientation, pages } = await image.metadata()
  if (!['jpeg', 'png', 'webp'].includes(format) || pages > 1) throw Error('Unexpected image')
  if (format === 'webp' && !orientation) {
    // Decode the pixels to catch truncated downloads, but avoid lossy recompression.
    await image.stats()
    return { data: bytes, width, height }
  }
  const { data, info } = await image
    .autoOrient()
    .webp({ quality: 86, effort: 5 })
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

export async function syncImage(file, urls, load) {
  const current = existsSync(file) ? await sharp(file).metadata() : null
  let best
  let failure
  for (const url of urls) {
    try {
      const candidate = await decode(await load(url))
      if (current && (candidate.width < current.width || candidate.height < current.height)) continue
      if (!best || candidate.width * candidate.height > best.width * best.height) best = candidate
    } catch (error) {
      failure = error
    }
  }
  if (!best && failure) throw failure
  if (!best || (current && best.width === current.width && best.height === current.height)) return false

  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temp, best.data, { flag: 'wx' })
    await rename(temp, file)
  } finally {
    await rm(temp, { force: true })
  }
  return true
}
