import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('public/icons', { recursive: true })
for (const [file, size] of [
  ['icon-192', 192],
  ['icon-512', 512],
  ['maskable', 512],
  ['apple-touch-icon', 180],
]) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#3B242D"/><g transform="translate(256 256) scale(' +
    (file === 'maskable' ? '.77' : '1') +
    ') translate(-256 -256)"><path fill="#a15169" d="M75 199 265 71l169 276-180 119z"/><path d="M106 100h286v315H106z" fill="#E2A0B2" transform="rotate(10 249 257)"/><path d="M112 87h286v322H112z" fill="#FFF3F5" stroke="#3B242D" stroke-width="10" transform="rotate(-6 255 248)"/><path d="M261 335C231 307 159 257 160 209C162 155 223 142 250 181C280 129 344 151 347 198C350 246 300 288 261 335Z" fill="#A15169"/><path d="m306 358 14-37m-1 35 14-37m-1 35 14-37" stroke="#3B242D" stroke-width="7"/></g></svg>'
  await sharp(Buffer.from(svg))
    .resize(size)
    .png()
    .toFile('public/icons/' + file + '.png')
}
