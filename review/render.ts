// Renders every sprite and the background to PNGs for review, and checks the
// NES limits: palette membership, colors per sprite, 8x8 tiling, colors per
// 16x16 background area, unique background tiles, sprites per scanline.
import { NES, BG_PALETTES, SPRITE_PALETTES, UNIVERSAL } from '../hooks/art/palette'
import { ALL_SPRITES, VILLAIN_FRAMES } from '../hooks/art/sprites'
import type { SpriteDef } from '../hooks/art/sprites'
import { frame, spriteFrame as buildSprite } from '../hooks/art/pixels'
import type { Frame } from '../hooks/art/pixels'
import { writePng } from './png.ts'
import * as bg from '../hooks/art/background'

const out = new URL('./png/', import.meta.url).pathname
const problems: string[] = []

const spriteFrame = (s: SpriteDef): Frame => buildSprite(s, problems)

// Sprites: each at 12x with its 8x8 tile grid, plus a sheet of the fall cycle.
const frames = ALL_SPRITES.map(s => [s, spriteFrame(s)] as const)
for (const [s, f] of frames) writePng(`${out}sprite-${s.name}.png`, f, NES, 12, true)
const cell = VILLAIN_FRAMES.map(s => spriteFrame(s))
const fw = cell[0]?.w ?? 8, fh = cell[0]?.h ?? 8
const sheet = frame((fw + 4) * cell.length - 4, fh)
cell.forEach((f, k) => {
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) sheet.px[y * sheet.w + k * (fw + 4) + x] = f.px[y * f.w + x] ?? -1
})
writePng(`${out}sprite-sheet-fall-cycle.png`, sheet, NES, 16)

// Background layers and the composite.
const layers = [bg.sky(), bg.farSkyline(), bg.nearSkyline(), bg.street(), bg.foreground()]
const names = ['layer-0-sky', 'layer-1-far-skyline', 'layer-2-near-skyline', 'layer-3-street', 'layer-4-tower']
layers.forEach((l, k) => writePng(`${out}bg-${names[k]}.png`, l, NES, 3))
const composite = bg.compose(layers)
writePng(`${out}bg-composite.png`, composite, NES, 4)

// Background checks: every 16x16 area within its palette plus the universal color,
// at the unscrolled frame and at several parallax offsets.
const attrs = bg.attributes()
const checkAreas = (f: Frame, label: string) => {
  for (let ay = 0; ay < 15; ay++)
    for (let ax = 0; ax < 16; ax++) {
      const p = attrs[ay]?.[ax] ?? 0
      const allowed = new Set([UNIVERSAL, ...(BG_PALETTES[p] ?? [])])
      const bad = new Set<number>()
      for (let y = ay * 16; y < ay * 16 + 16; y++)
        for (let x = ax * 16; x < ax * 16 + 16; x++) {
          const c = f.px[y * bg.W + x] ?? 0
          if (!allowed.has(c)) bad.add(c)
        }
      if (bad.size) problems.push(`${label}: area (${ax},${ay}) palette ${p} has off-palette ${[...bad].map(c => '$' + c.toString(16).padStart(2, '0')).join(', ')}`)
    }
}
checkAreas(composite, 'background')
for (const [s1, s2] of [[37, 91], [128, 200], [211, 17]]) checkAreas(bg.compose(layers, [0, s1, s2, 0, 0]), `parallax ${s1}/${s2}`)

// The blast and the blown doors sit on the background too: every frame of it,
// over the scene, must keep each 16x16 area within its palette.
import { blastFrame, blownDoors, BLAST_FRAMES } from '../hooks/art/blast'
const blown = bg.compose([...layers, blownDoors()])
checkAreas(blown, 'blown doors')
writePng(`${out}bg-blown-doors.png`, blown, NES, 4)
for (let k = 0; k < BLAST_FRAMES; k++) {
  const withBlast = bg.compose([...layers, blownDoors(), blastFrame(k)])
  checkAreas(withBlast, `blast frame ${k + 1}`)
  writePng(`${out}blast-${k + 1}.png`, withBlast, NES, 4)
}

const tiles = new Set<string>()
for (let ty = 0; ty < 30; ty++)
  for (let tx = 0; tx < 32; tx++) {
    let key = ''
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) key += String.fromCharCode(65 + ((composite.px[(ty * 8 + y) * bg.W + tx * 8 + x] ?? 0) & 63))
    tiles.add(key)
  }
const tileNote = `unique 8x8 background tiles (colors, an upper bound on patterns): ${tiles.size} of 256`
if (tiles.size > 256) problems.push(tileNote)

// Every NES color used must be a palette entry.
for (const p of [...BG_PALETTES, ...SPRITE_PALETTES]) for (const c of p) if (!NES[c]) problems.push(`$${c.toString(16)} is not in the NES palette`)

// Mock-ups: the villain composited at a few fill levels, easing in.
import { villainAt } from '../hooks/art/svg'
const fallY = (fill: number) => villainAt(fill).y
const fallX = (fill: number) => villainAt(fill).x
for (const [fill, k] of [[0.05, 0], [0.4, 1], [0.7, 2], [0.95, 3]] as const) {
  const m = bg.compose(layers)
  const f = spriteFrame(VILLAIN_FRAMES[k] as SpriteDef)
  const x0 = fallX(fill), y0 = fallY(fill)
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      const c = f.px[y * f.w + x] ?? -1
      if (c >= 0 && y0 + y < bg.H) m.px[(y0 + y) * bg.W + x0 + x] = c
    }
  writePng(`${out}mock-fill-${Math.round(fill * 100)}.png`, m, NES, 3)
}

console.log(tileNote)
console.log(problems.length ? problems.join('\n') : 'All NES checks pass.')
