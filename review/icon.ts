// Draws the plugin icon: a 32x32 NES-palette picture scaled 32x to 1024x1024
// with crisp pixels. Night sky and moon, the lit tower with its party floor,
// snow, and the falling villain from the backdrop.
import { NES } from '../hooks/art/palette'
import { frame, spriteFrame } from '../hooks/art/pixels'
import { VILLAIN_FRAMES } from '../hooks/art/sprites'
import type { SpriteDef } from '../hooks/art/sprites'
import { writePng } from './png'

const S = 32
const f = frame(S, S, 0x0f)
const set = (x: number, y: number, c: number) => {
  if (x >= 0 && y >= 0 && x < S && y < S) f.px[y * S + x] = c
}
const rect = (x: number, y: number, w: number, h: number, c: number) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c)
}

// City glow along the bottom of the sky.
for (let y = 27; y < 30; y++) for (let x = 0; x < S; x++) if ((x + y) % 2 === 0 || y === 29) set(x, y, 0x02)
// Stars.
for (const [x, y, c] of [[2, 2, 0x30], [12, 3, 0x21], [16, 1, 0x30], [3, 13, 0x30], [14, 9, 0x21], [27, 1, 0x30]] as const) set(x, y, c)
// Moon with two craters.
for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) set(6 + x, 6 + y, 0x30)
set(5, 5, 0x21); set(7, 7, 0x21)

// The tower: stepped crown, party floor, lit window grid.
const x0 = 19, x1 = 31
rect(x0 + 2, 3, x1 - x0 - 4, 1, 0x30) // snow on the crown
rect(x0 + 2, 4, x1 - x0 - 4, 1, 0x2d)
rect(x0 + 1, 5, x1 - x0 - 2, 1, 0x2d)
rect(x0, 6, x1 - x0, 1, 0x2d)
set((x0 + x1) >> 1, 2, 0x30) // beacon
rect(x0, 7, x1 - x0, 3, 0x0f) // party floor
rect(x0 + 1, 8, x1 - x0 - 2, 2, 0x38)
for (let x = x0 + 1; x < x1 - 1; x++) set(x, 8, x % 3 === 0 ? 0x16 : 0x1a) // garland
set(x0 + 7, 9, 0x1a) // the office tree
rect(x0, 10, x1 - x0, S - 10, 0x2d)
rect(x0, 10, 1, S - 10, 0x30) // lit edge
for (let y = 11; y < 29; y += 3)
  for (let x = x0 + 2; x < x1 - 1; x += 3) rect(x, y, 2, 2, (x * 5 + y * 3) % 7 < 3 ? 0x38 : 0x0f)
set(x0 + 5, 14, 0x30); set(x0 + 6, 15, 0x0f) // one smashed pane

// The falling villain, arms overhead, just off the tower.
const v = spriteFrame(VILLAIN_FRAMES[0] as SpriteDef)
for (let y = 0; y < v.h; y++)
  for (let x = 0; x < v.w; x++) {
    const c = v.px[y * v.w + x] ?? -1
    if (c >= 0) set(9 + x, 11 + y, c)
  }

// Snow falling and the snowbank.
for (const [x, y] of [[4, 18], [17, 13], [1, 24], [15, 22]] as const) set(x, y, 0x30)
rect(0, 30, S, 2, 0x30)
for (let x = 0; x < S; x += 3) set(x, 31, 0x2d)

const out = new URL('../.claude-plugin/icon.png', import.meta.url).pathname
writePng(out, f, NES, 32)
console.log(`Wrote ${out} (1024x1024)`)
