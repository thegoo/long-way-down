// The 256x240 background, painted as NES layers. Each layer is a frame of NES
// palette indices; -1 is see-through. Colors per 16x16 area are checked in
// check.ts against the four background palettes.
import { frame } from './pixels'
import type { Frame } from './pixels'

export const W = 256
export const H = 240
export const STREET = 208 // first street row
export const TOWER = { x0: 144, x1: 240, crown: 16, party: 32, body: 48 } // aligned to 16px areas
export const FAR_TOP = 128
export const NEAR_SOLID = 176 // near skyline is unbroken from here down
export const PLAZA_TREE_X = 120 // the plaza tree's trunk, left of the tower

const hash = (a: number, b: number, s = 0) => {
  let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const set = (f: Frame, x: number, y: number, c: number) => {
  if (x >= 0 && y >= 0 && x < f.w && y < f.h) f.px[y * f.w + x] = c
}
const rect = (f: Frame, x: number, y: number, w: number, h: number, c: number) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(f, i, j, c)
}

// Sky: black overhead with stars and a moon, dithering into a navy city glow.
export const sky = (withDither = true, withMoon = true): Frame => {
  const f = frame(W, H, 0x0f)
  for (let y = 0; y < FAR_TOP + 48; y++)
    for (let x = 0; x < W; x++) {
      // Ordered 2x2 dither bands toward the horizon.
      const band = y < 100 ? 0 : y < 124 ? 1 : 2
      const bayer = [0, 2, 3, 1][(x & 1) + (y & 1) * 2] ?? 0
      if (withDither && bayer < band) set(f, x, y, 0x02)
    }
  // Stars on a sparse 8px lattice, so star tiles repeat.
  for (let ty = 0; ty < 11; ty++)
    for (let tx = 0; tx < 32; tx++) {
      const n = hash(tx, ty, 3)
      if (n < 0.16) {
        const x = tx * 8 + Math.floor(hash(tx, ty, 4) * 4) * 2
        const y = ty * 8 + Math.floor(hash(tx, ty, 5) * 4) * 2
        set(f, x, y, 0x30)
        if (n < 0.03) {
          set(f, x - 1, y, 0x21); set(f, x + 1, y, 0x21); set(f, x, y - 1, 0x21); set(f, x, y + 1, 0x21)
        }
      }
    }
  // Moon, inside one 16x16 pair of areas at the upper left.
  const mx = 40, my = 24, r = withMoon ? 9 : -1
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) set(f, mx + x, my + y, (x + 3) * (x + 3) + (y + 2) * (y + 2) < 10 || (x - 4) * (x - 4) + (y - 3) * (y - 3) < 5 ? 0x21 : 0x30)
    }
  return f
}

// Far skyline: low teal blocks with sparse dim windows. 256 wide and wraps.
export const farSkyline = (): Frame => {
  const f = frame(W, H)
  let x = 0
  for (let i = 0; x < W; i++) {
    const w = 16 + Math.floor(hash(i, 1, 9) * 3) * 8
    const top = FAR_TOP + 8 + Math.floor(hash(i, 2, 9) * 4) * 8
    rect(f, x, top, w, H - top, 0x0c)
    for (let wy = top + 4; wy < H; wy += 8)
      for (let wx = x + 3; wx < x + w - 3; wx += 4) if (hash(wx, wy, 7) < 0.25) set(f, wx, wy, 0x02)
    x += w
  }
  return f
}

// Near skyline: black silhouettes with warm windows; solid from NEAR_SOLID down.
export const nearSkyline = (): Frame => {
  const f = frame(W, H)
  let x = 0
  for (let i = 0; x < W; i++) {
    const w = 24 + Math.floor(hash(i, 3, 9) * 3) * 8
    const top = 160 + Math.floor(hash(i, 4, 9) * 3) * 4
    rect(f, x, top, w, H - top, 0x0f)
    // Window grid on 4px steps so tiles repeat; a few lit.
    for (let wy = top + 4; wy < H; wy += 6)
      for (let wx = x + 3; wx < x + w - 3; wx += 5) if (hash(wx, wy, 11) < 0.3) rect(f, wx, wy, 2, 2, 0x38)
    x += w
  }
  // Fill any gap below NEAR_SOLID so the plaza tree's areas see only black and windows.
  for (let y = NEAR_SOLID; y < H; y++) for (let x2 = 0; x2 < W; x2++) if ((f.px[y * W + x2] ?? -1) < 0) set(f, x2, y, 0x0f)
  return f
}

// The tower's office windows: eight-pixel floors, a 5x4 window in each 10px bay.
export const WINDOW = { w: 5, h: 4 }
export const towerWindows = (): { x: number; y: number; isLit: boolean }[] => {
  const out: { x: number; y: number; isLit: boolean }[] = []
  for (let wy = TOWER.body + 3; wy < STREET - 16; wy += 8)
    for (let wx = TOWER.x0 + 6; wx < TOWER.x1 - 6; wx += 10) out.push({ x: wx, y: wy, isLit: hash(wx >> 3, wy, 13) < 0.3 })
  return out
}

// Foreground: the tower, its party floor, the street and a plaza tree.
export const foreground = (): Frame => {
  const f = frame(W, H)
  const { x0, x1, crown, party, body } = TOWER
  // Crown: a stepped stone top with snow on its ledges.
  rect(f, x0 + 8, crown + 4, x1 - x0 - 16, 4, 0x2d)
  rect(f, x0 + 4, crown + 8, x1 - x0 - 8, 4, 0x2d)
  rect(f, x0, crown + 12, x1 - x0, 4, 0x2d)
  rect(f, x0 + 8, crown + 3, x1 - x0 - 16, 1, 0x30)
  rect(f, x0 + 4, crown + 7, 4, 1, 0x30); rect(f, x1 - 8, crown + 7, 4, 1, 0x30)
  rect(f, x0, crown + 11, 4, 1, 0x30); rect(f, x1 - 4, crown + 11, 4, 1, 0x30)
  const mid = (x0 + x1) >> 1
  rect(f, mid - 2, crown, 4, 4, 0x2d) // antenna base
  set(f, mid - 1, crown - 1, 0x30)
  set(f, mid - 1, crown - 2, 0x30) // a beacon on top, white: its sky area has no red
  // Party floor: one long lit window band. Black frame, warm light, a tree,
  // garland and partygoers in silhouette.
  rect(f, x0, party, x1 - x0, 16, 0x0f)
  rect(f, x0 + 2, party + 3, x1 - x0 - 4, 11, 0x38)
  for (let mx = x0 + 2; mx < x1 - 2; mx += 12) rect(f, mx, party + 3, 1, 11, 0x0f) // mullions
  for (let gx = x0 + 2; gx < x1 - 2; gx++) set(f, gx, party + 3 + ((gx >> 1) & 1), gx % 6 === 0 ? 0x16 : 0x1a) // garland
  // The office tree.
  const tx = x0 + 62
  for (let k = 0; k < 7; k++) rect(f, tx - Math.floor(k / 2), party + 6 + k, 1 + Math.floor(k / 2) * 2, 1, 0x1a)
  set(f, tx, party + 5, 0x38); set(f, tx - 1, party + 9, 0x16); set(f, tx + 1, party + 11, 0x16)
  // Partygoers: little heads and shoulders, one with a raised glass.
  for (const px of [x0 + 8, x0 + 17, x0 + 28, x0 + 40, x0 + 49, x0 + 76, x0 + 86]) {
    rect(f, px, party + 8, 3, 3, 0x0f)
    rect(f, px - 1, party + 11, 5, 3, 0x0f)
  }
  set(f, x0 + 21, party + 7, 0x16)
  // Body: charcoal stone with a regular window grid, some lit.
  rect(f, x0, body, x1 - x0, STREET - body, 0x2d)
  for (const w of towerWindows()) rect(f, w.x, w.y, WINDOW.w, WINDOW.h, w.isLit ? 0x38 : 0x0f)
  // A stone band over the lobby.
  rect(f, x0, STREET - 16, x1 - x0, 2, 0x30)
  rect(f, x0, body, 1, STREET - body, 0x30) // a lit edge, snow-catching light
  // Lobby doors.
  const door = (x0 + x1) >> 1
  rect(f, door - 12, STREET - 12, 24, 12, 0x38)
  rect(f, door - 1, STREET - 12, 2, 12, 0x2d)
  rect(f, door - 13, STREET - 13, 26, 1, 0x2d)
  // Plaza tree in front of the near skyline, left of the tower.
  const px = PLAZA_TREE_X, py = 182
  for (let k = 0; k < 24; k++) {
    const half = 1 + Math.floor(k / 3)
    rect(f, px - half, py + k, half * 2 + 1, 1, 0x1a)
  }
  set(f, px, py - 1, 0x38); set(f, px, py - 2, 0x38)
  for (const [ox, oy, c] of [[-2, 6, 0x16], [2, 10, 0x38], [-4, 14, 0x38], [3, 17, 0x16], [-1, 20, 0x16], [5, 22, 0x38]] as const) set(f, px + ox, py + oy, c)
  rect(f, px - 1, py + 24, 3, 2, 0x16)
  return f
}

// The street: snowbank, road, lane dashes, lamp glows. Tiles every 64px.
export const street = (): Frame => {
  const f = frame(W, H)
  // Street: snowbank, road, lane dashes, lamp glows.
  rect(f, 0, STREET, W, 6, 0x30)
  for (let x = 0; x < W; x += 3) set(f, x, STREET + 5, 0x2d)
  rect(f, 0, STREET + 6, W, H - STREET - 6, 0x2d)
  rect(f, 0, STREET + 6, W, 1, 0x0f)
  for (let x = 4; x < W; x += 16) rect(f, x, STREET + 19, 8, 1, 0x38)
  for (let x = 20; x < W; x += 64) rect(f, x, STREET + 10, 2, 2, 0x38)
  return f
}

// Which palette each 16x16 area uses: what the attribute table would hold.
export const attributes = (): number[][] => {
  const a: number[][] = []
  for (let ay = 0; ay < 15; ay++) {
    const row: number[] = []
    for (let ax = 0; ax < 16; ax++) {
      const x = ax * 16, y = ay * 16
      const inTower = x >= TOWER.x0 && x < TOWER.x1
      let p = 0
      if (y >= STREET) p = 2
      else if (inTower && y >= TOWER.crown) p = y >= TOWER.party && y < TOWER.body ? 3 : 2
      else if (x >= 112 && x < 144 && y >= NEAR_SOLID) p = 3 // plaza tree
      else if (y >= FAR_TOP) p = 1
      row.push(p)
    }
    a.push(row)
  }
  return a
}

export const compose = (layers: Frame[], shifts: number[] = []): Frame => {
  const out = frame(W, H, 0x0f)
  layers.forEach((l, k) => {
    const s = shifts[k] ?? 0
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const c = l.px[y * W + ((x + s) % W + W) % W] ?? -1
        if (c >= 0) out.px[y * W + x] = c
      }
  })
  return out
}
