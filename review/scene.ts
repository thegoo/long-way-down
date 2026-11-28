// Writes the real backdrop SVG at a few fill levels and reports its size.
import { writeFileSync } from 'node:fs'
import { buildScene } from '../hooks/art/svg'
const dir = process.argv[2] ?? '.'
for (const p of [0, 40, 70, 100]) {
  const svg = buildScene(p)
  writeFileSync(`${dir}/nes-scene-${p}.svg`, svg)
  console.log(`fill ${p}%: ${svg.length} characters (limit 131072)`)
}
