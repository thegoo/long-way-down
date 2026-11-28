// Emits the NES frame as a pure-vector SVG: every pixel is an axis-aligned
// rectangle in a 256x240 viewBox with crisp edges, so the desktop app scales it
// up nearest-neighbor style. Equal runs are merged across rows to stay small.
import { NES } from './palette'
import { spriteFrame } from './pixels'
import type { Frame } from './pixels'
import { DAZE, LANDED, OFFICER, SNOW, VILLAIN_FRAMES } from './sprites'
import * as bg from './background'
import { BLAST_FRAMES, BLAST_SECONDS, blastFrame, blownDoors, SOOT } from './blast'

const hex = (i: number) => `#${NES[i] ?? '000000'}`

// One <path> per color; each merged block is "Mx yhwvhh-wz".
export const framePaths = (f: Frame, skip?: number): string => {
  type Block = { x: number; y: number; w: number; h: number; c: number }
  const open = new Map<string, Block>() // runs still growing downward, by x,w,c
  const done: Block[] = []
  for (let y = 0; y < f.h; y++) {
    const seen = new Set<string>()
    let x = 0
    while (x < f.w) {
      const c = f.px[y * f.w + x] ?? -1
      let e = x + 1
      while (e < f.w && f.px[y * f.w + e] === c) e++
      if (c >= 0 && c !== skip) {
        const k = `${x},${e - x},${c}`
        const b = open.get(k)
        if (b && b.y + b.h === y) b.h++
        else {
          if (b) done.push(b)
          open.set(k, { x, y, w: e - x, h: 1, c })
        }
        seen.add(k)
      }
      x = e
    }
    for (const [k, b] of open) if (!seen.has(k)) {
      done.push(b)
      open.delete(k)
    }
  }
  done.push(...open.values())
  const byColor = new Map<number, string[]>()
  for (const b of done) {
    const list = byColor.get(b.c) ?? []
    list.push(`M${b.x} ${b.y}h${b.w}v${b.h}h-${b.w}z`)
    byColor.set(b.c, list)
  }
  return [...byColor].map(([c, d]) => `<path fill="${hex(c)}" d="${d.join('')}"/>`).join('')
}

const hash = (a: number, b: number) => {
  let h = (a * 374761393 + b * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// How far past the 256x240 frame the scene runs, left and up, so a window of
// any shape shows the whole frame (fitted, never cropped) with city around it.
const EXTRA = 512 // covers windows up to 3.2:1, ultrawides included
// Copies of a 256-wide layer from the left edge of the extra space onward.
const tiled = (paths: string, from: number, to: number, dy = 0) => {
  const out: string[] = []
  for (let x = from; x < to; x += 256) out.push(`<g transform="translate(${x} ${dy})">${paths}</g>`)
  return out.join('')
}

// Everything but the villain, built once.
const buildStatic = () => {
  const sky = framePaths(bg.sky(false), 0x0f)
  const stars = framePaths(bg.sky(false, false), 0x0f) // the sky without its moon, to repeat
  const far = framePaths(bg.farSkyline())
  const near = framePaths(bg.nearSkyline())
  const street = framePaths(bg.street())
  const fore = framePaths(bg.foreground())
  // The ordered dither of the city glow, as two 2x2 patterns at the sky's bands.
  const navy = hex(0x02)
  const dither = `<pattern id="d1" width="2" height="2" patternUnits="userSpaceOnUse"><path fill="${navy}" d="M0 0h1v1h-1z"/></pattern>`
    + `<pattern id="d2" width="2" height="2" patternUnits="userSpaceOnUse"><path fill="${navy}" d="M0 0h1v1h-1zM1 1h1v1h-1z"/></pattern>`
  // Glow bands run on to the left, past the frame, for wide windows.
  const glow = `<rect x="${-EXTRA}" y="100" width="${256 + EXTRA}" height="24" fill="url(#d1)"/><rect x="${-EXTRA}" y="124" width="${256 + EXTRA}" height="52" fill="url(#d2)"/>`
  return { sky, stars, far, near, street, fore, dither, glow }
}

let cached: ReturnType<typeof buildStatic> | undefined

const flakes = SNOW.map(s => framePaths(spriteFrame(s)))

// Snow: sprites drifting down a pixel at a time, from a fixed set of lanes.
// `t` (seconds) advances each animation's phase, so a redraw carries on
// where the last one was instead of restarting.
const snowAt = (t: number): string => {
  const snow: string[] = []
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(hash(i, 1) * 248)
    const y0 = Math.floor(hash(i, 2) * 200)
    const dur = 26 + Math.floor(hash(i, 3) * 22)
    const delay = (Math.floor(hash(i, 4) * dur) + t) % dur
    const drift = 8 + Math.floor(hash(i, 5) * 16)
    const big = hash(i, 6) < 0.35
    snow.push(
      `<g class="sn" style="animation-duration:${dur}s;animation-delay:-${delay.toFixed(2)}s;--d:${drift}px;--top:${-y0 - 8}px;--bot:${248 - y0}px">` +
        `<g transform="translate(${x} ${y0})">${big ? flakes[0] : flakes[1]}</g></g>`,
    )
  }
  return snow.join('')
}

const villainFrames = VILLAIN_FRAMES.map(s => framePaths(spriteFrame(s)))
const landedPaths = framePaths(spriteFrame(LANDED))
const dazePaths = DAZE.map(s => framePaths(spriteFrame(s)))
const officerPaths = OFFICER.map(s => framePaths(spriteFrame(s)))
const blownPaths = framePaths(blownDoors())
const blastPaths = Array.from({ length: BLAST_FRAMES }, (_, k) => framePaths(blastFrame(k)))

// What the lobby doors show: intact, blown out, or blown out with the blast
// playing (`blastElapsed` seconds in, so a redraw mid-blast carries on).
export type Doors = { isBlown: boolean; blastElapsed?: number }

const doorsLayer = (doors: Doors, t: number): string => {
  if (!doors.isBlown) return ''
  const soot = SOOT.map(
    p => `<path class="soot" style="animation-delay:-${((p.delay + t) % 6).toFixed(2)}s" fill="#000000" d="M${p.x} ${p.y}h2v2h-2z"/>`,
  ).join('')
  const e = doors.blastElapsed
  const blast =
    e === undefined
      ? ''
      : blastPaths
          .map((paths, k) => `<g class="bx" style="animation-delay:${(k * (BLAST_SECONDS / BLAST_FRAMES) - e).toFixed(2)}s">${paths}</g>`)
          .join('')
  return blownPaths + soot + blast
}

// The officer stands in the snowbank left of the plaza tree, feet in the snow.
export const OFFICER_AT = { x: 94, y: bg.STREET - 14 } // feet in the snow, left of the tree

// Where he lies once he has landed: on the snowbank, below where the fall ends.
export const landedAt = () => {
  const { x } = villainAt(1)
  return { x: x - 4, y: bg.STREET - 3 } // sunk into the snowbank, so he reads against white
}

// Where he is at a given fill, 0 to 1: easing in, so slow at first and
// faster as the window fills. He starts beside the crown and ends just above
// the street, drifting left, away from the tower.
export const villainAt = (fill: number) => {
  const f = Math.min(1, Math.max(0, fill))
  const e = f * f
  return { x: Math.round(bg.TOWER.x0 - 12 - 76 * e), y: Math.round(bg.TOWER.crown + 6 + (bg.STREET - 16 - bg.TOWER.crown - 6) * e) }
}

// The scene for a fill, and the key that says whether it would look any
// different from another: only the villain's pixel position and pose move.
export const sceneKey = (percent: number, isLanded: boolean, doors: string): string => {
  const at = isLanded ? 'landed' : (({ x, y }) => `${x},${y}`)(villainAt(percent / 100))
  return `${at}|${doors}`
}

export const buildScene = (percent: number, t = 0, isLanded = false, doors: Doors = { isBlown: false }): string => {
  cached ??= buildStatic()
  const s = cached
  const { x, y } = villainAt(percent / 100)
  const frames = villainFrames.map((p, k) => `<g class="vf vf${k + 1}">${p}</g>`).join('')
  const at = landedAt()
  const villain = isLanded
    ? `<g transform="translate(${at.x} ${at.y})">${landedPaths}` +
      `<g transform="translate(0 -4)"><g class="dz dz1">${dazePaths[0]}</g><g class="dz dz2">${dazePaths[1]}</g></g></g>`
    : `<g transform="translate(${x} ${y})">${frames}</g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 240" preserveAspectRatio="xMaxYMax meet" shape-rendering="crispEdges">
<style>
  .far { animation: pan 240s steps(256) infinite; animation-delay: -${(t % 240).toFixed(2)}s; }
  .near { animation: pan 120s steps(256) infinite; animation-delay: -${(t % 120).toFixed(2)}s; }
  @keyframes pan { from { transform: translateX(0) } to { transform: translateX(-256px) } }
  .vf { opacity: 0; }
  .vf1 { opacity: 1; }
  .vf { animation: tumble 2s step-end infinite; }
  .vf1 { animation-delay: -${((0 + t) % 2).toFixed(2)}s; }
  .vf2 { animation-delay: -${((1.5 + t) % 2).toFixed(2)}s; }
  .vf3 { animation-delay: -${((1 + t) % 2).toFixed(2)}s; }
  .vf4 { animation-delay: -${((0.5 + t) % 2).toFixed(2)}s; }
  @keyframes tumble { 0% { opacity: 1 } 25% { opacity: 0 } 100% { opacity: 0 } }
  .dz2 { opacity: 0; }
  .dz { animation: daze 1.6s step-end infinite; }
  .dz1 { animation-delay: -${(t % 1.6).toFixed(2)}s; }
  .dz2 { animation-delay: -${((0.8 + t) % 1.6).toFixed(2)}s; }
  .of2 { opacity: 0; }
  .of { animation: bite 4s step-end infinite; }
  .of1 { animation-delay: -${(t % 4).toFixed(2)}s; }
  .of2 { animation-delay: -${((3 + t) % 4).toFixed(2)}s; }
  @keyframes bite { 0% { opacity: 1 } 75% { opacity: 0 } 100% { opacity: 0 } }
  .bx { opacity: 0; animation: blast ${BLAST_SECONDS}s step-end 1 forwards; }
  @keyframes blast { 0% { opacity: 1 } ${100 / BLAST_FRAMES}% { opacity: 0 } 100% { opacity: 0 } }
  .soot { animation: soot 6s steps(12) infinite; }
  @keyframes soot { 0% { transform: translateY(0); opacity: 0.9 } 100% { transform: translateY(-24px); opacity: 0 } }
  @keyframes daze { 0% { opacity: 1 } 50% { opacity: 0 } 100% { opacity: 0 } }
  .sn { animation-name: drop; animation-iteration-count: infinite; animation-timing-function: steps(128); }
  @keyframes drop { from { transform: translate(0, var(--top)) } to { transform: translate(var(--d), var(--bot)) } }
</style>
<defs>${s.dither}</defs>
<rect x="${-EXTRA}" y="${-EXTRA}" width="${256 + EXTRA}" height="${240 + EXTRA}" fill="${hex(0x0f)}"/>
${s.glow}
${tiled(s.stars, -EXTRA, 256, -480)}${tiled(s.stars, -EXTRA, 256, -240)}${tiled(s.stars, -EXTRA, 0)}
${s.sky}
<g class="far">${tiled(s.far, -EXTRA, 512)}</g>
<g class="near">${tiled(s.near, -EXTRA, 512)}</g>
${tiled(s.street, -EXTRA, 256)}
${s.fore}
${doorsLayer(doors, t)}
<g transform="translate(${OFFICER_AT.x} ${OFFICER_AT.y})"><g class="of of1">${officerPaths[0]}</g><g class="of of2">${officerPaths[1]}</g></g>
${villain}
${snowAt(t)}
</svg>`
}
