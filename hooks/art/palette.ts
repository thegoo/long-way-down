// The NES 2C02 master palette (the common 64-entry RGB approximation).
// Every pixel in this mod is one of these, named by its hardware index.
export const NES: Record<number, string> = {
  0x00: '7c7c7c', 0x01: '0000fc', 0x02: '0000bc', 0x03: '4428bc', 0x04: '940084', 0x05: 'a80020', 0x06: 'a81000', 0x07: '881400',
  0x08: '503000', 0x09: '007800', 0x0a: '006800', 0x0b: '005800', 0x0c: '004058', 0x0f: '000000',
  0x10: 'bcbcbc', 0x11: '0078f8', 0x12: '0058f8', 0x13: '6844fc', 0x14: 'd800cc', 0x15: 'e40058', 0x16: 'f83800', 0x17: 'e45c10',
  0x18: 'ac7c00', 0x19: '00b800', 0x1a: '00a800', 0x1b: '00a844', 0x1c: '008888',
  0x20: 'f8f8f8', 0x21: '3cbcfc', 0x22: '6888fc', 0x23: '9878f8', 0x24: 'f878f8', 0x25: 'f85898', 0x26: 'f87858', 0x27: 'fca044',
  0x28: 'f8b800', 0x29: 'b8f818', 0x2a: '58d854', 0x2b: '58f898', 0x2c: '00e8d8', 0x2d: '787878',
  0x30: 'fcfcfc', 0x31: 'a4e4fc', 0x32: 'b8b8f8', 0x33: 'd8b8f8', 0x34: 'f8b8f8', 0x35: 'f8a4c0', 0x36: 'f0d0b0', 0x37: 'fce0a8',
  0x38: 'f8d878', 0x39: 'd8f878', 0x3a: 'b8f8b8', 0x3b: 'b8f8d8', 0x3c: '00fcfc',
}

// The one universal background color, shared by all four background palettes.
export const UNIVERSAL = 0x0f

// Four background palettes: three colors each, plus the universal color.
export const BG_PALETTES: number[][] = [
  [0x02, 0x21, 0x30], // 0 upper sky: navy dither, pale-blue moon shade, white stars and moon
  [0x0c, 0x02, 0x38], // 1 skyline: far teal buildings, navy city glow, warm windows
  [0x2d, 0x38, 0x30], // 2 tower and street: charcoal stone, lit windows, snow
  [0x16, 0x1a, 0x38], // 3 party floor and plaza tree: red, green, warm light
]

// Sprite palettes: three colors each, plus transparent.
export const SPRITE_PALETTES: number[][] = [
  [0x2d, 0x30, 0x36], // 0 villain: charcoal suit, white shirt and silver hair, skin
  [0x30, 0x31, 0x21], // 1 snow: white, pale blue, light blue
  [0x12, 0x36, 0x28], // 2 officer: police blue, skin, gold badge and snack cake
  [0x00, 0x21, 0x16], // 3 helicopter: grey body and rotor, blue glass, red stripe and tail light
]
