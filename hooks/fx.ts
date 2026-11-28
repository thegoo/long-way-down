// The scene's live layer: a shader over the NES Svg.
//
// Click to smash: every press, over the bare backdrop or over the app, is mapped
// into the scene's 256x240 pixels with the same fit the Svg uses (whole frame
// shown, pinned bottom-right). A press in an office window's bay marks it in a
// small buffer that lasts between frames, and each marked window is drawn as a
// smashed pane.
//
// The helicopter: up in the sky over the left edge of the prompt box, the left
// side of the chat area (the window's own left edge sits under the app's
// sidebar). Only the shader knows where that is. It hovers with a flickering rotor and a one-pixel bob. When the
// pointer comes over it, it spins: side, front, side flipped, front.
import { abs, buffer, composer, dt, floor, fract, int, max, min, picture, pointers, shader, sin, size, still, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// ---- the scene's fit ------------------------------------------------------

const scale = () => max(min(size.x / 256, size.y / 240), 0.001)
// A point (y up, from the window's bottom-left) to scene pixels (y down).
const sceneX = (x: number) => (x - (size.x - 256 * scale())) / scale()
const sceneY = (y: number) => 240 - y / scale()

// ---- smashed windows ------------------------------------------------------

// The tower's office windows, as background.ts lays them out: 9 columns of
// 10px bays from x 147, 18 floors of 8px bays from y 49, a 5x4 pane at (3, 2)
// in each bay.
const COLS = 9
const ROWS = 18
const BAY_X = 147
const BAY_Y = 49
const BAY_W = 10
const BAY_H = 8
const PANE_X = 3
const PANE_Y = 2
// The smashed pane's white shards, one bit per pixel of the 5x4 pane.
const SHARDS = int(591419)

// One texel per window: red is 1 once it has been smashed.
const smashed: Buffer = buffer({ size: [COLS, ROWS], filter: 'nearest' }, p => {
  let v = smashed.at(p.cell).x
  for (const q of pointers) {
    if (q.down > 0.5 && q.age == 0) {
      const c = floor((sceneX(q.at.x) - BAY_X) / BAY_W)
      const r = floor((sceneY(q.at.y) - BAY_Y) / BAY_H)
      if (abs(c - p.cell.x) < 0.5 && abs(r - p.cell.y) < 0.5) v = 1
    }
  }
  return vec4(v, 0, 0, 1)
})

// ---- the helicopter -------------------------------------------------------

// Rows 0-15 the side view, 16-31 the front view, 32-33 the side rotor's two
// blur frames, 34 the front rotor. Each row is 32 pixels at 2 bits (0 clear,
// 1 grey, 2 blue, 3 red), pixels 0-15 in the first int, 16-31 in the second,
// lowest bits first.
// HELI TABLE START (written by review/heli-table.ts from sprites.ts; do not edit)
const HELI = table(
  [
    [0, 0],
    [0, 0],
    [1342177280, 1],
    [1431306240, 341],
    [1431568384, 1705],
    [1431633923, 6825],
    [1431650309, 27305],
    [1431655765, 87381],
    [-699052, 87391],
    [1431633936, 21845],
    [1431306240, 1365],
    [4194304, 64],
    [1431568384, 5461],
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
    [1073741824, 1],
    [1426063360, 85],
    [-1438646272, 426],
    [-1433403392, 1706],
    [-1433403392, 1706],
    [1431306240, 1365],
    [-3145728, 2047],
    [1430257664, 341],
    [1426063360, 85],
    [4194304, 256],
    [5242880, 1280],
    [0, 0],
    [0, 0],
    [0, 0],
    [1431655760, 5592405],
    [1431568384, 341],
    [1431655764, 357913941],
  ],
  'int',
)
// HELI TABLE END
const HW = 32
const HH = 16
// Over the prompt box's left edge, in scene pixels; with no prompt box known,
// in the sky between the moon and the tower. Kept inside the frame's sky.
const heliX = () => {
  const hasComposer = composer.z - composer.x > 0.05
  const x = hasComposer ? sceneX(composer.x * size.x) : 72
  return floor(max(min(x, 144 - HW - 4), 256 - size.x / scale() + 4))
}
const heliY = () => 52 + (still > 0.5 ? 0 : floor(sin(time * 2.1) + 1))

// The spin's progress, 0 to 1 through side, front, flipped side, front. It runs
// while the pointer is over the helicopter and finishes the turn after.
// A quarter turn every 0.4s keeps the sprite swap well under 3 changes a second.
const spin: Buffer = buffer({ size: [1, 1], float: 16, filter: 'nearest' }, p => {
  let phase = spin.at(p.cell).x
  let over = 0
  for (const q of pointers) {
    if (q.gone == 0) {
      const lx = sceneX(q.at.x) - heliX()
      const ly = sceneY(q.at.y) - heliY()
      if (lx >= 0 && lx < HW && ly >= 0 && ly < HH) over = 1
    }
  }
  if (still > 0.5) phase = 0
  else if (over > 0.5 || phase > 0) {
    phase = phase + dt * 0.625
    if (phase >= 1) phase = over > 0.5 ? phase - 1 : 0
  }
  return vec4(phase, 0, 0, 1)
})

const GREY = vec4(0.486, 0.486, 0.486, 1) // NES $00
const BLUE = vec4(0.235, 0.737, 0.988, 1) // NES $21
const RED = vec4(0.973, 0.22, 0, 1) // NES $16

const heliColor = (sx: number, sy: number) => {
  const lx0 = sx - heliX()
  const ly = sy - heliY()
  if (lx0 < 0 || lx0 > HW - 1 || ly < 0 || ly > HH - 1) return vec4(0)
  const step = floor(spin.at(vec2(0, 0)).x * 4)
  const isFront = step == 1 || step == 3
  const lx = step == 2 ? HW - 1 - lx0 : lx0
  const blur = still > 0.5 ? 0 : floor(fract(time * 6) * 2)
  const index = ly == 1 ? (isFront ? 34 : 32 + blur) : (isFront ? 16 : 0) + ly
  const row = HELI.at(index)
  const word = lx < 16 ? row[0] : row[1]
  const code = (word >> int((lx - 16 * floor(lx / 16)) * 2)) & 3
  return code == 1 ? GREY : code == 2 ? BLUE : code == 3 ? RED : vec4(0)
}

// ---- the picture ----------------------------------------------------------

const live = picture(p => {
  const sx = floor(sceneX(p.point.x))
  const sy = floor(sceneY(p.point.y))
  const heli = heliColor(sx, sy)
  if (heli.a > 0) return heli
  const c = floor((sx - BAY_X) / BAY_W)
  const r = floor((sy - BAY_Y) / BAY_H)
  if (c < 0 || c > COLS - 1 || r < 0 || r > ROWS - 1) return vec4(0)
  const dx = sx - (BAY_X + c * BAY_W + PANE_X)
  const dy = sy - (BAY_Y + r * BAY_H + PANE_Y)
  if (dx < 0 || dx > 4 || dy < 0 || dy > 3) return vec4(0)
  if (smashed.at(vec2(c, r)).x < 0.5) return vec4(0)
  const bit = (SHARDS >> int(dy * 5 + dx)) & 1
  return bit == 1 ? vec4(0.988, 0.988, 0.988, 1) : vec4(0, 0, 0, 1)
})

export default shader({ fps: 30, passes: [smashed, spin, live] })
