import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { stat, readFile, readdir } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { resolve, sep, extname } from 'node:path'
const root = resolve('dist')
const personal = process.argv.includes('--personal')
const media = resolve('.private-media')
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
}
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if (personal && path === '/sw.js') {
      // The private catalog has a different lifetime than the public bundle.
      const names = await readdir(media).catch(() => [])
      const digest = createHash('sha256').update(names.sort().join('\n')).digest('hex').slice(0, 12)
      const worker = await readFile(resolve(root, 'sw.js'), 'utf8')
      return res
        .writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-cache' })
        .end(worker.replace("const version='wm-", "const version='wm-" + digest + '-'))
    }
    if (personal && path === '/catalog/index.json') {
      const available = new Set(await readdir(media).catch(() => []))
      const catalog = JSON.parse(await readFile(resolve(root, 'catalog/index.json'), 'utf8'))
      for (const [items, prop] of [
        [catalog.heroes, 'portrait'],
        [catalog.editions, 'cover'],
      ]) {
        for (const item of items)
          if (available.has(item.id + '.webp')) item[prop] = '/art/' + item.id + '.webp'
      }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      return res.end(JSON.stringify(catalog))
    }
    if (personal && /^\/art\/[a-z\d-]+\.webp$/.test(path)) {
      const bytes = await readFile(resolve(media, path.slice(5)))
      return res.writeHead(200, { 'Content-Type': 'image/webp' }).end(bytes)
    }
    const file = resolve(root, '.' + (/^\/(harem|stats)?\/?$/.test(path) ? '/index.html' : path))
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw Error()
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  } catch {
    res.writeHead(404).end('Not found')
  }
}).listen(Number(process.env.PORT || 4173), '127.0.0.1')
