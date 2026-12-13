import { readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { sep } from 'node:path'
const file = 'dist/index.html'
const head = `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#FAEFF1" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="icon" href="/icons/icon-192.png" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />`
const html = (await readFile(file, 'utf8'))
  .replace('lang="en"', 'lang="ru"')
  .replace(/<meta name="viewport"[^>]+>/, head)
if (!html.includes('/manifest.webmanifest')) throw new Error('Missing PWA metadata')
await writeFile(file, html)
const assets = (await readdir('dist', { recursive: true }))
  .map((x) => '/' + x.split(sep).join('/'))
  .filter((x) =>
    /^\/(index\.html|catalog\/index.json|manifest\.webmanifest|icons\/.*\.png|fonts\/.*\.woff2|_expo\/.*\.(js|css)|assets\/.*\.(woff2|ttf))$/.test(
      x,
    ),
  )
  .sort()
const worker = await readFile('public/sw.js', 'utf8')
const hash = createHash('sha256').update(worker)
for (const name of assets) hash.update(name).update(await readFile('dist' + name))
await writeFile(
  'dist/sw.js',
  worker
    .replace('/*PRECACHE*/[]', JSON.stringify(assets))
    .replace('development', hash.digest('hex').slice(0, 16)),
)
