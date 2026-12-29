import { styled, type Recipe } from './kit.js'

// Read from the ministry's catalogue artwork. Its standards name a sheeting grade, not a colour value.
const guide = '#00705f', white = '#f8f9f5', black = '#1b1c1c'

/** The catalogue prints the height and leaves the length to the name. Letter sizes and places are measured off its artwork. */
const ministry: Recipe = {
  height: 152, minWidth: 450, pad: 19, field: guide, ink: white, face: 'gothic-c', types: 'short',
  rows: [{ cells: [{ text: 'street', cap: 88, y: 116.8 },
    { text: 'type', face: 'gothic-d', cap: 51, y: 98.1, gap: 31 }] }],
}

const big = 'guide-narrow', small = 'guide-middle'
const overhead: Recipe = {
  height: 300, minWidth: 900, pad: 54, radius: 38, field: guide, ink: white, face: big, types: 'short',
  borders: [{ inset: 7, width: 15 }],
  rows: [{ cells: [{ text: 'street', cap: 152.4, y: 217 }, { text: 'type', face: small, cap: 84, y: 180.3, gap: 45 }] }],
}

/** Two streets at one signal: the left turn above, the right turn below. */
const directions: Recipe = {
  height: 450, minWidth: 900, pad: 59, radius: 39, field: guide, ink: white, face: big, types: 'short',
  borders: [{ inset: 6.6, width: 15.6 }],
  rows: [
    { cells: [{ text: 'street', cap: 128, y: 198 }, { text: 'type', face: small, cap: 69.5, y: 162, gap: 25 }],
      arrow: { side: 'left', size: 125, y: 136.5 } },
    { cells: [{ text: 'street2', cap: 128, y: 392 }, { text: 'type2', face: small, cap: 70, y: 356, gap: 39 }],
      arrow: { side: 'right', size: 125, y: 330 } },
  ],
}

const ahead: Recipe = {
  height: 405, minWidth: 600, pad: 51, radius: 38, field: guide, ink: white, face: big, types: 'short',
  borders: [{ inset: 3, width: 19 }],
  rows: [
    { cells: [{ text: 'street', cap: 127, y: 202.5 }, { text: 'type', face: small, cap: 70.4, y: 173.6, gap: 40 }] },
    { cells: [{ text: '=AHEAD', face: 'guide-extra', cap: 74.4, y: 328.8 }] },
  ],
}

const aheadDirections: Recipe = {
  height: 610, minWidth: 915, pad: 58, radius: 57, field: guide, ink: white, face: big, types: 'short',
  borders: [{ inset: 6.7, width: 19 }],
  rows: [
    { cells: [{ text: 'street', cap: 128, y: 205.6 }, { text: 'type', face: small, cap: 70, y: 172, gap: 21 }],
      arrow: { side: 'left', size: 125, y: 141.5 } },
    { cells: [{ text: 'street2', cap: 128, y: 401.4 }, { text: 'type2', face: small, cap: 70, y: 365, gap: 28 }],
      arrow: { side: 'right', size: 125, y: 337.5 } },
    { cells: [{ text: '=AHEAD', face: 'guide-extra', cap: 74.5, y: 539 }] },
  ],
}

/** Printed: 75 mm letters, the wide cut. The artwork spaces the two signs' lines differently. */
const structure: Recipe = {
  height: 300, minWidth: 750, pad: 70, radius: 38, field: guide, ink: white, face: 'guide-wide',
  borders: [{ inset: 9.8, width: 10 }],
  rows: [{ cells: [{ text: 'first', cap: 79.2, y: 126 }] }, { cells: [{ text: 'last', cap: 79.2, y: 235.6 }] }],
}
const feature: Recipe = { ...structure, field: white, ink: guide, borders: [{ inset: 10.8, width: 9.6 }],
  rows: [{ cells: [{ text: 'first', cap: 75.4, y: 135.6 }] }, { cells: [{ text: 'last', cap: 75.4, y: 252.7 }] }] }

/** 1955 manual, G-13: 24 by 8 inches, two lines of 2 inch Series D, square corners, no border. */
const creek1955: Recipe = {
  height: 203.2, minWidth: 609.6, pad: 20, field: white, ink: black, face: 'gothic-d',
  rows: [{ cells: [{ text: 'first', cap: 50.8, y: 90, caps: true }] },
    { cells: [{ text: 'last', cap: 50.8, y: 174, caps: true }] }],
}

/** 1955 manual, G-22 and G-220: 36 by 18 inches, with 3, 5 and 2 inch Series D. */
const town1955: Recipe = {
  height: 457.2, minWidth: 914.4, pad: 50, radius: 38.1, field: white, ink: black, face: 'gothic-d',
  borders: [{ inset: 9.5, width: 9.5 }],
  rows: [{ cells: [{ text: '=ENTERING', cap: 76.2, y: 146 }] },
    { cells: [{ text: 'name', cap: 127, y: 308, caps: true }] },
    { cells: [{ text: 'name2', cap: 50.8, y: 390, caps: true }] }],
}

export const recipes = {
  'bc-ministry': ministry, 'bc-ministry-overhead': overhead, 'bc-ministry-directions': directions,
  'bc-ministry-ahead': ahead, 'bc-ministry-ahead-directions': aheadDirections,
  'bc-structure': structure, 'bc-river': feature, 'bc-creek-1955': creek1955, 'bc-town-1955': town1955,
} satisfies Record<string, Recipe>

type Id = keyof typeof recipes
export const bc = Object.fromEntries(Object.entries(recipes).map(([id,recipe]) => [id,styled(recipe)])) as
  Record<Id, ReturnType<typeof styled>>
