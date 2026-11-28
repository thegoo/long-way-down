// The lobby doors blowing out: five explosion frames and the blown-out doors
// that stay after. Every sprite palette is taken, so, as many NES games did,
// the blast is drawn in the tower's own background colors (palette 2 plus the
// universal black): a white core, a gold fireball, grey smoke and black soot.
import { frame } from './pixels'
import type { Frame } from './pixels'
import { H, STREET, TOWER, W } from './background'

const WHITE = 0x30
const GOLD = 0x38
const GREY = 0x2d
const BLACK = 0x0f

// The doors' center, where background.ts draws them.
export const DOOR = { x: (TOWER.x0 + TOWER.x1) >> 1, y: STREET - 5 }
export const BLAST_FRAMES = 5
export const BLAST_SECONDS = 2 // 0.4s a frame: well under 3 changes a second

const hash = (a: number, b: number) => {
  let h = (a * 374761393 + b * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const set = (f: Frame, x: number, y: number, c: number) => {
  // Kept to the tower's face and the snowbank in front of it (all palette 2).
  if (x < TOWER.x0 + 8 || x >= TOWER.x1 - 8 || y < 168 || y >= STREET + 6) return
  if (x >= 0 && y >= 0 && x < f.w && y < f.h) f.px[y * f.w + x] = c
}

// Radii per frame: the white core, the gold fireball, the grey smoke.
const CORE = [4, 6, 5, 0, 0]
const FIRE = [7, 12, 16, 14, 0]
const SMOKE = [0, 14, 19, 22, 25]

export const blastFrame = (k: number): Frame => {
  const f = frame(W, H)
  for (let y = DOOR.y - 30; y <= DOOR.y + 8; y++)
    for (let x = DOOR.x - 24; x <= DOOR.x + 24; x++) {
      const dx = x - DOOR.x
      const dy = (y - DOOR.y) * 1.1 // a touch flatter than round, hugging the ground
      const d = Math.sqrt(dx * dx + dy * dy)
      const checker = (x + y) % 2 === 0
      const sparse = hash(x, y + k * 97) < 0.35
      if (d <= (CORE[k] ?? 0)) set(f, x, y, WHITE)
      else if (d <= (FIRE[k] ?? 0)) set(f, x, y, k >= 3 && !checker ? GREY : GOLD)
      else if (d <= (SMOKE[k] ?? 0)) {
        if (k >= 4 ? sparse : checker) set(f, x, y, k >= 3 ? BLACK : GREY)
      }
    }
  // Debris flung outward on frames 2 to 4.
  if (k >= 1 && k <= 3)
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (1 + hash(i, 1)) // the upper half: up and out
      const r = 8 + k * 6 + hash(i, 2) * 4
      set(f, Math.round(DOOR.x + Math.cos(a) * r), Math.round(DOOR.y + Math.sin(a) * r * 0.8), i % 3 === 0 ? WHITE : GOLD)
    }
  return f
}

// After the blast: a scorched black opening with ragged edges where the doors
// were, embers glowing in it, and rubble across the snowbank.
export const blownDoors = (): Frame => {
  const f = frame(W, H)
  for (let x = DOOR.x - 13; x <= DOOR.x + 12; x++) {
    const top = STREET - 14 + Math.floor(hash(x, 5) * 3)
    for (let y = top; y < STREET; y++) set(f, x, y, BLACK)
    if (hash(x, 6) < 0.5) set(f, x, top - 1, GREY) // scorch above the opening
  }
  for (let x = DOOR.x - 10; x <= DOOR.x + 9; x += 3) if (hash(x, 7) < 0.6) set(f, x, STREET - 1 - Math.floor(hash(x, 8) * 2), GOLD)
  for (let i = 0; i < 18; i++) {
    const x = DOOR.x - 20 + Math.floor(hash(i, 9) * 40)
    const y = STREET + Math.floor(hash(i, 10) * 3)
    set(f, x, y, hash(i, 11) < 0.7 ? GREY : BLACK)
  }
  return f
}

// Soot puffs that rise up the facade from the opening, drawn by the scene.
export const SOOT = [
  { x: DOOR.x - 6, y: STREET - 16, delay: 0 },
  { x: DOOR.x + 2, y: STREET - 17, delay: 2 },
  { x: DOOR.x - 1, y: STREET - 15, delay: 4 },
]
