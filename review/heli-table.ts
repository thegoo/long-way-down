// Encodes the helicopter grids from sprites.ts into the table in hooks/fx.ts
// (the shader can import nothing else). With --check it only compares.
import { readFileSync, writeFileSync } from 'node:fs'
import { HELI_FRONT, HELI_ROTORS, HELI_SIDE } from '../hooks/art/sprites'

const CODE: Record<string, number> = { '.': 0, G: 1, B: 2, R: 3 }
const encode = (row: string): [number, number] => {
  const word = (from: number) => {
    let w = 0
    for (let j = 0; j < 16; j++) w |= (CODE[row[from + j] ?? '.'] ?? 0) << (2 * j)
    return w | 0
  }
  if (row.length !== 32) throw new Error(`row is ${row.length} wide: ${row}`)
  return [word(0), word(16)]
}
const rows = [...HELI_SIDE.rows, ...HELI_FRONT.rows, ...HELI_ROTORS].map(encode)
const literal = `const HELI = table(\n  [\n${rows.map(([a, b]) => `    [${a}, ${b}],`).join('\n')}\n  ],\n  'int',\n)`

const path = new URL('../hooks/fx.ts', import.meta.url).pathname
const src = readFileSync(path, 'utf8')
const start = src.indexOf('// HELI TABLE START')
const end = src.indexOf('// HELI TABLE END')
const head = src.indexOf('\n', start) + 1
const current = src.slice(head, end).trim()
if (process.argv.includes('--check')) {
  console.log(current === literal ? `Helicopter table matches sprites.ts (${rows.length} rows).` : 'Helicopter table is out of date: run review/heli-table.ts')
} else {
  writeFileSync(path, src.slice(0, head) + literal + '\n' + src.slice(end))
  console.log(`Wrote ${rows.length} helicopter rows into hooks/fx.ts`)
}
