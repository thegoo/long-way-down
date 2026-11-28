// Writes the backdrop mid-blast and after it, and reports their size.
import { writeFileSync } from 'node:fs'
import { buildScene } from '../hooks/art/svg'
const dir = process.argv[2] ?? '.'
for (const [name, doors] of [['blast', { isBlown: true, blastElapsed: 0.9 }], ['blown', { isBlown: true }]] as const) {
  const svg = buildScene(40, 0, false, doors)
  console.log(`${name}: ${svg.length} characters (limit 131072)`)
  writeFileSync(`${dir}/scene-${name}.svg`, svg)
}
