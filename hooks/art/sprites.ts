// Sprites authored as character grids. Each grid is a multiple of 8 in both
// directions (built from 8x8 tiles) and uses at most three colors plus '.'
// for transparent. Each key maps a character to a slot of a sprite palette.

export type SpriteDef = { name: string; palette: number; key: Record<string, number>; rows: string[] }

const VILLAIN_KEY = { C: 0, W: 1, S: 2 } // charcoal, white, skin

// 8x16, the NES's tall sprite mode: a figure about 12 pixels tall, a story
// and a half of the tower.

// Frame 1: upright, arms flung overhead, coat flaring, legs splayed.
const UPRIGHT = [
  'S......S',
  'C......C',
  '.C....C.',
  '.CWWWWC.',
  '..SSSS..',
  '..CSSC..',
  '..SCCS..',
  '.CCWWCC.',
  '.CCWCCC.',
  '..CCCC..',
  '..CCCC..',
  '.CCCCCC.',
  '..C..C..',
  '.C....C.',
  '.C....C.',
  'C......C',
]

// Frame 2: tucked mid-tumble, arms thrown out, knees pulled up.
const TUCKED = [
  '........',
  '........',
  '........',
  '..WWWW..',
  '..SSSS..',
  '..CSSC..',
  '...SS...',
  'SCCWWCCS',
  '..CWCC..',
  '..CCCC..',
  '..CCCC..',
  '.CCCCCC.',
  '.CC..CC.',
  '..CCCC..',
  '...CC...',
  '........',
]

// The NES flips a sprite in hardware (OAM attribute bits 6 and 7), so frames
// 3 and 4 are frames 1 and 2 turned half over: flip horizontally and vertically.
const rotate180 = (rows: string[]) => [...rows].reverse().map(r => [...r].reverse().join(''))

export const VILLAIN_FRAMES: SpriteDef[] = [
  { name: 'villain-1-upright', palette: 0, key: VILLAIN_KEY, rows: UPRIGHT },
  { name: 'villain-2-tucked', palette: 0, key: VILLAIN_KEY, rows: TUCKED },
  { name: 'villain-3-inverted', palette: 0, key: VILLAIN_KEY, rows: rotate180(UPRIGHT) },
  { name: 'villain-4-tucked-inverted', palette: 0, key: VILLAIN_KEY, rows: rotate180(TUCKED) },
]

// Landed: flat on his back in the snow, head left, a hand flopped up and a
// shoe pointing at the sky. 16x8: two tiles side by side.
export const LANDED: SpriteDef = {
  name: 'villain-5-landed',
  palette: 0,
  key: VILLAIN_KEY,
  rows: [
    '................',
    '................',
    '................',
    '........S.......',
    '.CC....C.....C..',
    'CSSSCWWCCCCCCCC.',
    'CSCSCCWCCCCCCCCC',
    '................',
  ],
}

// Dizzy stars twinkling over his head once he lands: two frames, snow palette.
export const DAZE: SpriteDef[] = [
  { name: 'daze-1', palette: 1, key: { W: 0, B: 2 }, rows: ['........', '........', '........', '........', '........', 'W...B...', '........', '..B.....'] },
  { name: 'daze-2', palette: 1, key: { W: 0, B: 2 }, rows: ['........', '........', '........', '........', '........', 'B...W...', '........', '..W.....'] },
]

// The desk officer on the street: an original beat cop in a police-blue cap and
// uniform, gold badge, a radio up at his ear and a yellow snack cake in hand.
// 8x16, to scale with the villain. Two idle frames: listening, then a bite.
const OFFICER_KEY = { B: 0, S: 1, Y: 2 } // blue, skin, gold
const OFFICER_LEGS = ['...BBB..', '...BBB..', '...B.B..', '...B.B..', '...B.B..', '..BB.BB.']
export const OFFICER: SpriteDef[] = [
  {
    name: 'officer-1-listening',
    palette: 2,
    key: OFFICER_KEY,
    rows: ['........', '........', '........', '..BBB...', '.BBBBB..', '..SSS..B', '..SBS.BB', '..SSS.SB', '..BBBBS.', 'YYSBYB..', ...OFFICER_LEGS],
  },
  {
    name: 'officer-2-bite',
    palette: 2,
    key: OFFICER_KEY,
    rows: ['........', '........', '........', '..BBB...', '.BBBBB..', '..SSS..B', '..SBS.BB', '.YSSS.SB', '..SBBBS.', '...BYB..', ...OFFICER_LEGS],
  },
]

// A generic helicopter, 32x16 (four by two tiles). The shader draws it, so its
// grids are encoded into hooks/smash.ts (review/heli-table.ts writes and checks
// that table). Row 1 is left empty in the bodies: the shader draws the rotor
// there from its own rows. Facing right; the spin flips it to face left.
const HELI_KEY = { G: 0, B: 1, R: 2 } // grey, blue glass, red
export const HELI_SIDE: SpriteDef = {
  name: 'heli-1-side',
  palette: 3,
  key: HELI_KEY,
  rows: [
    '................................',
    '................................',
    '..............GGG...............',
    '..........GGGGGGGGGGG...........',
    '.........GGGGGGGGBBBBG..........',
    'R.......GGGGGGGGGBBBBBG.........',
    'GG.....GGGGGGGGGGBBBBBBG........',
    'GGGGGGGGGGGGGGGGGGGGGGGGG.......',
    '.GGGGGGGGGRRRRRRRRGGGGGGG.......',
    '..G.....GGGGGGGGGGGGGGGG........',
    '..........GGGGGGGGGGGG..........',
    '...........G.......G............',
    '.........GGGGGGGGGGGGGG.........',
    '................................',
    '................................',
    '................................',
  ],
}
export const HELI_FRONT: SpriteDef = {
  name: 'heli-2-front',
  palette: 3,
  key: HELI_KEY,
  rows: [
    '................................',
    '................................',
    '...............GG...............',
    '............GGGGGGGG............',
    '...........GBBBBBBBBG...........',
    '..........GBBBBBBBBBBG..........',
    '..........GBBBBBBBBBBG..........',
    '..........GGGGGGGGGGGG..........',
    '..........GRRRRRRRRRRG..........',
    '...........GGGGGGGGGG...........',
    '............GGGGGGGG............',
    '...........G........G...........',
    '..........GG........GG..........',
    '................................',
    '................................',
    '................................',
  ],
}
// Rotor rows: two blur frames from the side, one from the front.
export const HELI_ROTORS = [
  '..GGGGGGGGGGGGGGGGGGGGGGGGGG....',
  '.........GGGGGGGGGGGG...........',
  '.GGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.',
]
const withRotor = (body: SpriteDef, rotor: string, name: string): SpriteDef => ({
  ...body,
  name,
  rows: body.rows.map((r, i) => (i === 1 ? rotor : r)),
})
export const HELI: SpriteDef[] = [
  withRotor(HELI_SIDE, HELI_ROTORS[0] ?? '', 'heli-1-side-rotor-a'),
  withRotor(HELI_SIDE, HELI_ROTORS[1] ?? '', 'heli-1-side-rotor-b'),
  withRotor(HELI_FRONT, HELI_ROTORS[2] ?? '', 'heli-2-front'),
]

export const SNOW: SpriteDef[] = [
  {
    name: 'snow-large',
    palette: 1,
    key: { W: 0, P: 1, B: 2 },
    rows: ['...W....', '.W.P.W..', '..PWP...', 'WPWBWPW.', '..PWP...', '.W.P.W..', '...W....', '........'],
  },
  {
    name: 'snow-small',
    palette: 1,
    key: { W: 0, P: 1 },
    rows: ['........', '........', '...P....', '..PWP...', '...P....', '........', '........', '........'],
  },
]

export const ALL_SPRITES = [...VILLAIN_FRAMES, LANDED, ...DAZE, ...OFFICER, ...HELI, ...SNOW]
