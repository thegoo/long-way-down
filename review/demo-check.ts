// Checks the scene across the demo: size, villain position per step, time offsets.
import { buildScene, villainAt } from '../hooks/art/svg'
let lastY = -1
for (const ms of [0, 2500, 5000, 10000, 15000, 20000]) {
  const p = Math.min(100, (ms / 20000) * 100)
  const svg = buildScene(p, 1732745000 + ms / 1000)
  const { x, y } = villainAt(p / 100)
  if (y < lastY) throw new Error('villain moved up')
  lastY = y
  const bad = svg.match(/animation-delay:\s*--|NaN|undefined/)
  console.log(`${String(ms / 1000).padStart(4)}s  fill ${p.toFixed(1).padStart(5)}%  villain at (${x}, ${y})  ${svg.length} chars${bad ? '  BAD: ' + bad[0] : ''}`)
}
