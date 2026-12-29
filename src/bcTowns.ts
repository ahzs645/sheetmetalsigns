import { center, drawing, panel, put, rect } from './drawing.js'
import { label } from './fonts.js'
import { hung, lettering, sign as draw, styled, type Cell, type End, type Recipe } from './kit.js'
import type { Sign } from './names.js'

const white = '#f8f9f5', black = '#17191c'

/**
 * Lengths as fractions of the blade's height, which is how a straightened photograph gives them,
 * times a height that is either published or assumed. The catalogue says which.
 */
function by(height: number, recipe: Omit<Recipe,'height'>): Recipe {
  const mm = (v: number) => v*height
  const some = (v?: number) => v === undefined ? undefined : v*height
  const cell = (c: Cell): Cell => ({ ...c, cap: mm(c.cap), y: mm(c.y), gap: some(c.gap) })
  return {
    ...recipe, height, pad: mm(recipe.pad), minWidth: some(recipe.minWidth), radius: some(recipe.radius), ribs: some(recipe.ribs),
    plate: recipe.plate && { ...recipe.plate, inset: mm(recipe.plate.inset), side: some(recipe.plate.side),
      radius: some(recipe.plate.radius), slant: some(recipe.plate.slant) },
    borders: recipe.borders?.map(b => ({ ...b, inset: mm(b.inset), width: mm(b.width), radius: some(b.radius) })),
    bands: recipe.bands?.map(b => ({ ...b, y: mm(b.y), height: mm(b.height) })),
    rows: recipe.rows.map(row => ({ ...row, left: some(row.left), right: some(row.right), cells: row.cells.map(c => 'text' in c ? cell(c) : c.map(cell)) })),
  }
}

/** The usual blade: the name, then the street type and the block number stacked at the right. */
type Blade = { name: Omit<Cell,'text'>; type: Omit<Cell,'text'>; block: Omit<Cell,'text'>; stack?: 'center' | 'right' }
const blade = ({ name, type, block, stack }: Blade): Recipe['rows'] =>
  [{ align: 'spread', stack, cells: [{ ...name, text: 'street' }, [{ ...type, text: 'type' }, { ...block, text: 'block' }]] }]

// Kelowna, SS-R62: heights, panel heights, letter heights and lengths are printed; margins and letter
// spacing are measured from its artwork, which sets the wide letters a little narrow and tight. Its colour is not given.
const kelownaBase = { field: '#00529b', ink: white, face: 'guide-wide', types: 'short' } as const
const tight = { track: -.072, stretch: .94 }, small = { track: -.055 }
const kelowna: Recipe = {
  ...kelownaBase, height: 150, minWidth: 600, pad: 35, radius: 13, plate: { color: white, inset: 7, radius: 8 },
  rows: [{ ...blade({ name: { cap: 100, y: 122, ...tight }, type: { cap: 42, y: 65, gap: 18, ...small },
    block: { cap: 42, y: 122.5, gap: 18, ...small } })[0], left: 84 }],
}
const kelownaOversize: Recipe = {
  ...kelownaBase, height: 230, minWidth: 900, pad: 38, radius: 18, plate: { color: white, inset: 15, radius: 6 },
  rows: [{ ...blade({ name: { cap: 140, y: 189, ...tight }, type: { cap: 63, y: 107.5, gap: 27, ...small },
    block: { cap: 63, y: 190, gap: 27, ...small } })[0], left: 88, arrow: { side: 'right', size: 150, y: 111.5, gap: 8 } }],
}
const kelownaAdvance: Recipe = {
  ...kelownaBase, types: 'full', height: 300, minWidth: 600, pad: 62, radius: 34, plate: { color: white, inset: 20, radius: 16 },
  rows: [{ cells: [{ text: 'street', cap: 120, y: 162, ...tight }], left: 170, right: 170 },
    { cells: [{ text: 'type', cap: 50, y: 249.5 }], align: 'left', left: 310, arrow: { side: 'right', size: 125, y: 225 } }],
}
const kelownaOverhead: Recipe = {
  ...kelownaBase, height: 380, minWidth: 1800, pad: 270, radius: 42, plate: { color: white, inset: 40, side: 76, radius: 12 },
  rows: [{ align: 'center', left: 480, cells: [{ text: 'street', cap: 215, y: 298, ...tight },
    [{ text: 'type', cap: 100, y: 174, gap: 50, ...small }, { text: 'block', cap: 100, y: 298, gap: 50, ...small }]] }],
}

// Nanaimo: height, colours, case and a 150 mm Helvetica Medium are printed; 150 fits as capital plus descender.
const nanaimo = by(200,{
  minWidth: 3, pad: .27, radius: .1, field: '#0a5cb8', ink: white, face: 'Arimo Medium', types: 'stop',
  borders: [{ inset: .03, width: .025 }],
  rows: [{ cells: [{ text: 'street', cap: .58, y: .74 }, { text: 'type', cap: .58, y: .74, gap: .24 }] }],
})
const nanaimoOverhead: Recipe = { ...by(300,{ ...by(1/200,nanaimo), pad: .3 }), widths: [900,1200,1500,1800,2100] }

// View Royal, VRSD-R6: letter heights and faces are printed. Its artwork stands in MS Gothic, which its reader's
// software put there, so the words are set as printed instead. The town crest is left out, and its space kept.
const navy = '#031d41', yellow = '#ffe500'
const noExit = (height: number, cap: number, width: number) => ({ district }: Sign): End | undefined => {
  const lines = String(district ?? '').trim().toLocaleUpperCase('en-CA').split(/\s+/).filter(Boolean)
  if (!lines.length) return
  return { width, draw(d, x) {
    rect(d,x,0,width,height,0,yellow)
    const pitch = cap*1.42, first = height/2-(lines.length-1)*pitch/2+cap/2
    lines.forEach((line, i) => center(d,label(line,'Arimo Medium',cap),first+i*pitch,black,x+width/2))
  } }
}
const viewRoyal: Recipe = {
  height: 152.4, minWidth: 820, pad: 72, field: navy, ink: white, face: 'Arimo', types: 'short', ribs: 9,
  rows: [{ align: 'left', left: 150, cells: [{ text: 'street', cap: 98.4, y: 123.6, caps: true, stretch: .64 },
    { text: 'type', cap: 98.4, y: 123.6, caps: true, gap: 50, stretch: .64 }] }],
  end: noExit(152.4,41.9,184),
}
const viewRoyalPrivate: Recipe = {
  height: 228.6, minWidth: 760, pad: 90, field: navy, ink: white, face: 'gothic-b', types: 'short', ribs: 9,
  rows: [{ left: 190, cells: [{ text: 'street', cap: 73, y: 85, caps: true }, { text: 'type', cap: 73, y: 85, caps: true, gap: 50 }] },
    { cells: [{ text: '=PRIVATE ROAD', cap: 57, y: 186.4, face: 'gothic-d' }] }],
  end: noExit(228.6,59.2,265),
}

// Vancouver: a black field with a slanted pole end on a white plate.
const vancouverBase = { radius: .06, field: black, ink: white, types: 'short' } as const
const vancouver = by(178,{
  ...vancouverBase, minWidth: 5.2, pad: .53, face: 'guide-wide', plate: { color: white, inset: .05, side: .3, radius: .13, slant: .17 },
  rows: [{ ...blade({ name: { cap: .61, y: .823 }, type: { cap: .275, y: .474, gap: .4 }, block: { cap: .275, y: .822, gap: .4, stretch: 1.06 } })[0],
    left: .77 }],
})
const vancouverCapitals = by(178,{
  ...vancouverBase, minWidth: 4.5, pad: .33, face: 'gothic-c', plate: { color: white, inset: .05, side: .06, radius: .15 },
  rows: [{ ...blade({ name: { cap: .62, y: .785, caps: true, track: .035 }, type: { cap: .265, y: .46, caps: true, gap: .24 },
    block: { cap: .26, y: .805, gap: .24 } })[0], left: .23 }],
})
const musqueam = by(178,{
  ...vancouverBase, minWidth: 5.2, pad: .42, face: 'Noto Sans', plate: { color: white, inset: .05, side: .24, radius: .11, slant: .1 },
  rows: [{ align: 'spread', left: .5, cells: [{ text: 'street', cap: .44, y: .72, stretch: .88 },
    [{ text: 'type', cap: .23, y: .43, gap: .14, face: 'guide-middle' }, { text: 'block', cap: .24, y: .76, gap: .14, face: 'guide-middle' }]] }],
})
const musqueamview = by(178,{
  ...vancouverBase, field: '#2a8d96', minWidth: 3.2, pad: .42, face: 'guide-middle', ribs: .02,
  plate: { color: white, inset: .05, side: .24, radius: .11, slant: .1 },
  rows: [{ align: 'spread', left: .5, cells: [{ text: 'street', cap: .5, y: .73, track: -.05 }, { text: 'type', cap: .25, y: .42, gap: .1 }] }],
})
/** The name blade over a teal one in English. Without a second name there is one blade. */
function vancouverPair(sign: Sign) {
  const upper = draw(musqueam,sign)
  return sign.name2?.trim() ? hung(upper,draw(musqueamview,{ name: sign.name2 }),6) : upper
}

// Surrey, policy figures: a wide number, the type raised at the right, and a black strip for a second name.
const surreyBlade = by(200,{
  minWidth: 3.71, pad: .46, radius: .06, field: '#00946f', ink: white, face: 'Arimo', types: 'short',
  plate: { color: white, inset: .05, radius: .03 },
  rows: [{ align: 'spread', left: .39, cells: [{ text: 'street', cap: .655, y: .835, caps: true, stretch: 1.06 },
    { text: 'type', cap: .355, y: .553, caps: true, gap: .5, face: 'Archivo Narrow', stretch: .85, track: -.065 }] }],
})
function surrey(sign: Sign) {
  const second = sign.name2?.trim()
  if (!second) return draw(surreyBlade,sign)
  const words = lettering(second.toLocaleUpperCase('en-CA'),'Tinos Bold',62,0,.8)
  const upper = draw({ ...surreyBlade, minWidth: Math.max(742,words.width+60) },sign)
  const strip = drawing(upper.width,96,.096)
  panel(strip,white,12)
  rect(strip,0,0,upper.width,12,0,white)
  rect(strip,10,0,upper.width-20,86,6,black)
  put(strip,words,upper.width/2,72.6,white,'center')
  return hung(upper,strip)
}

const richmond = by(150,{
  minWidth: 5.19, pad: .26, radius: .1, field: '#0f8a70', ink: white, face: 'guide-wide', types: 'short',
  plate: { color: white, inset: .045, radius: .1 },
  rows: [{ ...blade({ name: { cap: .673, y: .837, caps: true }, type: { cap: .277, y: .454, caps: true, gap: .3 },
    block: { cap: .273, y: .844, gap: .3, track: -.036 } })[0], left: .7 }],
})
const kamloops = by(150,{
  minWidth: 5.34, pad: .39, field: '#17695a', ink: white, face: 'gothic-c', types: 'short', ribs: .06,
  rows: [{ align: 'spread', left: .53, cells: [{ text: 'street', cap: .685, y: .854, caps: 'words' },
    [{ text: 'block', cap: .338, y: .488, gap: .3, face: 'gothic-d', track: -.036 }, { text: 'type', cap: .338, y: .917, caps: true, gap: .3 }]] }],
})
const princeGeorge = by(200,{
  minWidth: 3.9, pad: .1, field: '#03896a', ink: white, face: 'gothic-c', types: 'short', ribs: .06,
  rows: blade({ stack: 'right', name: { cap: .63, y: .8, caps: true }, type: { cap: .3, y: .43, caps: true, gap: .4 },
    block: { cap: .32, y: .87, gap: .4 } }),
})
const northVancouver = by(203.2,{
  minWidth: 4.2, pad: .17, field: '#e9ebea', ink: black, face: 'guide-wide', types: 'short', ribs: .045,
  rows: [{ ...blade({ stack: 'right', name: { cap: .794, y: .893, caps: true, face: 'Arimo Medium', stretch: .76, track: -.034 },
    type: { cap: .298, y: .426, caps: true, gap: .06, stretch: .92, track: -.096 },
    block: { cap: .302, y: .884, gap: .06, stretch: .92, track: -.106 } })[0], left: .33 }],
})
const westVancouver = by(150,{
  minWidth: 3.9, pad: .3, radius: .11, field: '#253e79', ink: white, face: 'gothic-c', types: 'short',
  borders: [{ inset: 0, width: .025 }],
  rows: blade({ name: { cap: .6, y: .78 }, type: { cap: .21, y: .46, gap: .3 }, block: { cap: .23, y: .8, gap: .3 } }),
})
const oakBay = by(150,{
  minWidth: 3.6, pad: .3, radius: .11, field: '#2f7d70', ink: white, face: 'Arimo Medium', types: 'stop',
  rows: blade({ stack: 'right', name: { cap: .56, y: .75 }, type: { cap: .25, y: .4, gap: .1 }, block: { cap: .27, y: .8, gap: .1 } }),
})
const chilliwack = by(150,{
  minWidth: 3.6, pad: .3, field: '#edefeb', ink: '#0f7567', face: 'gothic-c', types: 'short', ribs: .09,
  rows: [{ align: 'spread', cells: [{ text: 'street', cap: .62, y: .81, caps: true },
    { text: 'type', cap: .34, y: .53, caps: true, gap: .3 }] }],
})

const victoriaDowntown = by(200,{
  minWidth: 4, pad: .25, field: black, ink: white, face: 'guide-narrow', types: 'full',
  rows: blade({ stack: 'right', name: { cap: .5, y: .75, caps: true }, type: { cap: .16, y: .4, caps: true, gap: .5, face: 'guide-middle' },
    block: { cap: .28, y: .78, gap: .5, face: 'guide-middle' } }),
})
const victoria = by(200,{
  minWidth: 3.55, pad: .24, field: '#0140dc', ink: white, face: 'guide-extra', types: 'stop',
  rows: [{ align: 'spread', left: .29, cells: [{ text: 'street', cap: .374, y: .536, stretch: 1.06, track: -.038 }, { text: 'type', cap: .201, y: .344, gap: .4 }] },
    { align: 'spread', left: .29, cells: [{ text: 'name2', cap: .226, y: .885, face: 'Noto Sans', stretch: .9 },
      { text: 'block', cap: .134, y: .882, gap: .3, face: 'guide-wide' }] }],
})
/** Without a second line the block number still sits at the lower right. */
const victoriaBlade = (sign: Sign) => draw(sign.name2?.trim() ? victoria : { ...victoria,
  rows: [{ align: 'spread', stack: 'right', cells: [{ text: 'street', cap: 75, y: 107, stretch: 1.06, track: -.038 },
    [{ text: 'type', cap: 40, y: 69, gap: 80 }, { text: 'block', cap: 27, y: 176, gap: 80, face: 'guide-wide' }]] }] },sign)

const ucluelet = by(150,{
  minWidth: 3.6, pad: .3, field: '#0b7a55', ink: white, face: 'Archivo Narrow', types: 'full', ribs: .07,
  rows: [{ cells: [{ text: 'name2', cap: .3, y: .44, face: 'Noto Sans' }] },
    { cells: [{ text: 'street', cap: .32, y: .86, caps: true }, { text: 'type', cap: .32, y: .86, gap: .13 }] }],
})

// UBC: the crests are the university's and the nations', so they are left out and their space kept.
const okanagan = by(300,{
  minWidth: 2.81, pad: .19, field: '#071e3e', ink: white, face: 'Overpass', types: 'short',
  bands: [{ y: 0, height: .5, color: '#5f7875' }],
  rows: [{ align: 'left', left: .11, cells: [{ text: 'name2', cap: .16, y: .27, face: 'Noto Sans', stretch: .845, commaAbove: true }] },
    { align: 'left', left: .11, cells: [{ text: 'name3', cap: .048, y: .434, caps: true, color: '#b9c4c2', face: 'Noto Sans', track: .132 }] },
    { align: 'spread', left: .74, cells: [{ text: 'street', cap: .255, y: .844, track: -.022 },
      { text: 'type', cap: .136, y: .724, gap: .3, stretch: .81, track: -.036 }] }],
})
const pointGrey = by(300,{
  minWidth: 2.81, pad: .09, field: '#2b2f3a', ink: white, face: 'Overpass', types: 'short',
  bands: [{ y: .5, height: .5, color: '#8a4a35' }],
  rows: [{ ...blade({ name: { cap: .248, y: .379 }, type: { cap: .136, y: .266, gap: .15, stretch: .84 },
    block: { cap: .135, y: .437, gap: .15, stretch: .9, track: -.034 } })[0], left: .47 },
    { align: 'left', left: .125, cells: [{ text: 'name2', cap: .16, y: .78, face: 'Noto Sans', stretch: .947 }] },
    { align: 'left', left: .125, cells: [{ text: 'name3', cap: .045, y: .935, caps: true, color: '#e6cfc4', track: .152 }] }],
})

export const towns = {
  kelowna: styled(kelowna), 'kelowna-oversize': styled(kelownaOversize), 'kelowna-advance': styled(kelownaAdvance),
  'kelowna-overhead': styled(kelownaOverhead), nanaimo: styled(nanaimo), 'nanaimo-overhead': styled(nanaimoOverhead),
  'view-royal': styled(viewRoyal), 'view-royal-private': styled(viewRoyalPrivate),
  vancouver: styled(vancouver), 'vancouver-capitals': styled(vancouverCapitals), 'vancouver-pair': vancouverPair,
  surrey, 'richmond-bc': styled(richmond), kamloops: styled(kamloops), 'prince-george': styled(princeGeorge),
  'north-vancouver-district': styled(northVancouver), 'west-vancouver': styled(westVancouver), 'oak-bay': styled(oakBay),
  chilliwack: styled(chilliwack), victoria: victoriaBlade, 'victoria-downtown': styled(victoriaDowntown), ucluelet: styled(ucluelet),
  'ubc-okanagan': styled(okanagan), 'ubc-vancouver': styled(pointGrey),
}
