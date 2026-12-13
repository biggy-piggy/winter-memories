import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('public/fonts', { recursive: true })
for (const family of ['manrope', 'unbounded']) {
  const dir = 'node_modules/@fontsource-variable/' + family
  await copyFile(dir + '/LICENSE', 'public/fonts/' + family + '-LICENSE.txt')
  for (const charset of ['latin', 'cyrillic', 'latin-ext', 'cyrillic-ext']) {
    const name = family + '-' + charset + '-wght-normal.woff2'
    await copyFile(dir + '/files/' + name, 'public/fonts/' + name)
  }
}
