// A tiny PNG writer (RGBA, no filtering) on Node's zlib, plus a framebuffer.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

import type { Frame } from '../hooks/art/pixels.ts'

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
const crc32 = (b: Buffer) => {
  let c = 0xffffffff
  for (const x of b) c = (CRC[(c ^ x) & 0xff] ?? 0) ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Buffer) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

// Write a frame scaled up by an integer factor with nearest-neighbor, transparent
// pixels drawn as a checkerboard so the sprite edges are easy to judge.
export const writePng = (path: string, f: Frame, palette: Record<number, string>, scale: number, grid = false) => {
  const W = f.w * scale
  const H = f.h * scale
  const raw = Buffer.alloc((W * 4 + 1) * H)
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0
    for (let x = 0; x < W; x++) {
      const sx = Math.floor(x / scale)
      const sy = Math.floor(y / scale)
      const i = f.px[sy * f.w + sx] ?? -1
      let rgb: number[]
      if (i < 0) {
        const light = (Math.floor(x / (scale * 2)) + Math.floor(y / (scale * 2))) % 2 === 0
        rgb = light ? [0x3a, 0x3a, 0x48] : [0x2c, 0x2c, 0x38]
      } else {
        const hex = palette[i] ?? 'ff00ff'
        rgb = [0, 2, 4].map(k => parseInt(hex.slice(k, k + 2), 16))
      }
      // Optional 8x8 tile grid lines for reviewing sprite tiles.
      if (grid && scale >= 6 && (x % (scale * 8) === 0 || y % (scale * 8) === 0)) rgb = [0xff, 0x40, 0x80]
      const o = y * (W * 4 + 1) + 1 + x * 4
      raw[o] = rgb[0] ?? 0
      raw[o + 1] = rgb[1] ?? 0
      raw[o + 2] = rgb[2] ?? 0
      raw[o + 3] = 255
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(W, 0)
  ihdr.writeUInt32BE(H, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  writeFileSync(
    path,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  )
}
