// Writes the backdrop SVG at a few states for window-size screenshots.
import { writeFileSync } from 'node:fs'
import { buildScene } from '../hooks/art/svg'
const dir = process.argv[2] ?? '.'
for (const [name, p, landed] of [['fill-21', 21, false], ['fill-70', 70, false], ['landed', 100, true]] as const) {
  const svg = buildScene(p, 0, landed)
  console.log(`${name}: ${svg.length} characters (limit 131072)`)
  writeFileSync(`${dir}/fit-${name}.svg`, svg)
}
