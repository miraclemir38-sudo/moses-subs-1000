import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { PNG } from 'pngjs'

const source = PNG.sync.read(readFileSync(new URL('../today/logo-source.png', import.meta.url)))
const NAVY = [0x0b, 0x2a, 0x3f]
const corner = (source.height - 1) * source.width * 4
const key = [source.data[0], source.data[1], source.data[2]]
const cornerKey = [source.data[corner], source.data[corner + 1], source.data[corner + 2]]
const bg = key[2] > cornerKey[2] ? cornerKey : key

function keyAlpha(r, g, b) {
  const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2])
  if (dist <= 28) return 0
  if (dist >= 72) return 255
  return Math.round(((dist - 28) / 44) * 255)
}

const keyed = new PNG({ width: source.width, height: source.height })
for (let i = 0; i < source.data.length; i += 4) {
  const alpha = keyAlpha(source.data[i], source.data[i + 1], source.data[i + 2])
  keyed.data[i] = source.data[i]
  keyed.data[i + 1] = source.data[i + 1]
  keyed.data[i + 2] = source.data[i + 2]
  keyed.data[i + 3] = alpha
}
writeFileSync(new URL('../today/logo.png', import.meta.url), PNG.sync.write(keyed))

function sample(x, y) {
  const x0 = Math.max(0, Math.min(keyed.width - 1, Math.floor(x)))
  const y0 = Math.max(0, Math.min(keyed.height - 1, Math.floor(y)))
  const x1 = Math.min(keyed.width - 1, x0 + 1)
  const y1 = Math.min(keyed.height - 1, y0 + 1)
  const tx = x - x0
  const ty = y - y0
  const at = (sx, sy) => {
    const i = (sy * keyed.width + sx) * 4
    return [keyed.data[i], keyed.data[i + 1], keyed.data[i + 2], keyed.data[i + 3]]
  }
  const a = at(x0, y0)
  const b = at(x1, y0)
  const c = at(x0, y1)
  const d = at(x1, y1)
  return [0, 1, 2, 3].map(
    (channel) =>
      a[channel] * (1 - tx) * (1 - ty) +
      b[channel] * tx * (1 - ty) +
      c[channel] * (1 - tx) * ty +
      d[channel] * tx * ty,
  )
}

function make(size, paddingRatio) {
  const png = new PNG({ width: size, height: size })
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = NAVY[0]
    png.data[i + 1] = NAVY[1]
    png.data[i + 2] = NAVY[2]
    png.data[i + 3] = 255
  }
  const inner = size * (1 - paddingRatio * 2)
  const scale = Math.min(inner / keyed.width, inner / keyed.height)
  const width = keyed.width * scale
  const height = keyed.height * scale
  const originX = (size - width) / 2
  const originY = (size - height) / 2
  const maxX = Math.ceil(originX + width)
  const maxY = Math.ceil(originY + height)
  for (let y = Math.floor(originY); y < maxY; y += 1) {
    for (let x = Math.floor(originX); x < maxX; x += 1) {
      if (x < 0 || y < 0 || x >= size || y >= size) continue
      const sx = (x + 0.5 - originX) / scale - 0.5
      const sy = (y + 0.5 - originY) / scale - 0.5
      if (sx < -1 || sy < -1 || sx > keyed.width || sy > keyed.height) continue
      const [r, g, b, a] = sample(sx, sy)
      const alpha = a / 255
      const di = (y * size + x) * 4
      png.data[di] = Math.round(r * alpha + png.data[di] * (1 - alpha))
      png.data[di + 1] = Math.round(g * alpha + png.data[di + 1] * (1 - alpha))
      png.data[di + 2] = Math.round(b * alpha + png.data[di + 2] * (1 - alpha))
      png.data[di + 3] = 255
    }
  }
  return PNG.sync.write(png)
}

mkdirSync(new URL('../today/icons/', import.meta.url), { recursive: true })
const files = [
  ['icon-192.png', 192, 0.12],
  ['icon-512.png', 512, 0.12],
  ['icon-maskable-512.png', 512, 0.22],
  ['apple-touch-icon.png', 180, 0.14],
]
for (const [name, size, padding] of files) {
  writeFileSync(new URL(`../today/icons/${name}`, import.meta.url), make(size, padding))
}
console.log('today icons written')
