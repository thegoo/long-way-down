// Mirrors smash.ts's press-to-window math and checks it against background.ts:
// a press at the screen point over each window's center must pick that window.
import { towerWindows, WINDOW } from '../hooks/art/background'
const BAY_X = 147, BAY_Y = 49, BAY_W = 10, BAY_H = 8, COLS = 9
let bad = 0
for (const [w, h] of [[1280, 800], [1512, 945], [390, 844], [3440, 1440]]) {
  const s = Math.min(w / 256, h / 240)
  towerWindows().forEach((win, i) => {
    // The window's center on screen, as a point with y up from the bottom-left.
    const cx = win.x + WINDOW.w / 2, cy = win.y + WINDOW.h / 2
    const pt = { x: w - 256 * s + cx * s, y: (240 - cy) * s }
    // smash.ts's mapping back to scene pixels and a bay.
    const sx = (pt.x - (w - 256 * s)) / s, sy = 240 - pt.y / s
    const c = Math.floor((sx - BAY_X) / BAY_W), r = Math.floor((sy - BAY_Y) / BAY_H)
    if (r * COLS + c !== i) bad++
    // And the pane the picture paints for that bay starts where the Svg's window does.
    if (BAY_X + c * BAY_W + 3 !== win.x || BAY_Y + r * BAY_H + 2 !== win.y) bad++
  })
}
console.log(bad === 0 ? `All ${towerWindows().length} windows map correctly at 4 window sizes.` : `${bad} mismatches`)
