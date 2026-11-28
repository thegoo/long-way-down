// Frames of NES palette indices, with no Node or DOM dependency so both the
// mod and the review renderer can use them.
import { SPRITE_PALETTES } from './palette'
import type { SpriteDef } from './sprites'

export type Frame = { w: number; h: number; px: Int16Array } // NES index per pixel, -1 transparent

export const frame = (w: number, h: number, fill = -1): Frame => ({ w, h, px: new Int16Array(w * h).fill(fill) })

// Turn a character-grid sprite into a frame, listing any NES rule it breaks.
export const spriteFrame = (s: SpriteDef, problems: string[] = []): Frame => {
  const h = s.rows.length
  const w = s.rows[0]?.length ?? 0
  if (w % 8 || h % 8) problems.push(`${s.name}: ${w}x${h} is not built from 8x8 tiles`)
  const f = frame(w, h)
  const pal = SPRITE_PALETTES[s.palette] ?? []
  const used = new Set<string>()
  s.rows.forEach((row, y) => {
    if (row.length !== w) problems.push(`${s.name}: row ${y} is ${row.length} wide, not ${w}`)
    ;[...row].forEach((ch, x) => {
      if (ch === '.') return
      const slot = s.key[ch]
      if (slot === undefined) {
        problems.push(`${s.name}: unknown character '${ch}' at ${x},${y}`)
        return
      }
      used.add(ch)
      f.px[y * w + x] = pal[slot] ?? -1
    })
  })
  if (used.size > 3) problems.push(`${s.name}: ${used.size} colors, the limit is 3 plus transparent`)
  return f
}
